using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using MimeKit;
using SaronConnect.Domain.Entities;

namespace SaronConnect.Infrastructure.Notifications;

/// <summary>Delivers one outbox message on one channel. Throw to have the dispatcher retry later.</summary>
public interface IMessageSender
{
    MessageChannel Channel { get; }

    Task SendAsync(OutboundMessage message, CancellationToken cancellationToken);
}

/// <summary>Bound from "Notifications:Email". Keep the password in user secrets or environment variables.</summary>
public sealed class EmailDeliveryOptions
{
    public const string SectionName = "Notifications:Email";

    public bool Enabled { get; set; }
    /// <summary>"Smtp" sends through a mail server; "Pickup" writes .eml files to a folder (development, no server needed).</summary>
    public string Mode { get; set; } = "Pickup";
    public string PickupDirectory { get; set; } = "App_Data/mail";
    public string Host { get; set; } = string.Empty;
    public int Port { get; set; } = 587;
    /// <summary>"StartTls" (port 587), "SslOnConnect" (port 465) or "None" (local test servers only).</summary>
    public string Security { get; set; } = "StartTls";
    public string? Username { get; set; }
    public string? Password { get; set; }
    public string FromAddress { get; set; } = "no-reply@saronconnect.local";
    public string FromName { get; set; } = "SaronConnect";
}

public sealed class EmailMessageSender(IOptions<EmailDeliveryOptions> options, IHostEnvironment environment) : IMessageSender
{
    public MessageChannel Channel => MessageChannel.Email;

    public async Task SendAsync(OutboundMessage message, CancellationToken cancellationToken)
    {
        var settings = options.Value;
        var mime = new MimeMessage();
        mime.From.Add(new MailboxAddress(settings.FromName, settings.FromAddress));
        mime.To.Add(MailboxAddress.Parse(message.Recipient));
        mime.Subject = message.Subject;
        mime.Body = new TextPart("plain") { Text = message.Body };

        if (string.Equals(settings.Mode, "Pickup", StringComparison.OrdinalIgnoreCase))
        {
            var folder = Path.GetFullPath(Path.Combine(environment.ContentRootPath, settings.PickupDirectory));
            Directory.CreateDirectory(folder);
            await mime.WriteToAsync(Path.Combine(folder, $"{message.Id:N}.eml"), cancellationToken);
            return;
        }

        using var client = new SmtpClient();
        var security = settings.Security.ToLowerInvariant() switch
        {
            "sslonconnect" => SecureSocketOptions.SslOnConnect,
            "none" => SecureSocketOptions.None,
            _ => SecureSocketOptions.StartTls
        };
        await client.ConnectAsync(settings.Host, settings.Port, security, cancellationToken);
        if (!string.IsNullOrEmpty(settings.Username))
        {
            await client.AuthenticateAsync(settings.Username, settings.Password ?? string.Empty, cancellationToken);
        }
        await client.SendAsync(mime, cancellationToken);
        await client.DisconnectAsync(true, cancellationToken);
    }
}
