using SaronConnect.Application.Common;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Application.DTOs.Cases;

// Property names follow the Angular models (see src/app/core/models/case.model.ts).

public sealed record ResidentContactDto
{
    public string FullName { get; init; } = string.Empty;
    public string Phone { get; init; } = string.Empty;
    public string? Email { get; init; }
    public ContactMethod? PreferredContact { get; init; }
}

public sealed record NewAttachmentDto
{
    public string FileName { get; init; } = string.Empty;
    /// <summary>Base64 or a data URL. Only JPEG, PNG and WebP images are accepted.</summary>
    public string Content { get; init; } = string.Empty;
}

public sealed record CreateCaseRequest
{
    public CaseCategory? Category { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public double? Latitude { get; init; }
    public double? Longitude { get; init; }
    public ResidentContactDto Resident { get; init; } = new();
    /// <summary>The resident must agree to the privacy notice.</summary>
    public bool ConsentGiven { get; init; }
    public IReadOnlyList<NewAttachmentDto> Attachments { get; init; } = [];
}

/// <summary>Returned to the resident after submission. Contains no private details.</summary>
public sealed record CaseSubmissionResponse(
    string Reference,
    CaseCategory Category,
    string Title,
    string Location,
    CaseStatus Status,
    DateTime SubmittedAt);

public sealed record UpdateCaseRequest
{
    public CaseCategory? Category { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public double? Latitude { get; init; }
    public double? Longitude { get; init; }
    public CasePriority? Priority { get; init; }
    public DateOnly? FollowUpDate { get; init; }
    /// <summary>User id of a staff member, or null to clear the assignment.</summary>
    public string? AssignedToUserId { get; init; }
}

public sealed record ChangeCaseStatusRequest
{
    public CaseStatus? Status { get; init; }
    /// <summary>Optional resident-facing message. A standard message is used when empty.</summary>
    public string? Message { get; init; }
}

public sealed record CaseUpdateRequest
{
    public string Message { get; init; } = string.Empty;
}

public sealed record CaseNoteRequest
{
    public string Note { get; init; } = string.Empty;
}

public sealed record MunicipalReferenceRequest
{
    public string MunicipalReference { get; init; } = string.Empty;
    public string? Feedback { get; init; }
}

public sealed record TrackCaseRequest
{
    /// <summary>The phone number given when the request was submitted.</summary>
    public string Phone { get; init; } = string.Empty;
}

public sealed record CaseListQuery : PageQuery
{
    public string? Q { get; init; }
    public CaseStatus? Status { get; init; }
    public CaseCategory? Category { get; init; }
    public CasePriority? Priority { get; init; }
    public DateOnly? From { get; init; }
    public DateOnly? To { get; init; }
    /// <summary>newest (default), oldest or updated.</summary>
    public string? Sort { get; init; }
}

public sealed record AttachmentResponse(Guid Id, string FileName, string MimeType, long SizeBytes, string Url);

public sealed record CaseNoteResponse(Guid Id, string Text, string Author, DateTime CreatedAt);

public sealed record CaseUpdateResponse(Guid Id, string Message, CaseStatus? Status, string Author, DateTime CreatedAt);

public sealed record CaseActivityResponse(Guid Id, CaseActivityType Type, string Text, string Actor, DateTime CreatedAt);

/// <summary>Full case for staff. Contains private resident details and internal notes.</summary>
public sealed record CaseResponse
{
    public Guid Id { get; init; }
    public string Reference { get; init; } = string.Empty;
    public CaseCategory Category { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public double? Latitude { get; init; }
    public double? Longitude { get; init; }
    public string Ward { get; init; } = string.Empty;
    public ResidentContactDto Resident { get; init; } = new();
    public bool SubmittedAnonymously { get; init; }
    public IReadOnlyList<AttachmentResponse> Attachments { get; init; } = [];
    public CaseStatus Status { get; init; }
    public CasePriority Priority { get; init; }
    public string AssignedTo { get; init; } = string.Empty;
    public string? AssignedToUserId { get; init; }
    public string? MunicipalReference { get; init; }
    public string? MunicipalFeedback { get; init; }
    public DateOnly? FollowUpDate { get; init; }
    public DateTime SubmittedAt { get; init; }
    public DateTime UpdatedAt { get; init; }
    public DateTime? ResolvedAt { get; init; }
    public DateTime ConsentGivenAt { get; init; }
    public string ConsentVersion { get; init; } = string.Empty;
    public IReadOnlyList<CaseNoteResponse> Notes { get; init; } = [];
    public IReadOnlyList<CaseUpdateResponse> Updates { get; init; } = [];
    public IReadOnlyList<CaseActivityResponse> Activity { get; init; } = [];
}

/// <summary>Case list row for staff.</summary>
public sealed record CaseSummaryResponse
{
    public Guid Id { get; init; }
    public string Reference { get; init; } = string.Empty;
    public CaseCategory Category { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public string Ward { get; init; } = string.Empty;
    public string ResidentName { get; init; } = string.Empty;
    public CaseStatus Status { get; init; }
    public CasePriority Priority { get; init; }
    public string AssignedTo { get; init; } = string.Empty;
    public string? AssignedToUserId { get; init; }
    public string? MunicipalReference { get; init; }
    public DateOnly? FollowUpDate { get; init; }
    public DateTime SubmittedAt { get; init; }
    public DateTime UpdatedAt { get; init; }
    public DateTime? ResolvedAt { get; init; }
}

/// <summary>The only case shape returned to residents. No contact details, notes, assignee or activity.</summary>
public sealed record PublicCaseResponse
{
    public string Reference { get; init; } = string.Empty;
    public CaseCategory Category { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public DateTime SubmittedAt { get; init; }
    public DateTime UpdatedAt { get; init; }
    public CaseStatus Status { get; init; }
    public string AssistanceStatus { get; init; } = string.Empty;
    public string? MunicipalReference { get; init; }
    public IReadOnlyList<CaseUpdateResponse> Updates { get; init; } = [];
}

public sealed record PublicStatisticsResponse(int RequestsReceived, int RequestsResolved);

public sealed record StaffMemberResponse(string Id, string FullName, string Role);

public sealed record AttachmentContent(Stream Content, string ContentType, string FileName);
