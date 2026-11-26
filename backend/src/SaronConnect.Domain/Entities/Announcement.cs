using SaronConnect.Domain.Common;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Domain.Entities;

public sealed record AnnouncementDetails(
    string Title,
    string Summary,
    string Body,
    AnnouncementCategory Category,
    AnnouncementPriority Priority,
    DateOnly? ExpiryDate,
    string? ImageUrl);

/// <summary>A community notice. Residents only see published notices that have not expired.</summary>
public class Announcement : Entity
{
    private Announcement()
    {
    }

    public string Title { get; private set; } = string.Empty;
    public string Summary { get; private set; } = string.Empty;
    /// <summary>The full description of the notice.</summary>
    public string Body { get; private set; } = string.Empty;
    public AnnouncementCategory Category { get; private set; }
    public AnnouncementPriority Priority { get; private set; }
    public DateTime PublishedDate { get; private set; }
    public DateOnly? ExpiryDate { get; private set; }
    public bool IsPublished { get; private set; }
    public string? ImageUrl { get; private set; }
    public DateTime CreatedDate { get; private set; }
    public DateTime UpdatedDate { get; private set; }

    public static Announcement Create(AnnouncementDetails details, bool publish, DateTime now)
    {
        var announcement = new Announcement { CreatedDate = now, PublishedDate = now, IsPublished = publish };
        announcement.Update(details, now);
        return announcement;
    }

    public void Update(AnnouncementDetails details, DateTime now)
    {
        Title = details.Title.Trim();
        Summary = details.Summary.Trim();
        Body = details.Body.Trim();
        Category = details.Category;
        Priority = details.Priority;
        ExpiryDate = details.ExpiryDate;
        ImageUrl = string.IsNullOrWhiteSpace(details.ImageUrl) ? null : details.ImageUrl.Trim();
        UpdatedDate = now;
    }

    public void SetPublished(bool publish, DateTime now)
    {
        if (publish && !IsPublished)
        {
            PublishedDate = now;
        }
        IsPublished = publish;
        UpdatedDate = now;
    }

    public bool IsActive(DateOnly today) => IsPublished && (ExpiryDate is null || ExpiryDate >= today);
}
