using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SaronConnect.API.Configuration;
using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Announcements;
using SaronConnect.Application.Interfaces.Services;

namespace SaronConnect.API.Controllers;

[ApiController]
[Route("api/announcements")]
[Produces("application/json")]
public sealed class AnnouncementsController(IAnnouncementService announcements) : ControllerBase
{
    /// <summary>Residents get published, non-expired notices. Staff can add includeUnpublished=true.</summary>
    [HttpGet]
    [AllowAnonymous]
    public Task<PagedResult<AnnouncementResponse>> List([FromQuery] AnnouncementListQuery query, CancellationToken cancellationToken) =>
        announcements.ListAsync(query, cancellationToken);

    [HttpGet("{id:guid}")]
    [AllowAnonymous]
    public Task<AnnouncementResponse> Get(Guid id, CancellationToken cancellationToken) => announcements.GetAsync(id, cancellationToken);

    [HttpPost]
    [Authorize(Policy = Policies.Staff)]
    [ProducesResponseType<AnnouncementResponse>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Create(AnnouncementRequest request, CancellationToken cancellationToken)
    {
        var created = await announcements.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Policies.Staff)]
    public Task<AnnouncementResponse> Update(Guid id, AnnouncementRequest request, CancellationToken cancellationToken) =>
        announcements.UpdateAsync(id, request, cancellationToken);

    [HttpPatch("{id:guid}/publish")]
    [Authorize(Policy = Policies.Staff)]
    public Task<AnnouncementResponse> SetPublished(Guid id, SetPublishedRequest request, CancellationToken cancellationToken) =>
        announcements.SetPublishedAsync(id, request, cancellationToken);

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Policies.Staff)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await announcements.DeleteAsync(id, cancellationToken);
        return NoContent();
    }
}
