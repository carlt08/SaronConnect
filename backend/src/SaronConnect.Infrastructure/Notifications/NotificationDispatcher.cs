using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using SaronConnect.Application.Common;
using SaronConnect.Domain.Entities;
using SaronConnect.Infrastructure.Persistence.Context;

namespace SaronConnect.Infrastructure.Notifications;

/// <summary>
/// Delivers pending outbox messages in the background and retries failures with increasing delays.
/// Run a single API instance (or add row locking) so messages are not sent twice.
/// </summary>
public sealed class NotificationDispatcher(
    IServiceScopeFactory scopes,
    IConfiguration configuration,
    ILogger<NotificationDispatcher> logger) : BackgroundService
{
    private const int BatchSize = 20;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var interval = TimeSpan.FromSeconds(Math.Max(1, configuration.GetValue("Notifications:DispatchIntervalSeconds", 30)));
        using var timer = new PeriodicTimer(interval);
        do
        {
            try
            {
                await DispatchDueAsync(stoppingToken);
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                logger.LogError(ex, "Sending queued notifications failed.");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }

    private async Task DispatchDueAsync(CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var clock = scope.ServiceProvider.GetRequiredService<AppClock>();
        var senders = scope.ServiceProvider.GetServices<IMessageSender>().ToDictionary(s => s.Channel);

        var now = clock.UtcNow;
        var due = await db.OutboundMessages
            .Where(m => m.Status == MessageStatus.Pending && m.NextAttemptDate <= now)
            .OrderBy(m => m.CreatedDate)
            .Take(BatchSize)
            .ToListAsync(cancellationToken);

        foreach (var message in due)
        {
            try
            {
                if (!senders.TryGetValue(message.Channel, out var sender))
                {
                    throw new InvalidOperationException($"The {message.Channel} channel is not configured.");
                }
                await sender.SendAsync(message, cancellationToken);
                message.MarkSent(clock.UtcNow);
            }
            catch (Exception ex) when (!cancellationToken.IsCancellationRequested)
            {
                // The recipient is personal information, so only the message id is logged.
                logger.LogWarning("Could not send {Channel} message {MessageId} (attempt {Attempt}): {Error}",
                    message.Channel, message.Id, message.Attempts + 1, ex.Message);
                message.RecordFailure(ex.Message, clock.UtcNow);
            }
            await db.SaveChangesAsync(cancellationToken);
        }
    }
}
