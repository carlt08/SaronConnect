using System.Security.Claims;
using SaronConnect.Application.Interfaces.Services;
using SaronConnect.Infrastructure.Identity;

namespace SaronConnect.API.Configuration;

/// <summary>Reads the signed-in user from the authentication cookie of the current request.</summary>
public sealed class HttpCurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    private ClaimsPrincipal? Principal => accessor.HttpContext?.User;

    public bool IsAuthenticated => Principal?.Identity?.IsAuthenticated == true;

    public string? UserId => IsAuthenticated ? Principal!.FindFirstValue(ClaimTypes.NameIdentifier) : null;

    public string DisplayName =>
        Principal is { Identity.IsAuthenticated: true } user
            ? user.FindFirstValue(AppClaimTypes.FullName) ?? user.Identity?.Name ?? "Unknown user"
            : "Anonymous";

    public string? Ward => IsAuthenticated ? Principal!.FindFirstValue(AppClaimTypes.Ward) : null;

    public bool IsInRole(string role) => IsAuthenticated && Principal!.IsInRole(role);
}
