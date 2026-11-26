using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Projects;
using SaronConnect.Application.Interfaces.Repositories;
using SaronConnect.Application.Interfaces.Services;
using SaronConnect.Application.Mappings;
using SaronConnect.Domain.Entities;

namespace SaronConnect.Application.Services;

public sealed class ProjectService(
    IProjectRepository projects,
    IUnitOfWork unitOfWork,
    IAuditLogger audit,
    ICurrentUser currentUser,
    AppClock clock) : IProjectService
{
    public async Task<PagedResult<ProjectResponse>> ListAsync(ProjectListQuery query, CancellationToken cancellationToken)
    {
        var (items, total) = await projects.ListAsync(query.Status, query.Category, query.Skip, query.SafePageSize, cancellationToken);
        return new PagedResult<ProjectResponse>(items.Select(p => p.ToResponse()).ToList(), total, query.SafePage, query.SafePageSize);
    }

    public async Task<ProjectResponse> GetAsync(Guid id, CancellationToken cancellationToken) =>
        (await LoadAsync(id, cancellationToken)).ToResponse();

    public async Task<ProjectResponse> CreateAsync(ProjectRequest request, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        var project = Project.Create(ToDetails(request), clock.UtcNow);
        projects.Add(project);
        audit.Record("ProjectCreated", nameof(Project), project.Id.ToString(), $"Created project \"{project.Title}\"");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return project.ToResponse();
    }

    public async Task<ProjectResponse> UpdateAsync(Guid id, ProjectRequest request, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        var project = await LoadAsync(id, cancellationToken);
        project.Update(ToDetails(request), clock.UtcNow);
        audit.Record("ProjectUpdated", nameof(Project), project.Id.ToString(), $"Updated project \"{project.Title}\"");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return project.ToResponse();
    }

    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        var project = await LoadAsync(id, cancellationToken);
        projects.Remove(project);
        audit.Record("ProjectDeleted", nameof(Project), project.Id.ToString(), $"Deleted project \"{project.Title}\"");
        await unitOfWork.SaveChangesAsync(cancellationToken);
    }

    public async Task<ProjectResponse> AddMilestoneAsync(Guid id, MilestoneRequest request, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        var project = await LoadAsync(id, cancellationToken);
        project.AddMilestone(request.Title, request.Description, request.TargetDate!.Value, clock.UtcNow);
        audit.Record("ProjectMilestoneAdded", nameof(Project), project.Id.ToString(), $"Added milestone \"{request.Title.Trim()}\"");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return project.ToResponse();
    }

    public async Task<ProjectResponse> UpdateMilestoneAsync(Guid id, Guid milestoneId, UpdateMilestoneRequest request, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        var project = await LoadAsync(id, cancellationToken);
        project.SetMilestoneStatus(milestoneId, request.Status!.Value, clock.Today, clock.UtcNow);
        audit.Record("ProjectMilestoneUpdated", nameof(Project), project.Id.ToString(), $"Milestone {milestoneId} set to {request.Status}");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return project.ToResponse();
    }

    public async Task<ProjectResponse> RemoveMilestoneAsync(Guid id, Guid milestoneId, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        var project = await LoadAsync(id, cancellationToken);
        project.RemoveMilestone(milestoneId, clock.UtcNow);
        audit.Record("ProjectMilestoneRemoved", nameof(Project), project.Id.ToString(), $"Removed milestone {milestoneId}");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return project.ToResponse();
    }

    public async Task<ProjectResponse> AddUpdateAsync(Guid id, ProjectUpdateRequest request, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        var project = await LoadAsync(id, cancellationToken);
        project.AddUpdate(request.Message, clock.UtcNow);
        audit.Record("ProjectUpdatePublished", nameof(Project), project.Id.ToString(), "Published a project update");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return project.ToResponse();
    }

    private async Task<Project> LoadAsync(Guid id, CancellationToken cancellationToken) =>
        await projects.GetByIdAsync(id, cancellationToken) ?? throw new NotFoundException();

    private static ProjectDetails ToDetails(ProjectRequest r) => new(
        r.Title,
        r.Description,
        r.Location,
        r.Category!.Value,
        r.Status!.Value,
        r.Progress,
        r.StartDate!.Value,
        r.ExpectedCompletion!.Value,
        r.ImageUrl ?? string.Empty);
}
