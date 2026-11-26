using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using SaronConnect.API.Configuration;
using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Cases;
using SaronConnect.Application.Interfaces.Services;

namespace SaronConnect.API.Controllers;

/// <summary>
/// Community reports and councillor-assistance cases. A SaronConnect case is never an official municipal ticket;
/// the municipal reference is recorded separately once the municipality supplies one.
/// </summary>
[ApiController]
[Route("api/cases")]
[Produces("application/json")]
public sealed class CasesController(ICaseService cases) : ControllerBase
{
    /// <summary>Staff case list. Councillors only see cases from their ward.</summary>
    [HttpGet]
    [Authorize(Policy = Policies.Staff)]
    public Task<PagedResult<CaseSummaryResponse>> List([FromQuery] CaseListQuery query, CancellationToken cancellationToken) =>
        cases.ListAsync(query, cancellationToken);

    /// <summary>Public totals for the home page.</summary>
    [HttpGet("statistics")]
    [AllowAnonymous]
    public Task<PublicStatisticsResponse> Statistics(CancellationToken cancellationToken) =>
        cases.GetPublicStatisticsAsync(cancellationToken);

    /// <summary>Staff members a case can be assigned to.</summary>
    [HttpGet("assignees")]
    [Authorize(Policy = Policies.Staff)]
    public Task<IReadOnlyList<StaffMemberResponse>> Assignees(CancellationToken cancellationToken) =>
        cases.GetAssigneesAsync(cancellationToken);

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Policies.Staff)]
    public Task<CaseResponse> Get(Guid id, CancellationToken cancellationToken) => cases.GetAsync(id, cancellationToken);

    /// <summary>Submits a report for councillor assistance. Anonymous submission can be switched off in configuration.</summary>
    [HttpPost]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.CaseSubmission)]
    [RequestSizeLimit(12 * 1024 * 1024)]
    [ProducesResponseType<CaseSubmissionResponse>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Submit(CreateCaseRequest request, CancellationToken cancellationToken)
    {
        var created = await cases.SubmitAsync(request, cancellationToken);
        return Created($"/api/cases/track/{created.Reference}", created);
    }

    /// <summary>Edits handling details: category, text, priority, follow-up date and assignee.</summary>
    [HttpPut("{id:guid}")]
    [Authorize(Policy = Policies.Staff)]
    public Task<CaseResponse> Update(Guid id, UpdateCaseRequest request, CancellationToken cancellationToken) =>
        cases.UpdateAsync(id, request, cancellationToken);

    [HttpPatch("{id:guid}/status")]
    [Authorize(Policy = Policies.Staff)]
    public Task<CaseResponse> ChangeStatus(Guid id, ChangeCaseStatusRequest request, CancellationToken cancellationToken) =>
        cases.ChangeStatusAsync(id, request, cancellationToken);

    /// <summary>Publishes a resident-facing update (visible on the tracking page).</summary>
    [HttpPost("{id:guid}/updates")]
    [Authorize(Policy = Policies.Staff)]
    [ProducesResponseType<CaseUpdateResponse>(StatusCodes.Status201Created)]
    public async Task<IActionResult> AddUpdate(Guid id, CaseUpdateRequest request, CancellationToken cancellationToken)
    {
        var update = await cases.AddUpdateAsync(id, request, cancellationToken);
        return Created($"/api/cases/{id}/updates", update);
    }

    /// <summary>Resident-facing updates. Available to staff and to the resident who owns the case.</summary>
    [HttpGet("{id:guid}/updates")]
    [Authorize]
    public Task<IReadOnlyList<CaseUpdateResponse>> GetUpdates(Guid id, CancellationToken cancellationToken) =>
        cases.GetUpdatesAsync(id, cancellationToken);

    /// <summary>Adds an internal note. Notes are never returned by resident-facing endpoints.</summary>
    [HttpPost("{id:guid}/notes")]
    [Authorize(Policy = Policies.Staff)]
    [ProducesResponseType<CaseNoteResponse>(StatusCodes.Status201Created)]
    public async Task<IActionResult> AddNote(Guid id, CaseNoteRequest request, CancellationToken cancellationToken)
    {
        var note = await cases.AddNoteAsync(id, request, cancellationToken);
        return Created($"/api/cases/{id}/notes", note);
    }

    [HttpGet("{id:guid}/notes")]
    [Authorize(Policy = Policies.Staff)]
    public Task<IReadOnlyList<CaseNoteResponse>> GetNotes(Guid id, CancellationToken cancellationToken) =>
        cases.GetNotesAsync(id, cancellationToken);

    /// <summary>Records the reference number supplied by the municipality (and optional feedback).</summary>
    [HttpPost("{id:guid}/municipal-reference")]
    [Authorize(Policy = Policies.Staff)]
    public Task<CaseResponse> RecordMunicipalReference(Guid id, MunicipalReferenceRequest request, CancellationToken cancellationToken) =>
        cases.RecordMunicipalReferenceAsync(id, request, cancellationToken);

    /// <summary>Tracking for a signed-in owner or staff member. Anonymous residents use the POST variant.</summary>
    [HttpGet("track/{referenceNumber}")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Tracking)]
    [ProducesResponseType<PublicCaseResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Track(string referenceNumber, CancellationToken cancellationToken) =>
        TrackResult(await cases.TrackAsync(referenceNumber, null, cancellationToken));

    /// <summary>Tracking with verification: the phone number given when the request was submitted.</summary>
    [HttpPost("track/{referenceNumber}")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Tracking)]
    [ProducesResponseType<PublicCaseResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> TrackWithVerification(string referenceNumber, TrackCaseRequest request, CancellationToken cancellationToken) =>
        TrackResult(await cases.TrackAsync(referenceNumber, request.Phone, cancellationToken));

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Policies.Administrator)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await cases.DeleteAsync(id, cancellationToken);
        return NoContent();
    }

    [HttpGet("{caseId:guid}/attachments/{attachmentId:guid}")]
    [Authorize]
    [Produces("image/jpeg", "image/png", "image/webp")]
    public async Task<IActionResult> GetAttachment(Guid caseId, Guid attachmentId, CancellationToken cancellationToken)
    {
        var file = await cases.GetAttachmentAsync(caseId, attachmentId, cancellationToken);
        return File(file.Content, file.ContentType);
    }

    // The same 404 is returned whether the reference does not exist or verification failed.
    private IActionResult TrackResult(PublicCaseResponse? view) =>
        view is null
            ? Problem(statusCode: StatusCodes.Status404NotFound, title: "No request found.",
                detail: "Check the reference number and the phone number you used when you submitted the request.")
            : Ok(view);
}
