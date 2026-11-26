using Microsoft.Extensions.Logging;

namespace SaronConnect.Infrastructure.Identity;

/// <summary>Delivers password reset tokens. Email delivery is planned for the notifications phase.</summary>
public interface IPasswordResetSender
{
    Task SendAsync(string email, string userId, string token, CancellationToken cancellationToken);
}

/// <summary>Development only: writes the reset token to the log so the flow can be tested without email.</summary>
public sealed class DevelopmentPasswordResetSender(ILogger<DevelopmentPasswordResetSender> logger) : IPasswordResetSender
{
    public Task SendAsync(string email, string userId, string token, CancellationToken cancellationToken)
    {
        logger.LogWarning("DEVELOPMENT ONLY - password reset token for user {UserId}: {Token}", userId, token);
        return Task.CompletedTask;
    }
}

/// <summary>Used outside Development until email delivery exists. The token is never logged.</summary>
public sealed class UnconfiguredPasswordResetSender(ILogger<UnconfiguredPasswordResetSender> logger) : IPasswordResetSender
{
    public Task SendAsync(string email, string userId, string token, CancellationToken cancellationToken)
    {
        logger.LogWarning("Password reset requested for user {UserId}, but email delivery is not configured.", userId);
        return Task.CompletedTask;
    }
}
