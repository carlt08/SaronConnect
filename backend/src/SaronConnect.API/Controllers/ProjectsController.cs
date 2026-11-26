using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SaronConnect.API.Configuration;
using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Projects;
using SaronConnect.Application.Interfaces.Services;

namespace SaronConnect.API.Controllers;

[ApiController]
[Route("api/projects")]
[Produces("application/json")]
public sealed class ProjectsController(IProjectService projects) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public Task<PagedResult<ProjectResponse>> List([FromQuery] ProjectListQuery query, CancellationToken cancellationToken) =>
        projects.ListAsync(query, cancellationToken);

    [HttpGet("{id:guid}")]
    [AllowAnonymous]
    public Task<ProjectResponse> Get(Guid id, CancellationToken cancellationToken) => projects.GetAsync(id, cancellationToken);

    [HttpPost]
    [Authorize(Policy = Policies.Staff)]
    [ProducesResponseType<ProjectResponse>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Create(ProjectRequest request, CancellationToken cancellationToken)
    {
        var created = await projects.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Policies.Staff)]
    public Task<ProjectResponse> Update(Guid id, ProjectRequest request, CancellationToken cancellationToken) =>
        projects.UpdateAsync(id, request, cancellationToken);

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Policies.Staff)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await projects.DeleteAsync(id, cancellationToken);
        return NoContent();
    }

    [HttpPost("{id:guid}/milestones")]
    [Authorize(Policy = Policies.Staff)]
    public Task<ProjectResponse> AddMilestone(Guid id, MilestoneRequest request, CancellationToken cancellationToken) =>
        projects.AddMilestoneAsync(id, request, cancellationToken);

    [HttpPatch("{id:guid}/milestones/{milestoneId:guid}")]
    [Authorize(Policy = Policies.Staff)]
    public Task<ProjectResponse> UpdateMilestone(Guid id, Guid milestoneId, UpdateMilestoneRequest request, CancellationToken cancellationToken) =>
        projects.UpdateMilestoneAsync(id, milestoneId, request, cancellationToken);

    [HttpDelete("{id:guid}/milestones/{milestoneId:guid}")]
    [Authorize(Policy = Policies.Staff)]
    public Task<ProjectResponse> RemoveMilestone(Guid id, Guid milestoneId, CancellationToken cancellationToken) =>
        projects.RemoveMilestoneAsync(id, milestoneId, cancellationToken);

    /// <summary>Publishes a public progress update on the project page.</summary>
    [HttpPost("{id:guid}/updates")]
    [Authorize(Policy = Policies.Staff)]
    public Task<ProjectResponse> AddUpdate(Guid id, ProjectUpdateRequest request, CancellationToken cancellationToken) =>
        projects.AddUpdateAsync(id, request, cancellationToken);
}
