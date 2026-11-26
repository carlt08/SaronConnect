using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.Extensions.Options;
using SaronConnect.Domain.Entities;

namespace SaronConnect.Infrastructure.Notifications;

/// <summary>Bound from "Notifications:WhatsApp". Keep the access token in user secrets or environment variables.</summary>
public sealed class WhatsAppOptions
{
    public const string SectionName = "Notifications:WhatsApp";

    public bool Enabled { get; set; }
    /// <summary>The "Phone number ID" from the WhatsApp Cloud API setup page (not the phone number itself).</summary>
    public string PhoneNumberId { get; set; } = string.Empty;
    public string AccessToken { get; set; } = string.Empty;
    /// <summary>An approved template with two body variables: {{1}} = SaronConnect reference, {{2}} = the update text.</summary>
    public string TemplateName { get; set; } = "saronconnect_case_update";
    public string LanguageCode { get; set; } = "en";
    public string ApiVersion { get; set; } = "v23.0";
}

/// <summary>
/// Sends template messages through Meta's WhatsApp Cloud API. Messages a business starts must use an
/// approved template; free-form text is only allowed within 24 hours of the resident messaging the business.
/// </summary>
public sealed class WhatsAppCloudSender(HttpClient http, IOptions<WhatsAppOptions> options) : IMessageSender
{
    public MessageChannel Channel => MessageChannel.Whatsapp;

    public async Task SendAsync(OutboundMessage message, CancellationToken cancellationToken)
    {
        var settings = options.Value;
        var url = $"https://graph.facebook.com/{settings.ApiVersion}/{Uri.EscapeDataString(settings.PhoneNumberId)}/messages";
        var payload = new
        {
            messaging_product = "whatsapp",
            to = message.Recipient,
            type = "template",
            template = new
            {
                name = settings.TemplateName,
                language = new { code = settings.LanguageCode },
                components = new[]
                {
                    new
                    {
                        type = "body",
                        parameters = new[]
                        {
                            new { type = "text", text = message.Subject },
                            // Template variables may not contain new lines or long runs of spaces.
                            new { type = "text", text = Flatten(message.Body) }
                        }
                    }
                }
            }
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, url) { Content = JsonContent.Create(payload) };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", settings.AccessToken);
        using var response = await http.SendAsync(request, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            var detail = await response.Content.ReadAsStringAsync(cancellationToken);
            throw new HttpRequestException($"WhatsApp API returned {(int)response.StatusCode}: {detail}");
        }
    }

    private static string Flatten(string text)
    {
        var single = string.Join(' ', text.Split(['\r', '\n', '\t'], StringSplitOptions.RemoveEmptyEntries));
        return single.Length > 1000 ? single[..1000] : single;
    }
}
