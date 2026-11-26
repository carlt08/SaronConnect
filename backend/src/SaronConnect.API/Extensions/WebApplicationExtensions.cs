using Microsoft.AspNetCore.HttpOverrides;
using SaronConnect.API.Configuration;
using SaronConnect.API.Middleware;

namespace SaronConnect.API.Extensions;

public static class WebApplicationExtensions
{
    public static WebApplication UseApiPipeline(this WebApplication app)
    {
        app.UseExceptionHandler();
        app.UseStatusCodePages();

        if (app.Configuration.GetValue("ReverseProxy:Enabled", false))
        {
            // Trusts X-Forwarded-For/Proto from the proxy so rate limiting and HTTPS checks see the real client.
            app.UseForwardedHeaders(new ForwardedHeadersOptions
            {
                ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
            });
        }

        if (!app.Environment.IsDevelopment())
        {
            app.UseHsts();
        }
        app.UseHttpsRedirection();
        app.UseMiddleware<SecurityHeadersMiddleware>();

        if (app.Configuration.GetValue("Swagger:Enabled", false))
        {
            app.MapOpenApi().AllowAnonymous();
            app.UseSwaggerUI(options =>
            {
                options.SwaggerEndpoint("/openapi/v1.json", "SaronConnect API v1");
                options.RoutePrefix = "swagger";
                // Copies the XSRF-TOKEN cookie into the X-XSRF-TOKEN header, as Angular does.
                options.UseRequestInterceptor(
                    $"(req) => {{ const m = document.cookie.match(/(?:^|; ){Csrf.CookieName}=([^;]+)/); if (m) req.headers['{Csrf.HeaderName}'] = decodeURIComponent(m[1]); return req; }}");
            });
        }

        app.UseCors(CorsPolicies.Frontend);
        app.UseAuthentication();
        app.UseRateLimiter();
        app.UseAuthorization();

        app.MapControllers();
        app.MapHealthChecks("/api/health").AllowAnonymous();
        return app;
    }
}
