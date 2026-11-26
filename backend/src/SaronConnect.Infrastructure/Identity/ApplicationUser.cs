using Microsoft.AspNetCore.Identity;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Infrastructure.Identity;

/// <summary>
/// The SaronConnect user. Email, phone number, password hash and lockout come from <see cref="IdentityUser"/>;
/// only SaronConnect-specific fields are added here.
/// </summary>
public class ApplicationUser : IdentityUser
{
    public string FullName { get; set; } = string.Empty;

    /// <summary>For councillors: the ward whose cases they may manage.</summary>
    public string? Ward { get; set; }

    public AccountStatus Status { get; set; } = AccountStatus.Active;

    public DateTime CreatedDate { get; set; }
}

public static class AppClaimTypes
{
    public const string FullName = "full_name";
    public const string Ward = "ward";
}
