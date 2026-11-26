using SaronConnect.Application.Common;

namespace SaronConnect.Application.Interfaces.Services;

/// <summary>The signed-in user, always taken from the server-side authentication cookie, never from the request body.</summary>
public interface ICurrentUser
{
    bool IsAuthenticated { get; }
    string? UserId { get; }
    string DisplayName { get; }
    string? Ward { get; }
    bool IsInRole(string role);
}

public static class CurrentUserExtensions
{
    public static bool IsAdministrator(this ICurrentUser user) => user.IsAuthenticated && user.IsInRole(Roles.Administrator);

    public static bool IsCouncillor(this ICurrentUser user) => user.IsAuthenticated && user.IsInRole(Roles.Councillor);

    public static bool IsStaff(this ICurrentUser user) => user.IsAdministrator() || user.IsCouncillor();
}
