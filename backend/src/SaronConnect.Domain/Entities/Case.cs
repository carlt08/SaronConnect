using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using SaronConnect.Domain.Common;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Domain.Entities;

/// <summary>Details captured when a resident submits a request.</summary>
public sealed record NewCaseDetails(
    CaseCategory Category,
    string Title,
    string Description,
    string Location,
    double? Latitude,
    double? Longitude,
    string Ward,
    string? ResidentId,
    string ResidentFullName,
    string ResidentPhone,
    string? ResidentEmail,
    ContactMethod PreferredContactMethod,
    string ConsentVersion);

/// <summary>
/// A community issue or request for councillor assistance.
/// A case is held by SaronConnect only; it is never an official municipal ticket.
/// </summary>
public partial class Case : Entity
{
    private static readonly CaseStatus[] PreReferenceStatuses =
        [CaseStatus.Received, CaseStatus.AwaitingReview, CaseStatus.Acknowledged, CaseStatus.Referred];

    private readonly List<CaseUpdate> _updates = [];
    private readonly List<CaseNote> _notes = [];
    private readonly List<CaseActivity> _activities = [];
    private readonly List<CaseAttachment> _attachments = [];

    private Case()
    {
    }

    public string ReferenceNumber { get; private set; } = string.Empty;
    public int ReferenceYear { get; private set; }
    public int ReferenceSequence { get; private set; }

