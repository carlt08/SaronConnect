using Microsoft.Extensions.Options;
using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Cases;
using SaronConnect.Application.Interfaces.Repositories;
using SaronConnect.Application.Interfaces.Services;
using SaronConnect.Application.Mappings;
using SaronConnect.Domain.Common;
using SaronConnect.Domain.Entities;

namespace SaronConnect.Application.Services;

public sealed class CaseService(
    ICaseRepository cases,
    ISiteSettingsRepository siteSettings,
    IUnitOfWork unitOfWork,
    IFileStorage fileStorage,
    IAuditLogger audit,
    ICurrentUser currentUser,
    IUserService users,
    IOutboxRepository outbox,
    CaseMessageComposer messages,
    AppClock clock,
    IOptions<CaseOptions> caseOptions,
    IOptions<FileUploadOptions> uploadOptions) : ICaseService
{
    // Matches the numbering used by the demo data, so references look the same in both modes.
    private const int FirstSequence = 1001;
    private const int MaxReferenceAttempts = 5;

    private sealed record DecodedImage(string FileName, byte[] Content, ImageInspector.ImageType Type);

    public async Task<CaseSubmissionResponse> SubmitAsync(CreateCaseRequest request, CancellationToken cancellationToken)
    {
        var options = caseOptions.Value;
        if (!currentUser.IsAuthenticated && !options.AllowAnonymousReports)
        {
            throw new AuthenticationRequiredException("Please sign in to submit a report.");
        }

        var settings = await siteSettings.GetAsync(cancellationToken);
        if (!settings.CouncillorAssistanceEnabled)
        {
            throw new OperationNotAllowedException(
                "Councillor assistance is currently unavailable. Please use the official municipal reporting option.");
        }

        var images = DecodeImages(request.Attachments);
        var now = clock.UtcNow;

        // Only a signed-in resident becomes the owner. Staff submitting on someone's behalf create an unowned case.
        var ownerId = currentUser.IsAuthenticated && currentUser.IsInRole(Roles.Resident) ? currentUser.UserId : null;
        var resident = request.Resident;
        var newCase = Case.Submit(new NewCaseDetails(
            request.Category!.Value,
            request.Title,
            request.Description,
            request.Location,
            request.Latitude,
            request.Longitude,
            options.Ward,
            ownerId,
            resident.FullName,
            resident.Phone,
            resident.Email,
            resident.PreferredContact!.Value,
            options.ConsentVersion), now);

        var storedKeys = new List<string>();
        try
        {
            foreach (var image in images)
            {
                var key = await fileStorage.SaveAsync(image.Content, image.Type.Extension, cancellationToken);
                storedKeys.Add(key);
                newCase.AddAttachment(image.FileName, image.Type.ContentType, image.Content.LongLength, key, now);
            }

            cases.Add(newCase);
            await SaveWithUniqueReferenceAsync(newCase, settings, cancellationToken);
        }
        catch
        {
            foreach (var key in storedKeys)
            {
                await fileStorage.DeleteAsync(key, CancellationToken.None);
            }
            throw;
        }

        return newCase.ToSubmissionResponse();
    }

    public async Task<PagedResult<CaseSummaryResponse>> ListAsync(CaseListQuery query, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        if (!currentUser.TryGetCaseWardScope(out var ward))
        {
            return new PagedResult<CaseSummaryResponse>([], 0, query.SafePage, query.SafePageSize);
        }

        var (items, total) = await cases.ListAsync(new CaseFilter
        {
            Ward = ward,
            Search = query.Q,
            Status = query.Status,
            Category = query.Category,
            Priority = query.Priority,
            SubmittedFromUtc = query.From is { } from ? clock.StartOfDayUtc(from) : null,
            SubmittedToUtc = query.To is { } to ? clock.StartOfDayUtc(to.AddDays(1)) : null,
            Sort = query.Sort,
            Skip = query.Skip,
            Take = query.SafePageSize
        }, cancellationToken);

        return new PagedResult<CaseSummaryResponse>(items.Select(c => c.ToSummary()).ToList(), total, query.SafePage, query.SafePageSize);
    }

    public async Task<CaseResponse> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var found = await LoadManageableAsync(id, cancellationToken);
        // Viewing resident contact details is recorded for POPIA accountability.
        audit.Record("CaseViewed", nameof(Case), found.Id.ToString(), $"Viewed {found.ReferenceNumber}");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return found.ToResponse();
    }

    public async Task<CaseResponse> UpdateAsync(Guid id, UpdateCaseRequest request, CancellationToken cancellationToken)
    {
        var found = await LoadManageableAsync(id, cancellationToken);
        var actor = CurrentActor();
        var now = clock.UtcNow;

        found.UpdateDetails(request.Category!.Value, request.Title, request.Description, request.Location,
            request.Latitude, request.Longitude, actor, now);
        found.SetPriority(request.Priority!.Value, actor, now);
        found.SetFollowUpDate(request.FollowUpDate, actor, now);

        var assigneeId = string.IsNullOrWhiteSpace(request.AssignedToUserId) ? null : request.AssignedToUserId;
        if (assigneeId != found.AssignedCouncillorId)
        {
            var assignee = assigneeId is null ? null
                : await users.FindStaffAsync(assigneeId, cancellationToken)
                  ?? throw new DomainException("The selected assignee is not an active staff member.");
            found.Assign(assignee?.Id, assignee?.FullName, actor, now);
        }

        audit.Record("CaseUpdated", nameof(Case), found.Id.ToString(), $"Updated handling details of {found.ReferenceNumber}");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return found.ToResponse();
    }

    public async Task<CaseResponse> ChangeStatusAsync(Guid id, ChangeCaseStatusRequest request, CancellationToken cancellationToken)
    {
        var found = await LoadManageableAsync(id, cancellationToken);
        var previous = found.Status;
        var updatesBefore = found.Updates.Count;
        found.ChangeStatus(request.Status!.Value, request.Message, CurrentActor(), clock.UtcNow);
        QueueResidentMessages(found, updatesBefore);

        audit.Record("CaseStatusChanged", nameof(Case), found.Id.ToString(),
            $"{found.ReferenceNumber}: {CaseText.StatusLabel(previous)} -> {CaseText.StatusLabel(found.Status)}");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return found.ToResponse();
    }

    public async Task<CaseUpdateResponse> AddUpdateAsync(Guid id, CaseUpdateRequest request, CancellationToken cancellationToken)
    {
        var found = await LoadManageableAsync(id, cancellationToken);
        var update = found.AddPublicUpdate(request.Message, CurrentActor(), clock.UtcNow);
        foreach (var message in messages.ForUpdate(found, update.Message)) outbox.Add(message);

        audit.Record("CaseUpdatePublished", nameof(Case), found.Id.ToString(), $"Published an update on {found.ReferenceNumber}");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return update.ToResponse();
    }

    public async Task<IReadOnlyList<CaseUpdateResponse>> GetUpdatesAsync(Guid id, CancellationToken cancellationToken)
    {
        currentUser.RequireAuthenticated();
        var found = await cases.GetByIdAsync(id, cancellationToken) ?? throw new NotFoundException();
        if (!CanManage(found) && !IsOwner(found))
        {
            throw new NotFoundException();
        }
        return found.Updates.Where(u => u.IsPublic).OrderBy(u => u.CreatedDate).Select(u => u.ToResponse()).ToList();
    }

    public async Task<CaseNoteResponse> AddNoteAsync(Guid id, CaseNoteRequest request, CancellationToken cancellationToken)
    {
        var found = await LoadManageableAsync(id, cancellationToken);
        var note = found.AddInternalNote(request.Note, CurrentActor(), clock.UtcNow);

        audit.Record("CaseNoteAdded", nameof(Case), found.Id.ToString(), $"Added an internal note to {found.ReferenceNumber}");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return note.ToResponse();
    }

    public async Task<IReadOnlyList<CaseNoteResponse>> GetNotesAsync(Guid id, CancellationToken cancellationToken)
    {
        var found = await LoadManageableAsync(id, cancellationToken);
        return found.Notes.OrderBy(n => n.CreatedDate).Select(n => n.ToResponse()).ToList();
    }

    public async Task<CaseResponse> RecordMunicipalReferenceAsync(Guid id, MunicipalReferenceRequest request, CancellationToken cancellationToken)
    {
        var found = await LoadManageableAsync(id, cancellationToken);
        var updatesBefore = found.Updates.Count;
        found.RecordMunicipalReference(request.MunicipalReference, request.Feedback, CurrentActor(), clock.UtcNow);
        QueueResidentMessages(found, updatesBefore);

        audit.Record("MunicipalReferenceRecorded", nameof(Case), found.Id.ToString(),
            $"{found.ReferenceNumber}: municipal reference {found.MunicipalReferenceNumber}");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return found.ToResponse();
    }

    public async Task<PublicCaseResponse?> TrackAsync(string referenceNumber, string? phone, CancellationToken cancellationToken)
    {
        var reference = (referenceNumber ?? string.Empty).Trim().ToUpperInvariant();
        if (reference.Length is 0 or > 20)
        {
            return null;
        }

        var found = await cases.GetByReferenceAsync(reference, cancellationToken);
        if (found is null)
        {
            return null;
        }

        // A reference number alone is never enough: the caller must own the case, manage it, or know the phone number.
        var allowed = CanManage(found) || IsOwner(found) || (!string.IsNullOrWhiteSpace(phone) && found.MatchesResidentPhone(phone));
        return allowed ? found.ToPublicView() : null;
    }

    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        currentUser.RequireAdministrator();
        var found = await cases.GetByIdAsync(id, cancellationToken) ?? throw new NotFoundException();
        var storageKeys = found.Attachments.Select(a => a.StorageKey).ToList();

        cases.Remove(found);
        audit.Record("CaseDeleted", nameof(Case), found.Id.ToString(), $"Deleted {found.ReferenceNumber}");
        await unitOfWork.SaveChangesAsync(cancellationToken);

        foreach (var key in storageKeys)
        {
            await fileStorage.DeleteAsync(key, cancellationToken);
        }
    }

    public async Task<AttachmentContent> GetAttachmentAsync(Guid caseId, Guid attachmentId, CancellationToken cancellationToken)
    {
        currentUser.RequireAuthenticated();
        var found = await cases.GetByIdAsync(caseId, cancellationToken) ?? throw new NotFoundException();
        if (!CanManage(found) && !IsOwner(found))
        {
            throw new NotFoundException();
        }

        var attachment = found.Attachments.FirstOrDefault(a => a.Id == attachmentId) ?? throw new NotFoundException();
        var stream = await fileStorage.OpenReadAsync(attachment.StorageKey, cancellationToken) ?? throw new NotFoundException();
        return new AttachmentContent(stream, attachment.ContentType, attachment.FileName);
    }

    public async Task<PublicStatisticsResponse> GetPublicStatisticsAsync(CancellationToken cancellationToken)
    {
        var (received, resolved) = await cases.GetPublicCountsAsync(cancellationToken);
        return new PublicStatisticsResponse(received, resolved);
    }

    public Task<IReadOnlyList<StaffMemberResponse>> GetAssigneesAsync(CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        return users.GetStaffAsync(cancellationToken);
    }

    private async Task SaveWithUniqueReferenceAsync(Case newCase, SiteSettings settings, CancellationToken cancellationToken)
    {
        var year = clock.Today.Year;
        for (var attempt = 1; ; attempt++)
        {
            var highest = await cases.GetHighestSequenceAsync(year, cancellationToken);
            newCase.AssignReference(year, Math.Max(highest + 1, FirstSequence));
            // Messages quote the reference, so they are composed again for each attempt.
            var queued = messages.ForSubmission(newCase, settings);
            foreach (var message in queued) outbox.Add(message);
            try
            {
                await unitOfWork.SaveChangesAsync(cancellationToken);
                return;
            }
            catch (UniqueConstraintException) when (attempt < MaxReferenceAttempts)
            {
                // Another request took the same number at the same moment. Try the next one.
                foreach (var message in queued) outbox.Remove(message);
            }
        }
    }

    /// <summary>Tells the resident about the resident-facing update the last change created, if any.</summary>
    private void QueueResidentMessages(Case c, int updatesBefore)
    {
        if (c.Updates.Count == updatesBefore) return;
        foreach (var message in messages.ForUpdate(c, c.Updates.Last().Message)) outbox.Add(message);
    }

    private List<DecodedImage> DecodeImages(IReadOnlyList<NewAttachmentDto> attachments)
    {
        var maxBytes = uploadOptions.Value.MaxFileBytes;
        var images = new List<DecodedImage>();
        foreach (var attachment in attachments)
        {
            var name = ImageInspector.SafeDisplayName(attachment.FileName);
            var content = ImageInspector.DecodeBase64(attachment.Content)
                          ?? throw new DomainException($"\"{name}\" could not be read.");
            if (content.LongLength > maxBytes)
            {
                throw new DomainException($"\"{name}\" is larger than {maxBytes / (1024 * 1024)} MB.");
            }
            var type = ImageInspector.Detect(content)
                       ?? throw new DomainException($"\"{name}\" is not a JPEG, PNG or WebP photo.");
            images.Add(new DecodedImage(name, content, type));
        }
        return images;
    }

    private async Task<Case> LoadManageableAsync(Guid id, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        var found = await cases.GetByIdAsync(id, cancellationToken);
        // Cases from another ward are reported as missing so their existence is not revealed.
        return found is not null && CanManage(found) ? found : throw new NotFoundException();
    }

    private bool CanManage(Case c) =>
        currentUser.TryGetCaseWardScope(out var ward)
        && (ward is null || string.Equals(c.Ward, ward, StringComparison.OrdinalIgnoreCase));

    private bool IsOwner(Case c) =>
        currentUser.IsAuthenticated && c.ResidentId is not null && c.ResidentId == currentUser.UserId;

    private Actor CurrentActor() => new(currentUser.UserId, currentUser.DisplayName);
}
