namespace SaronConnect.Application.Common;

/// <summary>The three roles supported by SaronConnect. A user has exactly one role.</summary>
public static class Roles
{
    public const string Administrator = "Administrator";
    public const string Councillor = "Councillor";
    public const string Resident = "Resident";

    public static readonly IReadOnlyList<string> All = [Administrator, Councillor, Resident];

    public static bool IsValid(string? role) => role is not null && All.Contains(role);
}