    public CaseCategory Category { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public string Location { get; private set; } = string.Empty;
    public double? Latitude { get; private set; }
    public double? Longitude { get; private set; }
    public string Ward { get; private set; } = string.Empty;

    public CasePriority Priority { get; private set; }
    public CaseStatus Status { get; private set; }

    /// <summary>Null when the report was submitted without signing in.</summary>
    public string? ResidentId { get; private set; }
    public string ResidentFullName { get; private set; } = string.Empty;
    public string ResidentPhone { get; private set; } = string.Empty;
    /// <summary>Digits-only phone number used to verify anonymous tracking requests.</summary>
    public string ResidentPhoneDigits { get; private set; } = string.Empty;
    public string? ResidentEmail { get; private set; }
    public ContactMethod PreferredContactMethod { get; private set; }
    public DateTime ConsentGivenDate { get; private set; }
    public string ConsentVersion { get; private set; } = string.Empty;

    public string? AssignedCouncillorId { get; private set; }
    public string? AssignedCouncillorName { get; private set; }

    /// <summary>Recorded only when the municipality has supplied it. Separate from <see cref="ReferenceNumber"/>.</summary>
    public string? MunicipalReferenceNumber { get; private set; }
    public string? MunicipalFeedback { get; private set; }
    public DateOnly? FollowUpDate { get; private set; }

    public DateTime CreatedDate { get; private set; }
    public DateTime UpdatedDate { get; private set; }
    public DateTime? ResolvedDate { get; private set; }

    public IReadOnlyCollection<CaseUpdate> Updates => _updates;
    public IReadOnlyCollection<CaseNote> Notes => _notes;
    public IReadOnlyCollection<CaseActivity> Activities => _activities;
    public IReadOnlyCollection<CaseAttachment> Attachments => _attachments;

    public bool IsClosed => Status is CaseStatus.Resolved or CaseStatus.Closed;
    public bool IsNew => Status is CaseStatus.Received or CaseStatus.AwaitingReview;

    public static Case Submit(NewCaseDetails details, DateTime now)
    {
        var resident = Required(details.ResidentFullName, "Resident name");
        var created = new Case
        {
            Category = details.Category,
            Title = Required(details.Title, "Title"),
            Description = Required(details.Description, "Description"),
            Location = Required(details.Location, "Location"),
            Latitude = details.Latitude,
            Longitude = details.Longitude,
            Ward = Required(details.Ward, "Ward"),
            Priority = CasePriority.Medium,
            Status = CaseStatus.Received,
            ResidentId = details.ResidentId,
            ResidentFullName = resident,
            ResidentPhone = Required(details.ResidentPhone, "Phone number"),
            ResidentPhoneDigits = PhoneNumbers.Normalise(details.ResidentPhone),
            ResidentEmail = string.IsNullOrWhiteSpace(details.ResidentEmail) ? null : details.ResidentEmail.Trim(),
            PreferredContactMethod = details.PreferredContactMethod,
            ConsentGivenDate = now,
            ConsentVersion = details.ConsentVersion,
            CreatedDate = now,
            UpdatedDate = now
        };

        created._updates.Add(new CaseUpdate(created.Id, CaseText.ReceivedMessage, CaseStatus.Received, Actor.System, now));
        created.Record(CaseActivityType.Created, "Request submitted by resident via SaronConnect", new Actor(details.ResidentId, resident), now);
        return created;
    }

    /// <summary>Sets the SaronConnect reference, e.g. SC-2026-1001. Called again if the number was taken concurrently.</summary>
    public void AssignReference(int year, int sequence)
    {
        ReferenceYear = year;
        ReferenceSequence = sequence;
        ReferenceNumber = FormatReference(year, sequence);
    }

    public static string FormatReference(int year, int sequence) => $"SC-{year}-{sequence:D4}";

    public CaseAttachment AddAttachment(string fileName, string contentType, long sizeBytes, string storageKey, DateTime now)
    {
        var attachment = new CaseAttachment(Id, fileName, contentType, sizeBytes, storageKey, now);
        _attachments.Add(attachment);
        return attachment;
    }

    public void ChangeStatus(CaseStatus status, string? message, Actor actor, DateTime now)
    {
        var customMessage = string.IsNullOrWhiteSpace(message) ? null : message.Trim();
        if (status == Status && customMessage is null)
        {
            return;
        }
        if (status == CaseStatus.MunicipalRefRecorded && MunicipalReferenceNumber is null)
        {
            throw new DomainException(
                "Record the municipal reference number first. A municipal reference must never be claimed without one.");
        }

        var changed = status != Status;
        Status = status;
        ResolvedDate = status switch
        {
            CaseStatus.Resolved => changed ? now : ResolvedDate ?? now,
            CaseStatus.Closed => ResolvedDate ?? now,
            _ => null
        };

        _updates.Add(new CaseUpdate(Id, customMessage ?? CaseText.DefaultPublicMessage(status, MunicipalReferenceNumber), status, actor, now));
        Record(CaseActivityType.Status,
            changed ? $"Status changed to {CaseText.StatusLabel(status)}" : "Status message published to the resident",
            actor, now);
    }

    public void RecordMunicipalReference(string reference, string? feedback, Actor actor, DateTime now)
    {
        var value = (reference ?? string.Empty).Trim();
        if (!MunicipalReferencePattern().IsMatch(value))
        {
            throw new DomainException(
                "Enter the reference exactly as shown by the municipality (letters, numbers, spaces, - . _ /).");
        }

        MunicipalReferenceNumber = value;
        if (PreReferenceStatuses.Contains(Status))
        {
            Status = CaseStatus.MunicipalRefRecorded;
        }

        _updates.Add(new CaseUpdate(Id, $"A municipal reference number has been recorded: {value}.", Status, actor, now));
        Record(CaseActivityType.Reference, $"Municipal reference recorded: {value}", actor, now);

        if (!string.IsNullOrWhiteSpace(feedback))
        {
            MunicipalFeedback = feedback.Trim();
            Record(CaseActivityType.Reference, "Municipal feedback recorded", actor, now);
        }
    }

    public CaseUpdate AddPublicUpdate(string message, Actor actor, DateTime now)
    {
        var update = new CaseUpdate(Id, Required(message, "Update message"), null, actor, now);
        _updates.Add(update);
        Record(CaseActivityType.Update, "Update published to the resident", actor, now);
        return update;
    }

    public CaseNote AddInternalNote(string text, Actor actor, DateTime now)
    {
        var note = new CaseNote(Id, Required(text, "Note"), actor, now);
        _notes.Add(note);
        Record(CaseActivityType.Note, "Internal note added", actor, now);
        return note;
    }

    public void UpdateDetails(CaseCategory category, string title, string description, string location,
        double? latitude, double? longitude, Actor actor, DateTime now)
    {
        var newTitle = Required(title, "Title");
        var newDescription = Required(description, "Description");
        var newLocation = Required(location, "Location");
        if (category == Category && newTitle == Title && newDescription == Description && newLocation == Location
            && latitude == Latitude && longitude == Longitude)
        {
            return;
        }

        Category = category;
        Title = newTitle;
        Description = newDescription;
        Location = newLocation;
        Latitude = latitude;
        Longitude = longitude;
        Record(CaseActivityType.Details, "Case details edited", actor, now);
    }

    public void SetPriority(CasePriority priority, Actor actor, DateTime now)
    {
        if (priority == Priority) return;
        Priority = priority;
        Record(CaseActivityType.Priority, $"Priority set to {priority.ToString().ToLowerInvariant()}", actor, now);
    }

    public void SetFollowUpDate(DateOnly? date, Actor actor, DateTime now)
    {
        if (date == FollowUpDate) return;
        FollowUpDate = date;
        Record(CaseActivityType.FollowUp, date is null ? "Follow-up date cleared" : $"Follow-up date set to {date:yyyy-MM-dd}", actor, now);
    }

    public void Assign(string? userId, string? displayName, Actor actor, DateTime now)
    {
        if (userId == AssignedCouncillorId) return;
        AssignedCouncillorId = userId;
        AssignedCouncillorName = userId is null ? null : displayName;
        Record(CaseActivityType.Assignment, userId is null ? "Assignment cleared" : $"Assigned to {displayName}", actor, now);
    }

    /// <summary>Compares a phone number with the one supplied on submission, in constant time.</summary>
    public bool MatchesResidentPhone(string? phone)
    {
        var supplied = PhoneNumbers.Normalise(phone);
        if (supplied.Length < 9 || ResidentPhoneDigits.Length == 0) return false;
        return CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(supplied), Encoding.ASCII.GetBytes(ResidentPhoneDigits));
    }

    private void Record(CaseActivityType type, string text, Actor actor, DateTime now)
    {
        _activities.Add(new CaseActivity(Id, type, text, actor, now));
        UpdatedDate = now;
    }

    private static string Required(string? value, string field)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            throw new DomainException($"{field} is required.");
        }
        return value.Trim();
    }

    [GeneratedRegex(@"^[A-Za-z0-9][A-Za-z0-9 ._/-]{1,39}$")]
    private static partial Regex MunicipalReferencePattern();
}
