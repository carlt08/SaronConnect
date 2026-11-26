namespace SaronConnect.Application.DTOs.Settings;

// Shapes follow AppSettings and Councillor in src/app/core/models/councillor.model.ts.

public sealed record NotificationPreferencesDto
{
    public bool NewCase { get; init; }
    public bool OverdueFollowUp { get; init; }
    public bool WeeklySummary { get; init; }
}

public sealed record CouncillorProfileResponse
{
    public string FullName { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Ward { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string Phone { get; init; } = string.Empty;
    public string OfficeAddress { get; init; } = string.Empty;
    public string OfficeHours { get; init; } = string.Empty;
    /// <summary>Only returned to staff.</summary>
    public NotificationPreferencesDto? Notifications { get; init; }
}

public sealed record SettingsResponse
{
    public string MunicipalReportingUrl { get; init; } = string.Empty;
    public bool CouncillorAssistanceEnabled { get; init; }
    /// <summary>Whether residents may submit reports without signing in.</summary>
    public bool AnonymousReportsEnabled { get; init; }
    public CouncillorProfileResponse Councillor { get; init; } = new();
}

public sealed record UpdateSettingsRequest
{
    public string MunicipalReportingUrl { get; init; } = string.Empty;
    public bool CouncillorAssistanceEnabled { get; init; }
}

public sealed record UpdateCouncillorProfileRequest
{
    public string FullName { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Ward { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string Phone { get; init; } = string.Empty;
    public string OfficeAddress { get; init; } = string.Empty;
    public string OfficeHours { get; init; } = string.Empty;
    public NotificationPreferencesDto Notifications { get; init; } = new();
}
