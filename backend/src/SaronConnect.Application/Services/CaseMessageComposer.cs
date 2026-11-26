using System.Net.Mail;
using Microsoft.Extensions.Options;
using SaronConnect.Application.Common;
using SaronConnect.Domain.Common;
using SaronConnect.Domain.Entities;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Application.Services;

/// <summary>
/// Decides who is told about a case and writes the message text. It only composes messages; the caller
/// adds them to the outbox so they are saved in the same transaction as the change.
/// Residents are only contacted through the method they chose (email or WhatsApp). Phone and SMS
/// requests are followed up by the ward office directly.
/// </summary>
public sealed class CaseMessageComposer(IOptions<NotificationOptions> options, AppClock clock)
{
    private const string Signature = "Ward councillor's office\nSaronConnect";

    private NotificationOptions Options => options.Value;
    private string SiteUrl => Options.PublicSiteUrl.TrimEnd('/');

    public IReadOnlyList<OutboundMessage> ForSubmission(Case c, SiteSettings settings)
    {
        var messages = new List<OutboundMessage>();
        var resident = ForResident(c,
            $"Your SaronConnect request {c.ReferenceNumber} has been received",
            $"Thank you. Your request \"{c.Title}\" has been received by SaronConnect.\n\n" +
            "This is not an official municipal service ticket. The ward councillor's office will review it and keep you updated.",
            $"Your request \"{c.Title}\" has been received by SaronConnect. This is not an official municipal service ticket.");
        if (resident is not null) messages.Add(resident);

        if (Options.Email.Enabled && settings.NotifyNewCase && IsDeliverableEmail(settings.CouncillorEmail))
        {
            // Staff alerts contain no resident contact details; those stay in the dashboard.
            messages.Add(new OutboundMessage(MessageChannel.Email, settings.CouncillorEmail,
                $"New SaronConnect request {c.ReferenceNumber}: {c.Title}",
                $"A new request has been submitted.\n\n" +
                $"Reference: {c.ReferenceNumber}\nCategory: {CaseText.CategoryLabel(c.Category)}\nIssue: {c.Title}\nLocation: {c.Location}\n\n" +
                $"Open the case: {SiteUrl}/admin/cases/{c.Id}\n\n" +
                "You receive this because new-request notifications are switched on in SaronConnect settings.",
                c.Id, clock.UtcNow));
        }
        return messages;
    }

    /// <summary>A resident-facing update was published on the case.</summary>
    public IReadOnlyList<OutboundMessage> ForUpdate(Case c, string update)
    {
        var message = ForResident(c,
            $"Update on your SaronConnect request {c.ReferenceNumber}",
            $"There is an update on your request \"{c.Title}\":\n\n{update}\n\n" +
            $"Current status: {CaseText.StatusLabel(c.Status)}",
            update);
        return message is null ? [] : [message];
    }

    private OutboundMessage? ForResident(Case c, string subject, string emailText, string whatsAppText)
    {
        var name = c.ResidentFullName;
        return c.PreferredContactMethod switch
        {
            ContactMethod.Email when Options.Email.Enabled && IsDeliverableEmail(c.ResidentEmail) =>
                new OutboundMessage(MessageChannel.Email, c.ResidentEmail!, subject,
                    $"Hello {name},\n\n{emailText}\n\n" +
                    $"Track your request at {SiteUrl}/track/{c.ReferenceNumber} using your reference number and the phone number you gave us.\n\n" +
                    $"{Signature}\n\nYou receive this because you asked to be contacted by email about this request.",
                    c.Id, clock.UtcNow),
            ContactMethod.Whatsapp when Options.WhatsApp.Enabled && c.ResidentPhoneDigits.Length >= 9 =>
                new OutboundMessage(MessageChannel.Whatsapp, c.ResidentPhoneDigits, c.ReferenceNumber, whatsAppText, c.Id, clock.UtcNow),
            _ => null
        };
    }

    private static bool IsDeliverableEmail(string? email) =>
        !string.IsNullOrWhiteSpace(email)
        && MailAddress.TryCreate(email, out var address)
        && !address.Host.EndsWith(".invalid", StringComparison.OrdinalIgnoreCase);
}
