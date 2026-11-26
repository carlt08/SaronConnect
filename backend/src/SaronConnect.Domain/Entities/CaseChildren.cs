using SaronConnect.Domain.Common;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Domain.Entities;

/// <summary>A resident-facing update shown on the tracking page.</summary>
public class CaseUpdate : Entity
{
    private CaseUpdate()
    {
    }

    internal CaseUpdate(Guid caseId, string message, CaseStatus? status, Actor actor, DateTime now)
    {
        CaseId = caseId;
        Message = message;
        Status = status;
        IsPublic = true;
        CreatedByUserId = actor.UserId;
        CreatedByName = actor.Name;
        CreatedDate = now;
    }

    public Guid CaseId { get; private set; }
    public string Message { get; private set; } = string.Empty;
    /// <summary>The status the case moved to with this update, if any.</summary>
    public CaseStatus? Status { get; private set; }
    public bool IsPublic { get; private set; }
    public string? CreatedByUserId { get; private set; }
    public string CreatedByName { get; private set; } = string.Empty;
    public DateTime CreatedDate { get; private set; }
}

/// <summary>An internal note. Never returned by resident-facing endpoints.</summary>
public class CaseNote : Entity
{
    private CaseNote()
    {
    }

    internal CaseNote(Guid caseId, string note, Actor actor, DateTime now)
    {
        CaseId = caseId;
        Note = note;
        CreatedByUserId = actor.UserId;
        CreatedByName = actor.Name;
        CreatedDate = now;
    }

    public Guid CaseId { get; private set; }
    public string Note { get; private set; } = string.Empty;
    public string? CreatedByUserId { get; private set; }
    public string CreatedByName { get; private set; } = string.Empty;
    public DateTime CreatedDate { get; private set; }
}

/// <summary>Internal timeline entry describing what happened to a case.</summary>
public class CaseActivity : Entity
{
    private CaseActivity()
    {
    }

    internal CaseActivity(Guid caseId, CaseActivityType type, string text, Actor actor, DateTime now)
    {
        CaseId = caseId;
        Type = type;
        Text = text;
        ActorUserId = actor.UserId;
        ActorName = actor.Name;
        CreatedDate = now;
    }

    public Guid CaseId { get; private set; }
    public CaseActivityType Type { get; private set; }
    public string Text { get; private set; } = string.Empty;
    public string? ActorUserId { get; private set; }
    public string ActorName { get; private set; } = string.Empty;
    public DateTime CreatedDate { get; private set; }
}

/// <summary>Metadata for an uploaded file. The file itself lives in file storage, not in the database.</summary>
public class CaseAttachment : Entity
{
    private CaseAttachment()
    {
    }

    internal CaseAttachment(Guid caseId, string fileName, string contentType, long sizeBytes, string storageKey, DateTime now)
    {
        CaseId = caseId;
        FileName = fileName;
        ContentType = contentType;
        SizeBytes = sizeBytes;
        StorageKey = storageKey;
        UploadedDate = now;
    }

    public Guid CaseId { get; private set; }
    public string FileName { get; private set; } = string.Empty;
    public string ContentType { get; private set; } = string.Empty;
    public long SizeBytes { get; private set; }
    public string StorageKey { get; private set; } = string.Empty;
    public DateTime UploadedDate { get; private set; }
}
