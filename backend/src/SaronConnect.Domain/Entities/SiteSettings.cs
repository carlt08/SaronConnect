using SaronConnect.Domain.Common;

namespace SaronConnect.Domain.Entities;

/// <summary>Runtime settings and the public councillor profile. There is exactly one row.</summary>
public class SiteSettings
{
    public const int SingletonId = 1;

    private SiteSettings()
    {
    }

    public int Id { get; private set; } = SingletonId;

    public string MunicipalReportingUrl { get; private set; } = string.Empty;
    public bool CouncillorAssistanceEnabled { get; private set; }

    public string CouncillorName { get; private set; } = string.Empty;
    public string CouncillorTitle { get; private set; } = string.Empty;
    public string CouncillorWard { get; private set; } = string.Empty;
    public string CouncillorEmail { get; private set; } = string.Empty;
    public string CouncillorPhone { get; private set; } = string.Empty;
    public string OfficeAddress { get; private set; } = string.Empty;
    public string OfficeHours { get; private set; } = string.Empty;

    // Stored for the future notifications phase. Nothing sends notifications yet.
    public bool NotifyNewCase { get; private set; }
    public bool NotifyOverdueFollowUp { get; private set; }
    public bool NotifyWeeklySummary { get; private set; }

    public DateTime UpdatedDate { get; private set; }

    public void UpdateReporting(string municipalReportingUrl, bool councillorAssistanceEnabled, DateTime now)
    {
        if (!Uri.TryCreate(municipalReportingUrl.Trim(), UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps)
        {
            throw new DomainException("The municipal reporting URL must be a valid https:// address.");
        }
        MunicipalReportingUrl = uri.ToString();
        CouncillorAssistanceEnabled = councillorAssistanceEnabled;
        UpdatedDate = now;
    }

    public void UpdateCouncillorProfile(string name, string title, string ward, string email, string phone,
        string officeAddress, string officeHours, DateTime now)
    {
        CouncillorName = name.Trim();
        CouncillorTitle = title.Trim();
        CouncillorWard = ward.Trim();
        CouncillorEmail = email.Trim();
        CouncillorPhone = phone.Trim();
        OfficeAddress = officeAddress.Trim();
        OfficeHours = officeHours.Trim();
        UpdatedDate = now;
    }

    public void UpdateNotificationPreferences(bool newCase, bool overdueFollowUp, bool weeklySummary, DateTime now)
    {
        NotifyNewCase = newCase;
        NotifyOverdueFollowUp = overdueFollowUp;
        NotifyWeeklySummary = weeklySummary;
        UpdatedDate = now;
    }
}
