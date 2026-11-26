using SaronConnect.Application.Common;

namespace SaronConnect.Application.Interfaces.Services;

/// <summary>
/// Service-level permission checks. Controllers also apply authorisation policies;
/// these checks make sure the rules hold even if a service is called from somewhere else.
/// </summary>
public static class CurrentUserGuards
{
    public static void RequireAuthenticated(this ICurrentUser user)
    {
        if (!user.IsAuthenticated) throw new AuthenticationRequiredException();
    }

    public static void RequireStaff(this ICurrentUser user)
    {
        user.RequireAuthenticated();
        if (!user.IsStaff()) throw new ForbiddenException();
    }

    public static void RequireAdministrator(this ICurrentUser user)
    {
        user.RequireAuthenticated();
        if (!user.IsAdministrator()) throw new ForbiddenException();
    }

    /// <summary>
    /// Which cases the user may manage: administrators see every ward (<paramref name="ward"/> is null),
    /// councillors only their own ward. Returns false when the user may not see any cases.
    /// </summary>
    public static bool TryGetCaseWardScope(this ICurrentUser user, out string? ward)
    {
        if (user.IsAdministrator())
        {
            ward = null;
            return true;
        }
        ward = user.Ward;
        return user.IsCouncillor() && !string.IsNullOrWhiteSpace(ward);
    }
}
