using Microsoft.Extensions.Options;
using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Cases;
using SaronConnect.Application.Mappings;
using SaronConnect.Application.Services;
using SaronConnect.Application.Validators;
using SaronConnect.Domain.Entities;
using SaronConnect.Domain.Enums;

namespace SaronConnect.UnitTests;

public class CaseServiceTests
{
    private readonly FakeCaseRepository _cases = new();
    private readonly FakeSiteSettingsRepository _settings = new();
    private readonly FakeUnitOfWork _unitOfWork = new();
    private readonly FakeFileStorage _files = new();
    private readonly FakeAuditLogger _audit = new();
    private readonly CaseOptions _caseOptions = new();
    private readonly FakeOutbox _outbox = new();
    private readonly NotificationOptions _notifications = new() { PublicSiteUrl = "https://saron.example" };

    private CaseService ServiceFor(FakeCurrentUser user) => new(
        _cases, _settings, _unitOfWork, _files, _audit, user, new FakeUserService(), _outbox,
        new CaseMessageComposer(Options.Create(_notifications), TestClock.Create()), TestClock.Create(),
        Options.Create(_caseOptions), Options.Create(new FileUploadOptions()));

    private static CreateCaseRequest NewRequest(IReadOnlyList<NewAttachmentDto>? attachments = null) => new()
    {
        Category = CaseCategory.Streetlights,
        Title = "Streetlight out",
        Description = "The streetlight outside number 12 has been off for a week.",
        Location = "12 Church Street, Saron",
        ConsentGiven = true,
        Resident = new ResidentContactDto { FullName = "Thandi Resident", Phone = "071 555 0101", PreferredContact = ContactMethod.Sms },
        Attachments = attachments ?? []
    };

    [Fact]
    public async Task Submissions_receive_sequential_unique_references()
    {
        var service = ServiceFor(FakeCurrentUser.Anonymous());

        var first = await service.SubmitAsync(NewRequest(), default);
        var second = await service.SubmitAsync(NewRequest(), default);

        Assert.Equal("SC-2026-1001", first.Reference);
        Assert.Equal("SC-2026-1002", second.Reference);
        Assert.Equal(CaseStatus.Received, first.Status);
    }

    [Fact]
    public async Task A_reference_clash_is_retried_with_the_next_number()
    {
        _unitOfWork.FailuresBeforeSuccess = 1;

        var created = await ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(NewRequest(), default);

        Assert.Equal("SC-2026-1002", created.Reference);
        Assert.Equal(1, _unitOfWork.SaveCount);
    }

    [Fact]
    public async Task Submission_is_refused_when_councillor_assistance_is_switched_off()
    {
        _settings.Settings.UpdateReporting("https://example.org/report", false, DateTime.UtcNow);

        await Assert.ThrowsAsync<OperationNotAllowedException>(() => ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(NewRequest(), default));
        Assert.Empty(_cases.Items);
    }

    [Fact]
    public async Task Anonymous_submission_can_be_disabled_by_configuration()
    {
        _caseOptions.AllowAnonymousReports = false;

        await Assert.ThrowsAsync<AuthenticationRequiredException>(() => ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(NewRequest(), default));
        var created = await ServiceFor(FakeCurrentUser.Resident()).SubmitAsync(NewRequest(), default);
        Assert.Equal("resident-1", _cases.Items.Single(c => c.ReferenceNumber == created.Reference).ResidentId);
    }

    [Fact]
    public async Task Photos_are_checked_by_content_not_by_name()
    {
        var fakeJpeg = new NewAttachmentDto { FileName = "photo.jpg", Content = Convert.ToBase64String("not an image"u8.ToArray()) };

        await Assert.ThrowsAsync<Domain.Common.DomainException>(() =>
            ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(NewRequest([fakeJpeg]), default));
        Assert.Empty(_files.Files);
    }

