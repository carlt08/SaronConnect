using SaronConnect.Application.Common;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Application.DTOs.Announcements;

// Property names follow the Angular models (see src/app/core/models/announcement.model.ts).

public sealed record AnnouncementRequest
{
    public string Title { get; init; } = string.Empty;
    public AnnouncementCategory? Category { get; init; }
    public AnnouncementPriority? Priority { get; init; }
    public string Summary { get; init; } = string.Empty;
    public string Body { get; init; } = string.Empty;
    public DateOnly? ExpiresAt { get; init; }
    public string? ImageUrl { get; init; }
    /// <summary>Only used when creating. Use PATCH /publish to change it later.</summary>
    public bool Publish { get; init; }
}

public sealed record SetPublishedRequest
{
    public bool Published { get; init; }
}

public sealed record AnnouncementListQuery : PageQuery
{
    /// <summary>Staff only: include drafts and expired notices.</summary>
    public bool IncludeUnpublished { get; init; }
    public AnnouncementCategory? Category { get; init; }
}

public sealed record AnnouncementResponse
{
    public Guid Id { get; init; }
    public string Title { get; init; } = string.Empty;
    public AnnouncementCategory Category { get; init; }
    public string Summary { get; init; } = string.Empty;
    public string Body { get; init; } = string.Empty;
    public DateTime PublishedAt { get; init; }
    public DateOnly? ExpiresAt { get; init; }
    public string? ImageUrl { get; init; }
    public AnnouncementPriority Priority { get; init; }
    public bool Published { get; init; }
}
