using Microsoft.Extensions.Options;
using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Settings;
using SaronConnect.Application.Interfaces.Repositories;
using SaronConnect.Application.Interfaces.Services;
using SaronConnect.Domain.Entities;

namespace SaronConnect.Application.Services;

public sealed class SettingsService(
    ISiteSettingsRepository siteSettings,
    IUnitOfWork unitOfWork,
    IAuditLogger audit,
    ICurrentUser currentUser,
    AppClock clock,
    IOptions<CaseOptions> caseOptions) : ISettingsService
{
    public async Task<SettingsResponse> GetAsync(CancellationToken cancellationToken) =>
        ToResponse(await siteSettings.GetAsync(cancellationToken));

    public async Task<SettingsResponse> UpdateAsync(UpdateSettingsRequest request, CancellationToken cancellationToken)
    {
        currentUser.RequireAdministrator();
        var settings = await siteSettings.GetAsync(cancellationToken);
        settings.UpdateReporting(request.MunicipalReportingUrl, request.CouncillorAssistanceEnabled, clock.UtcNow);
        audit.Record("SettingsUpdated", nameof(SiteSettings), settings.Id.ToString(),
            $"Councillor assistance {(settings.CouncillorAssistanceEnabled ? "on" : "off")}; reporting URL {settings.MunicipalReportingUrl}");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return ToResponse(settings);
    }

    public async Task<SettingsResponse> UpdateCouncillorProfileAsync(UpdateCouncillorProfileRequest request, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        var settings = await siteSettings.GetAsync(cancellationToken);
        var now = clock.UtcNow;
        settings.UpdateCouncillorProfile(request.FullName, request.Title, request.Ward, request.Email, request.Phone,
            request.OfficeAddress, request.OfficeHours, now);
        settings.UpdateNotificationPreferences(request.Notifications.NewCase, request.Notifications.OverdueFollowUp,
            request.Notifications.WeeklySummary, now);
        audit.Record("CouncillorProfileUpdated", nameof(SiteSettings), settings.Id.ToString(), "Updated the public councillor profile");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return ToResponse(settings);
    }

    private SettingsResponse ToResponse(SiteSettings s) => new()
    {
        MunicipalReportingUrl = s.MunicipalReportingUrl,
        CouncillorAssistanceEnabled = s.CouncillorAssistanceEnabled,
        AnonymousReportsEnabled = caseOptions.Value.AllowAnonymousReports,
        Councillor = new CouncillorProfileResponse
        {
            FullName = s.CouncillorName,
            Title = s.CouncillorTitle,
            Ward = s.CouncillorWard,
            Email = s.CouncillorEmail,
            Phone = s.CouncillorPhone,
            OfficeAddress = s.OfficeAddress,
            OfficeHours = s.OfficeHours,
            Notifications = currentUser.IsStaff()
                ? new NotificationPreferencesDto
                {
                    NewCase = s.NotifyNewCase,
                    OverdueFollowUp = s.NotifyOverdueFollowUp,
                    WeeklySummary = s.NotifyWeeklySummary
                }
                : null
        }
    };
}