    [Fact]
    public async Task Valid_photos_are_stored_with_a_random_key()
    {
        byte[] jpeg = [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10];
        var photo = new NewAttachmentDto { FileName = "../../evil name.jpg", Content = "data:image/jpeg;base64," + Convert.ToBase64String(jpeg) };

        var created = await ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(NewRequest([photo]), default);

        var attachment = _cases.Items.Single(c => c.ReferenceNumber == created.Reference).Attachments.Single();
        Assert.Equal("evil name.jpg", attachment.FileName);
        Assert.Equal("image/jpeg", attachment.ContentType);
        Assert.Single(_files.Files);
    }

    [Fact]
    public async Task Tracking_requires_ownership_or_the_phone_number()
    {
        var created = await ServiceFor(FakeCurrentUser.Resident("owner")).SubmitAsync(NewRequest(), default);

        Assert.Null(await ServiceFor(FakeCurrentUser.Anonymous()).TrackAsync(created.Reference, null, default));
        Assert.Null(await ServiceFor(FakeCurrentUser.Anonymous()).TrackAsync(created.Reference, "082 000 0000", default));
        Assert.Null(await ServiceFor(FakeCurrentUser.Resident("someone-else")).TrackAsync(created.Reference, null, default));

        Assert.NotNull(await ServiceFor(FakeCurrentUser.Anonymous()).TrackAsync(created.Reference.ToLowerInvariant(), "0715550101", default));
        Assert.NotNull(await ServiceFor(FakeCurrentUser.Resident("owner")).TrackAsync(created.Reference, null, default));
    }

    [Fact]
    public async Task Internal_notes_never_appear_in_the_public_view()
    {
        var created = await ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(NewRequest(), default);
        var id = _cases.Items.Single().Id;
        var councillor = ServiceFor(FakeCurrentUser.Councillor());

        await councillor.AddNoteAsync(id, new CaseNoteRequest { Note = "PRIVATE: resident is a relative of staff" }, default);
        await councillor.AddUpdateAsync(id, new CaseUpdateRequest { Message = "The municipality has been contacted." }, default);
        var view = await ServiceFor(FakeCurrentUser.Anonymous()).TrackAsync(created.Reference, "071 555 0101", default);

        Assert.NotNull(view);
        Assert.Contains(view.Updates, u => u.Message == "The municipality has been contacted.");
        Assert.DoesNotContain(view.Updates, u => u.Message.Contains("PRIVATE"));
        Assert.Contains("CaseNoteAdded", _audit.Actions);
    }

    [Fact]
    public async Task Councillors_only_manage_cases_in_their_own_ward()
    {
        await ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(NewRequest(), default);
        var id = _cases.Items.Single().Id;
        var otherWard = ServiceFor(FakeCurrentUser.Councillor(ward: "Gouda"));

        await Assert.ThrowsAsync<NotFoundException>(() => otherWard.GetAsync(id, default));
        Assert.Empty((await otherWard.ListAsync(new CaseListQuery(), default)).Items);
        Assert.Single((await ServiceFor(FakeCurrentUser.Councillor()).ListAsync(new CaseListQuery(), default)).Items);
    }

