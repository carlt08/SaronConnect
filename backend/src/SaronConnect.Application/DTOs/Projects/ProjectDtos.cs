using SaronConnect.Application.Common;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Application.DTOs.Projects;

// Property names follow the Angular models (see src/app/core/models/project.model.ts).

public sealed record ProjectRequest
{
    public string Title { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public ProjectCategory? Category { get; init; }
    public ProjectStatus? Status { get; init; }
    /// <summary>0-100.</summary>
    public int Progress { get; init; }
    public DateOnly? StartDate { get; init; }
    public DateOnly? ExpectedCompletion { get; init; }
    /// <summary>An app asset path (assets/...) or an https:// URL.</summary>
    public string? ImageUrl { get; init; }
}

public sealed record MilestoneRequest
{
    public string Title { get; init; } = string.Empty;
    public string? Description { get; init; }
    public DateOnly? TargetDate { get; init; }
}

public sealed record UpdateMilestoneRequest
{
    public MilestoneStatus? Status { get; init; }
}

public sealed record ProjectUpdateRequest
{
    public string Message { get; init; } = string.Empty;
}

public sealed record ProjectListQuery : PageQuery
{
    public ProjectStatus? Status { get; init; }
    public ProjectCategory? Category { get; init; }
}

public sealed record MilestoneResponse(
    Guid Id,
    string Title,
    string? Description,
    MilestoneStatus Status,
    DateOnly TargetDate,
    bool Completed,
    DateOnly? CompletedDate);

public sealed record ProjectUpdateResponse(Guid Id, string Message, DateTime CreatedAt);

public sealed record ProjectResponse
{
    public Guid Id { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public ProjectCategory Category { get; init; }
    public ProjectStatus Status { get; init; }
    public int Progress { get; init; }
    public DateOnly StartDate { get; init; }
    public DateOnly ExpectedCompletion { get; init; }
    public DateTime UpdatedAt { get; init; }
    public string ImageUrl { get; init; } = string.Empty;
    public IReadOnlyList<MilestoneResponse> Milestones { get; init; } = [];
    public IReadOnlyList<ProjectUpdateResponse> Updates { get; init; } = [];
}
