using SaronConnect.Application.DTOs.Cases;
using SaronConnect.Domain.Common;
using SaronConnect.Domain.Entities;

namespace SaronConnect.Application.Mappings;

public static class CaseMappings
{
    public const string Unassigned = "Unassigned";

    public static CaseResponse ToResponse(this Case c) => new()
    {
        Id = c.Id,
        Reference = c.ReferenceNumber,
        Category = c.Category,
        Title = c.Title,
        Description = c.Description,
        Location = c.Location,
        Latitude = c.Latitude,
        Longitude = c.Longitude,
        Ward = c.Ward,
        Resident = new ResidentContactDto
        {
            FullName = c.ResidentFullName,
            Phone = c.ResidentPhone,
            Email = c.ResidentEmail,
            PreferredContact = c.PreferredContactMethod
        },
        SubmittedAnonymously = c.ResidentId is null,
        Attachments = c.Attachments
            .OrderBy(a => a.UploadedDate)
            .Select(a => new AttachmentResponse(a.Id, a.FileName, a.ContentType, a.SizeBytes, $"/api/cases/{c.Id}/attachments/{a.Id}"))
            .ToList(),
        Status = c.Status,
        Priority = c.Priority,
        AssignedTo = c.AssignedCouncillorName ?? Unassigned,
        AssignedToUserId = c.AssignedCouncillorId,
        MunicipalReference = c.MunicipalReferenceNumber,
        MunicipalFeedback = c.MunicipalFeedback,
        FollowUpDate = c.FollowUpDate,
        SubmittedAt = c.CreatedDate,
        UpdatedAt = c.UpdatedDate,
        ResolvedAt = c.ResolvedDate,
        ConsentGivenAt = c.ConsentGivenDate,
        ConsentVersion = c.ConsentVersion,
        Notes = c.Notes.OrderBy(n => n.CreatedDate).Select(ToResponse).ToList(),
        Updates = c.Updates.OrderBy(u => u.CreatedDate).Select(ToResponse).ToList(),
        Activity = c.Activities
            .OrderBy(a => a.CreatedDate)
            .Select(a => new CaseActivityResponse(a.Id, a.Type, a.Text, a.ActorName, a.CreatedDate))
            .ToList()
    };

    public static CaseSummaryResponse ToSummary(this Case c) => new()
    {
        Id = c.Id,
        Reference = c.ReferenceNumber,
        Category = c.Category,
        Title = c.Title,
        Location = c.Location,
        Ward = c.Ward,
        ResidentName = c.ResidentFullName,
        Status = c.Status,
        Priority = c.Priority,
        AssignedTo = c.AssignedCouncillorName ?? Unassigned,
        AssignedToUserId = c.AssignedCouncillorId,
        MunicipalReference = c.MunicipalReferenceNumber,
        FollowUpDate = c.FollowUpDate,
        SubmittedAt = c.CreatedDate,
        UpdatedAt = c.UpdatedDate,
        ResolvedAt = c.ResolvedDate
    };

    /// <summary>The resident-safe view. Only public updates are included.</summary>
    public static PublicCaseResponse ToPublicView(this Case c) => new()
    {
        Reference = c.ReferenceNumber,
        Category = c.Category,
        Title = c.Title,
        Description = c.Description,
        Location = c.Location,
        SubmittedAt = c.CreatedDate,
        UpdatedAt = c.UpdatedDate,
        Status = c.Status,
        AssistanceStatus = CaseText.AssistanceStatus(c.Status),
        MunicipalReference = c.MunicipalReferenceNumber,
        Updates = c.Updates.Where(u => u.IsPublic).OrderBy(u => u.CreatedDate).Select(ToResponse).ToList()
    };

    public static CaseSubmissionResponse ToSubmissionResponse(this Case c) =>
        new(c.ReferenceNumber, c.Category, c.Title, c.Location, c.Status, c.CreatedDate);

    public static CaseUpdateResponse ToResponse(this CaseUpdate u) => new(u.Id, u.Message, u.Status, u.CreatedByName, u.CreatedDate);

    public static CaseNoteResponse ToResponse(this CaseNote n) => new(n.Id, n.Note, n.CreatedByName, n.CreatedDate);
}