    [Fact]
    public async Task Residents_and_anonymous_users_cannot_use_staff_operations()
    {
        await ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(NewRequest(), default);
        var id = _cases.Items.Single().Id;

        await Assert.ThrowsAsync<ForbiddenException>(() => ServiceFor(FakeCurrentUser.Resident()).ListAsync(new CaseListQuery(), default));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            ServiceFor(FakeCurrentUser.Resident()).ChangeStatusAsync(id, new ChangeCaseStatusRequest { Status = CaseStatus.Closed }, default));
        await Assert.ThrowsAsync<AuthenticationRequiredException>(() =>
            ServiceFor(FakeCurrentUser.Anonymous()).AddNoteAsync(id, new CaseNoteRequest { Note = "x" }, default));
    }

    [Fact]
    public async Task Only_administrators_can_delete_cases()
    {
        await ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(NewRequest(), default);
        var id = _cases.Items.Single().Id;

        await Assert.ThrowsAsync<ForbiddenException>(() => ServiceFor(FakeCurrentUser.Councillor()).DeleteAsync(id, default));
        await ServiceFor(FakeCurrentUser.Administrator()).DeleteAsync(id, default);
        Assert.Empty(_cases.Items);
    }

    [Fact]
    public async Task Recording_a_municipal_reference_updates_the_status()
    {
        await ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(NewRequest(), default);
        var id = _cases.Items.Single().Id;

        var result = await ServiceFor(FakeCurrentUser.Councillor())
            .RecordMunicipalReferenceAsync(id, new MunicipalReferenceRequest { MunicipalReference = "DM 2026/77" }, default);

        Assert.Equal(CaseStatus.MunicipalRefRecorded, result.Status);
        Assert.Equal("DM 2026/77", result.MunicipalReference);
        Assert.NotEqual(result.Reference, result.MunicipalReference);
    }

    [Fact]
    public async Task Assigning_requires_an_active_staff_member()
    {
        await ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(NewRequest(), default);
        var c = _cases.Items.Single();
        var service = ServiceFor(FakeCurrentUser.Administrator());
        UpdateCaseRequest Request(string? assignee) => new()
        {
            Category = c.Category, Title = c.Title, Description = c.Description, Location = c.Location,
            Priority = CasePriority.High, AssignedToUserId = assignee
        };

        await Assert.ThrowsAsync<Domain.Common.DomainException>(() => service.UpdateAsync(c.Id, Request("unknown-user"), default));
        var updated = await service.UpdateAsync(c.Id, Request("councillor-1"), default);

        Assert.Equal("Cllr Test", updated.AssignedTo);
        Assert.Equal(CasePriority.High, updated.Priority);
    }

    [Fact]
    public void Create_validator_requires_consent_and_a_valid_phone_number()
    {
        var validator = new CreateCaseRequestValidator(Options.Create(new FileUploadOptions()));
        var request = NewRequest() with
        {
            ConsentGiven = false,
            Resident = new ResidentContactDto { FullName = "T", Phone = "123", PreferredContact = ContactMethod.Email }
        };

        var result = validator.Validate(request);

        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateCaseRequest.ConsentGiven));
        Assert.Contains(result.Errors, e => e.PropertyName == "Resident.Phone");
        Assert.Contains(result.Errors, e => e.PropertyName == "Resident.Email");
        Assert.True(validator.Validate(NewRequest()).IsValid);
    }

    private static CreateCaseRequest WithResident(string name, string phone, ContactMethod method, string? email = null) =>
        NewRequest() with { Resident = new ResidentContactDto { FullName = name, Phone = phone, Email = email, PreferredContact = method } };

    [Fact]
    public async Task Residents_are_only_messaged_on_their_preferred_channel()
    {
        _notifications.Email.Enabled = true;
        _notifications.WhatsApp.Enabled = true;
        var service = ServiceFor(FakeCurrentUser.Anonymous());

        await service.SubmitAsync(WithResident("Email Person", "071 555 0101", ContactMethod.Email, "person@example.org"), default);
        await service.SubmitAsync(WithResident("WhatsApp Person", "071 555 0102", ContactMethod.Whatsapp), default);
        await service.SubmitAsync(NewRequest(), default); // prefers SMS: the office follows up directly

        Assert.Equal(2, _outbox.Messages.Count);
        var email = _outbox.Messages.Single(m => m.Channel == MessageChannel.Email);
        Assert.Equal("person@example.org", email.Recipient);
        Assert.Contains("SC-2026-1001", email.Subject);
        Assert.Contains("https://saron.example/track/SC-2026-1001", email.Body);
        var whatsApp = _outbox.Messages.Single(m => m.Channel == MessageChannel.Whatsapp);
        Assert.Equal("27715550102", whatsApp.Recipient);
        Assert.Equal("SC-2026-1002", whatsApp.Subject);
    }

    [Fact]
    public async Task Nothing_is_queued_when_channels_are_switched_off()
    {
        await ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(WithResident("E", "071 555 0101", ContactMethod.Email, "person@example.org"), default);

        Assert.Empty(_outbox.Messages);
    }

    [Fact]
    public async Task Councillor_gets_a_new_case_alert_without_resident_contact_details()
    {
        _notifications.Email.Enabled = true;
        _settings.Settings.UpdateCouncillorProfile("Cllr", "Ward Councillor", "Ward 1", "office@example.org", "021", "", "", DateTime.UtcNow);
        _settings.Settings.UpdateNotificationPreferences(true, false, false, DateTime.UtcNow);

        await ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(NewRequest(), default);

        var alert = Assert.Single(_outbox.Messages);
        Assert.Equal("office@example.org", alert.Recipient);
        Assert.DoesNotContain("071 555 0101", alert.Body);
        Assert.DoesNotContain("Thandi", alert.Body);
    }

    [Fact]
    public async Task Messages_from_a_failed_reference_attempt_are_not_sent()
    {
        _notifications.Email.Enabled = true;
        _unitOfWork.FailuresBeforeSuccess = 1;

        await ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(WithResident("E", "071 555 0101", ContactMethod.Email, "person@example.org"), default);

        var message = Assert.Single(_outbox.Messages);
        Assert.Contains("SC-2026-1002", message.Subject);
    }

    [Fact]
    public async Task Status_changes_and_updates_notify_the_resident_but_notes_do_not()
    {
        _notifications.WhatsApp.Enabled = true;
        await ServiceFor(FakeCurrentUser.Anonymous()).SubmitAsync(WithResident("W", "071 555 0102", ContactMethod.Whatsapp), default);
        var id = _cases.Items.Single().Id;
        var councillor = ServiceFor(FakeCurrentUser.Councillor());
        _outbox.Messages.Clear();

        await councillor.AddNoteAsync(id, new CaseNoteRequest { Note = "Private" }, default);
        Assert.Empty(_outbox.Messages);

        await councillor.ChangeStatusAsync(id, new ChangeCaseStatusRequest { Status = CaseStatus.Acknowledged }, default);
        await councillor.AddUpdateAsync(id, new CaseUpdateRequest { Message = "A team is coming on Friday." }, default);
        await councillor.RecordMunicipalReferenceAsync(id, new MunicipalReferenceRequest { MunicipalReference = "DM-1" }, default);

        Assert.Equal(3, _outbox.Messages.Count);
        Assert.Contains(_outbox.Messages, m => m.Body == "A team is coming on Friday.");
    }

    [Fact]
    public void Failed_messages_are_retried_then_given_up()
    {
        var now = DateTime.UtcNow;
        var message = new OutboundMessage(MessageChannel.Email, "a@example.org", "s", "b", null, now);

        message.RecordFailure("smtp down", now);
        Assert.Equal(MessageStatus.Pending, message.Status);
        Assert.True(message.NextAttemptDate > now);

        for (var i = 1; i < OutboundMessage.MaxAttempts; i++) message.RecordFailure("smtp down", now);
        Assert.Equal(MessageStatus.Failed, message.Status);
    }

    [Fact]
    public void Public_view_contains_no_private_fields()
    {
        var properties = typeof(PublicCaseResponse).GetProperties().Select(p => p.Name).ToList();

        Assert.DoesNotContain("Resident", properties);
        Assert.DoesNotContain("Notes", properties);
        Assert.DoesNotContain("Activity", properties);
        Assert.DoesNotContain("AssignedTo", properties);
        Assert.NotNull(CaseDomainTests.NewCase().ToPublicView());
    }
}
