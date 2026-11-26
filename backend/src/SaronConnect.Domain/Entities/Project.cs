using SaronConnect.Domain.Common;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Domain.Entities;

public sealed record ProjectDetails(
    string Title,
    string Description,
    string Location,
    ProjectCategory Category,
    ProjectStatus Status,
    int ProgressPercentage,
    DateOnly StartDate,
    DateOnly ExpectedEndDate,
    string ImageUrl);

/// <summary>A development project shown on the public Development pages.</summary>
public class Project : Entity
{
    private readonly List<ProjectMilestone> _milestones = [];
    private readonly List<ProjectUpdate> _updates = [];

    private Project()
    {
    }

    public string Title { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public string Location { get; private set; } = string.Empty;
    public ProjectCategory Category { get; private set; }
    public ProjectStatus Status { get; private set; }
    public int ProgressPercentage { get; private set; }
    public DateOnly StartDate { get; private set; }
    public DateOnly ExpectedEndDate { get; private set; }
    public DateTime CreatedDate { get; private set; }
    public DateTime LastUpdated { get; private set; }
    public string ImageUrl { get; private set; } = string.Empty;

    public IReadOnlyCollection<ProjectMilestone> Milestones => _milestones;
    public IReadOnlyCollection<ProjectUpdate> Updates => _updates;

    public bool IsActive => Status is ProjectStatus.InProgress or ProjectStatus.Delayed;

    public static Project Create(ProjectDetails details, DateTime now)
    {
        var project = new Project { CreatedDate = now };
        project.Update(details, now);
        return project;
    }

    public void Update(ProjectDetails details, DateTime now)
    {
        if (details.ProgressPercentage is < 0 or > 100)
        {
            throw new DomainException("Progress must be between 0 and 100.");
        }
        if (details.ExpectedEndDate < details.StartDate)
        {
            throw new DomainException("The expected end date must be on or after the start date.");
        }

        Title = details.Title.Trim();
        Description = details.Description.Trim();
        Location = details.Location.Trim();
        Category = details.Category;
        Status = details.Status;
        ProgressPercentage = details.ProgressPercentage;
        StartDate = details.StartDate;
        ExpectedEndDate = details.ExpectedEndDate;
        ImageUrl = details.ImageUrl.Trim();
        LastUpdated = now;
    }

    public ProjectMilestone AddMilestone(string title, string? description, DateOnly targetDate, DateTime now)
    {
        var milestone = new ProjectMilestone(Id, title.Trim(), description?.Trim(), targetDate);
        _milestones.Add(milestone);
        LastUpdated = now;
        return milestone;
    }

    public void SetMilestoneStatus(Guid milestoneId, MilestoneStatus status, DateOnly today, DateTime now)
    {
        FindMilestone(milestoneId).SetStatus(status, today);
        LastUpdated = now;
    }

    public void RemoveMilestone(Guid milestoneId, DateTime now)
    {
        _milestones.Remove(FindMilestone(milestoneId));
        LastUpdated = now;
    }

    public ProjectUpdate AddUpdate(string message, DateTime now)
    {
        var update = new ProjectUpdate(Id, message.Trim(), now);
        _updates.Add(update);
        LastUpdated = now;
        return update;
    }

    private ProjectMilestone FindMilestone(Guid milestoneId) =>
        _milestones.FirstOrDefault(m => m.Id == milestoneId)
        ?? throw new DomainException("The milestone does not belong to this project.");
}

public class ProjectMilestone : Entity
{
    private ProjectMilestone()
    {
    }

    internal ProjectMilestone(Guid projectId, string title, string? description, DateOnly targetDate)
    {
        ProjectId = projectId;
        Title = title;
        Description = description;
        TargetDate = targetDate;
        Status = MilestoneStatus.Planned;
    }

    public Guid ProjectId { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public MilestoneStatus Status { get; private set; }
    public DateOnly TargetDate { get; private set; }
    public DateOnly? CompletedDate { get; private set; }

    internal void SetStatus(MilestoneStatus status, DateOnly today)
    {
        Status = status;
        CompletedDate = status == MilestoneStatus.Completed ? CompletedDate ?? today : null;
    }
}

/// <summary>A public progress update on a project.</summary>
public class ProjectUpdate : Entity
{
    private ProjectUpdate()
    {
    }

    internal ProjectUpdate(Guid projectId, string message, DateTime now)
    {
        ProjectId = projectId;
        Message = message;
        CreatedDate = now;
    }

    public Guid ProjectId { get; private set; }
    public string Message { get; private set; } = string.Empty;
    public DateTime CreatedDate { get; private set; }
}
