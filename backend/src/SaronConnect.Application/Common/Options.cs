namespace SaronConnect.Application.Common;

public sealed class CaseOptions
{
    public const string SectionName = "Cases";

    /// <summary>Allow residents to submit reports without an account.</summary>
    public bool AllowAnonymousReports { get; set; } = true;

    /// <summary>Ward assigned to new reports. Councillors only see cases from their own ward.</summary>
    public string Ward { get; set; } = "Saron";

    /// <summary>Version of the privacy notice the resident agreed to.</summary>
    public string ConsentVersion { get; set; } = "2026-01";
}

public sealed class FileUploadOptions
{
    public const string SectionName = "FileUploads";

    /// <summary>Folder for uploaded files. Must be outside the web root.</summary>
    public string StoragePath { get; set; } = "App_Data/uploads";
    public int MaxFilesPerCase { get; set; } = 3;
    public long MaxFileBytes { get; set; } = 2 * 1024 * 1024;
}

public sealed class RegionOptions
{
    public const string SectionName = "Region";

    /// <summary>Used to decide what "today" is for follow-up dates and expiry dates.</summary>
    public string TimeZone { get; set; } = "Africa/Johannesburg";
}

/// <summary>
/// Which notification channels are switched on. Delivery settings (SMTP server, WhatsApp keys) are read by
/// Infrastructure from the same "Notifications" section.
/// </summary>
public sealed class NotificationOptions
{
    public const string SectionName = "Notifications";

    /// <summary>Public address of the site, used for links in messages, e.g. https://saronconnect.example.</summary>
    public string PublicSiteUrl { get; set; } = "http://localhost:4200";
    public ChannelSwitch Email { get; set; } = new();
    public ChannelSwitch WhatsApp { get; set; } = new();

    public sealed class ChannelSwitch
    {
        public bool Enabled { get; set; }
    }
}
