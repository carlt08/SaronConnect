using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using SaronConnect.Application.Common;
using SaronConnect.Application.Interfaces.Services;
using SaronConnect.Application.Services;

namespace SaronConnect.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddSingleton(TimeProvider.System);
        services.AddSingleton<AppClock>();

        services.AddScoped<CaseMessageComposer>();
        services.AddScoped<ICaseService, CaseService>();
        services.AddScoped<IProjectService, ProjectService>();
        services.AddScoped<IAnnouncementService, AnnouncementService>();
        services.AddScoped<IDashboardService, DashboardService>();
        services.AddScoped<ISettingsService, SettingsService>();

        services.AddValidatorsFromAssemblyContaining<CaseService>(includeInternalTypes: false);
        return services;
    }
}
