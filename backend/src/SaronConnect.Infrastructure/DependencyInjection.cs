using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using SaronConnect.Application.Common;
using SaronConnect.Application.Interfaces.Repositories;
using SaronConnect.Application.Interfaces.Services;
using SaronConnect.Infrastructure.Identity;
using SaronConnect.Infrastructure.Notifications;
using SaronConnect.Infrastructure.Persistence.Context;
using SaronConnect.Infrastructure.Persistence.Repositories;
using SaronConnect.Infrastructure.Services;

namespace SaronConnect.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration, IHostEnvironment environment)
    {
        services.Configure<CaseOptions>(configuration.GetSection(CaseOptions.SectionName));
        services.Configure<FileUploadOptions>(configuration.GetSection(FileUploadOptions.SectionName));
        services.Configure<RegionOptions>(configuration.GetSection(RegionOptions.SectionName));
        services.Configure<AuthOptions>(configuration.GetSection(AuthOptions.SectionName));
        services.Configure<InitialAdminOptions>(configuration.GetSection(InitialAdminOptions.SectionName));

        AddDatabase(services, configuration, environment);

        services.AddScoped<ICaseRepository, CaseRepository>();
        services.AddScoped<IProjectRepository, ProjectRepository>();
        services.AddScoped<IAnnouncementRepository, AnnouncementRepository>();
        services.AddScoped<ISiteSettingsRepository, SiteSettingsRepository>();
        services.AddScoped<IOutboxRepository, OutboxRepository>();
        services.AddScoped<IAuditLogger, AuditLogger>();
        services.AddSingleton<IFileStorage, LocalFileStorage>();
        services.AddSingleton<IMunicipalReportingService, ManualMunicipalReportingService>();

        AddIdentity(services);
        services.AddScoped<IAuthService, IdentityAuthService>();
        services.AddScoped<IUserService, IdentityUserService>();
        if (environment.IsDevelopment())
        {
            services.AddSingleton<IPasswordResetSender, DevelopmentPasswordResetSender>();
        }
        else
        {
            services.AddSingleton<IPasswordResetSender, UnconfiguredPasswordResetSender>();
        }

        services.AddHealthChecks().AddDbContextCheck<AppDbContext>("database");
        AddNotifications(services, configuration);
        return services;
    }

    /// <summary>Email and WhatsApp are each switched on in configuration; the dispatcher only runs when one is on.</summary>
    private static void AddNotifications(IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<NotificationOptions>(configuration.GetSection(NotificationOptions.SectionName));
        services.Configure<EmailDeliveryOptions>(configuration.GetSection(EmailDeliveryOptions.SectionName));
        services.Configure<WhatsAppOptions>(configuration.GetSection(WhatsAppOptions.SectionName));

        var emailEnabled = configuration.GetValue($"{EmailDeliveryOptions.SectionName}:Enabled", false);
        var whatsAppEnabled = configuration.GetValue($"{WhatsAppOptions.SectionName}:Enabled", false);
        if (emailEnabled)
        {
            services.AddScoped<IMessageSender, EmailMessageSender>();
        }
        if (whatsAppEnabled)
        {
            services.AddHttpClient<WhatsAppCloudSender>(c => c.Timeout = TimeSpan.FromSeconds(30));
            services.AddScoped<IMessageSender>(sp => sp.GetRequiredService<WhatsAppCloudSender>());
        }
        if (emailEnabled || whatsAppEnabled)
        {
            services.AddHostedService<NotificationDispatcher>();
        }
    }

    /// <summary>
    /// Chooses the EF Core provider from "Database:Provider". Everything above this method is provider-neutral,
    /// so switching to PostgreSQL is a configuration change plus the PostgreSQL migrations.
    /// </summary>
    private static void AddDatabase(IServiceCollection services, IConfiguration configuration, IHostEnvironment environment)
    {
        var provider = configuration["Database:Provider"] ?? "Sqlite";
        var connectionString = configuration["Database:ConnectionString"];
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException("Database:ConnectionString is not configured.");
        }

        switch (provider.Trim().ToLowerInvariant())
        {
            case "sqlite":
                var sqlite = SqliteConnectionStrings.Resolve(connectionString, environment.ContentRootPath);
                services.AddDbContext<AppDbContext, SqliteAppDbContext>(o => o.UseSqlite(sqlite));
                break;
            case "postgresql":
            case "postgres":
                services.AddDbContext<AppDbContext, PostgresAppDbContext>(o => o.UseNpgsql(connectionString));
                break;
            default:
                throw new InvalidOperationException($"Unsupported Database:Provider '{provider}'. Use 'Sqlite' or 'PostgreSQL'.");
        }
        services.AddScoped<IUnitOfWork>(sp => sp.GetRequiredService<AppDbContext>());
    }

    private static void AddIdentity(IServiceCollection services)
    {
        services
            .AddIdentity<ApplicationUser, IdentityRole>(options =>
            {
                options.User.RequireUniqueEmail = true;
                options.Password.RequiredLength = 10;
                options.Password.RequireDigit = true;
                options.Password.RequireLowercase = true;
                options.Password.RequireUppercase = true;
                options.Password.RequireNonAlphanumeric = false;
                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
                options.Lockout.AllowedForNewUsers = true;
            })
            .AddEntityFrameworkStores<AppDbContext>()
            .AddDefaultTokenProviders()
            .AddClaimsPrincipalFactory<AppClaimsPrincipalFactory>();

        services.Configure<DataProtectionTokenProviderOptions>(o => o.TokenLifespan = TimeSpan.FromHours(2));

        // Check the security stamp on every request so disabling a user or changing a role takes effect immediately.
        services.Configure<SecurityStampValidatorOptions>(o => o.ValidationInterval = TimeSpan.Zero);
    }
}
