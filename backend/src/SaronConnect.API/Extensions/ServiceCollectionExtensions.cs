using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using SaronConnect.API.Configuration;
using SaronConnect.API.Filters;
using SaronConnect.API.Middleware;
using SaronConnect.Application.Common;
using SaronConnect.Application.Interfaces.Services;

namespace SaronConnect.API.Extensions;

public static class ServiceCollectionExtensions
{
    /// <summary>Controllers, JSON conventions, validation and error handling.</summary>
    public static IServiceCollection AddApi(this IServiceCollection services)
    {
        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUser, HttpCurrentUser>();

        services
            .AddControllers(options =>
            {
                options.Filters.Add<AntiforgeryValidationFilter>();
                options.Filters.Add<ValidationFilter>();
                options.Filters.Add<ApiExceptionFilter>();
                options.ModelBinderProviders.Insert(0, new KebabCaseEnumModelBinderProvider());
            })
            .AddJsonOptions(options => ConfigureJson(options.JsonSerializerOptions));

        // Also used by the OpenAPI document generator.
        services.ConfigureHttpJsonOptions(options => ConfigureJson(options.SerializerOptions));

        services.AddProblemDetails();
        services.AddExceptionHandler<ApiExceptionHandler>();
        return services;
    }

    /// <summary>Cookie authentication, role policies, CSRF protection, CORS and rate limiting.</summary>
    public static IServiceCollection AddApiSecurity(this IServiceCollection services, IConfiguration configuration)
    {
        services.ConfigureApplicationCookie(options =>
        {
            options.Cookie.Name = "SaronConnect.Auth";
            options.Cookie.HttpOnly = true;
            options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
            options.Cookie.SameSite = SameSiteMode.Strict;
            options.ExpireTimeSpan = TimeSpan.FromHours(8);
            options.SlidingExpiration = true;
            // An API answers with status codes instead of redirecting to a login page.
            options.Events.OnRedirectToLogin = context =>
            {
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                return Task.CompletedTask;
            };
            options.Events.OnRedirectToAccessDenied = context =>
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                return Task.CompletedTask;
            };
        });

        services.AddAuthorizationBuilder()
            .AddPolicy(Policies.Staff, p => p.RequireRole(Roles.Administrator, Roles.Councillor))
            .AddPolicy(Policies.Administrator, p => p.RequireRole(Roles.Administrator))
            // Secure by default: endpoints without [AllowAnonymous] or a policy require a signed-in user.
            .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

        services.AddAntiforgery(options =>
        {
            options.HeaderName = Csrf.HeaderName;
            options.Cookie.Name = "SaronConnect.Antiforgery";
            options.Cookie.HttpOnly = true;
            options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
            options.Cookie.SameSite = SameSiteMode.Strict;
        });

        var origins = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
        services.AddCors(options => options.AddPolicy(CorsPolicies.Frontend, policy => policy
            .WithOrigins(origins)
            .AllowCredentials()
            .WithMethods("GET", "POST", "PUT", "PATCH", "DELETE")
            .WithHeaders("Content-Type", Csrf.HeaderName)));

        AddRateLimiting(services, configuration);
        return services;
    }

    public static IServiceCollection AddApiDocumentation(this IServiceCollection services)
    {
        services.AddOpenApi(options => options.AddDocumentTransformer((document, _, _) =>
        {
            document.Info.Title = "SaronConnect API";
            document.Info.Description =
                "Community reports, councillor assistance, case tracking, projects and announcements for Saron. " +
                "Sign in with POST /api/auth/login. State-changing requests need the X-XSRF-TOKEN header " +
                "(the Swagger UI adds it automatically after you call GET /api/auth/csrf-token).";
            return Task.CompletedTask;
        }));
        return services;
    }

    private static void ConfigureJson(JsonSerializerOptions options)
    {
        options.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.KebabCaseLower, allowIntegerValues: false));
    }

    private static void AddRateLimiting(IServiceCollection services, IConfiguration configuration)
    {
        var limits = configuration.GetSection(RateLimitingOptions.SectionName).Get<RateLimitingOptions>() ?? new RateLimitingOptions();

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = async (context, cancellationToken) =>
            {
                var problems = context.HttpContext.RequestServices.GetRequiredService<IProblemDetailsService>();
                await problems.WriteAsync(new ProblemDetailsContext
                {
                    HttpContext = context.HttpContext,
                    ProblemDetails = new ProblemDetails
                    {
                        Status = StatusCodes.Status429TooManyRequests,
                        Title = "Too many requests.",
                        Detail = "Please wait a few minutes and try again."
                    }
                });
            };

            options.AddPolicy(RateLimitPolicies.CaseSubmission, context =>
                PerClient(context, limits.CaseSubmissionPermitLimit, limits.CaseSubmissionWindowMinutes));
            options.AddPolicy(RateLimitPolicies.Tracking, context =>
                PerClient(context, limits.TrackingPermitLimit, limits.TrackingWindowMinutes));
            options.AddPolicy(RateLimitPolicies.Auth, context =>
                PerClient(context, limits.AuthPermitLimit, limits.AuthWindowMinutes));
        });
    }

    // Partitioned by client IP. Behind a reverse proxy, enable forwarded headers so this is the real client address.
    private static RateLimitPartition<string> PerClient(HttpContext context, int permitLimit, int windowMinutes) =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = permitLimit,
                Window = TimeSpan.FromMinutes(windowMinutes),
                QueueLimit = 0
            });
}
