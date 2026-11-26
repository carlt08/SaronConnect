using SaronConnect.Application.DTOs.Announcements;
using SaronConnect.Application.DTOs.Projects;
using SaronConnect.Domain.Entities;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Application.Mappings;

public static class ProjectMappings
{
    public static ProjectResponse ToResponse(this Project p) => new()
    {
        Id = p.Id,
        Title = p.Title,
        Description = p.Description,
        Location = p.Location,
        Category = p.Category,
        Status = p.Status,
        Progress = p.ProgressPercentage,
        StartDate = p.StartDate,
        ExpectedCompletion = p.ExpectedEndDate,
        UpdatedAt = p.LastUpdated,
        ImageUrl = p.ImageUrl,
        Milestones = p.Milestones
            .OrderBy(m => m.TargetDate)
            .Select(m => new MilestoneResponse(m.Id, m.Title, m.Description, m.Status, m.TargetDate,
                m.Status == MilestoneStatus.Completed, m.CompletedDate))
            .ToList(),
        Updates = p.Updates
            .OrderByDescending(u => u.CreatedDate)
            .Select(u => new ProjectUpdateResponse(u.Id, u.Message, u.CreatedDate))
            .ToList()
    };
}

public static class AnnouncementMappings
{
    public static AnnouncementResponse ToResponse(this Announcement a) => new()
    {
        Id = a.Id,
        Title = a.Title,
        Category = a.Category,
        Summary = a.Summary,
        Body = a.Body,
        PublishedAt = a.PublishedDate,
        ExpiresAt = a.ExpiryDate,
        ImageUrl = a.ImageUrl,
        Priority = a.Priority,
        Published = a.IsPublished
    };
}
