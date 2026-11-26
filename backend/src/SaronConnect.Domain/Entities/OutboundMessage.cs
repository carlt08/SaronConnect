using SaronConnect.Domain.Common;

namespace SaronConnect.Domain.Entities;

public enum MessageChannel
{
    Email,
    Whatsapp
}

public enum MessageStatus
{
    Pending,
    Sent,
    Failed
}

/// <summary>
/// A message waiting to be sent (outbox). It is saved in the same transaction as the change that caused it,
/// and a background dispatcher delivers it, so a slow or unavailable mail server never blocks a request.
/// </summary>
public class OutboundMessage : Entity
{
    public const int MaxAttempts = 5;

    private OutboundMessage()
    {
    }

    public OutboundMessage(MessageChannel channel, string recipient, string subject, string body, Guid? caseId, DateTime now)
    {
        Channel = channel;
        Recipient = recipient;
        Subject = subject;
        Body = body;
        CaseId = caseId;
        Status = MessageStatus.Pending;
        CreatedDate = now;
        NextAttemptDate = now;
    }

    public MessageChannel Channel { get; private set; }
    /// <summary>An email address, or a phone number in international digits for WhatsApp.</summary>
    public string Recipient { get; private set; } = string.Empty;
    /// <summary>Email subject. For WhatsApp templates this is the first parameter (the case reference).</summary>
    public string Subject { get; private set; } = string.Empty;
    public string Body { get; private set; } = string.Empty;
    public Guid? CaseId { get; private set; }
    public MessageStatus Status { get; private set; }
    public int Attempts { get; private set; }
    public DateTime CreatedDate { get; private set; }
    public DateTime NextAttemptDate { get; private set; }
    public DateTime? SentDate { get; private set; }
    public string? LastError { get; private set; }

    public void MarkSent(DateTime now)
    {
        Status = MessageStatus.Sent;
        SentDate = now;
        Attempts++;
        LastError = null;
    }

    /// <summary>Schedules a retry with increasing delays, and gives up after <see cref="MaxAttempts"/>.</summary>
    public void RecordFailure(string error, DateTime now)
    {
        Attempts++;
        LastError = error.Length > 500 ? error[..500] : error;
        if (Attempts >= MaxAttempts)
        {
            Status = MessageStatus.Failed;
            return;
        }
        NextAttemptDate = now.AddMinutes(Math.Pow(3, Attempts));
    }
}
