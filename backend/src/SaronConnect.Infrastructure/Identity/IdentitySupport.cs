using System.Security.Claims;
using FluentValidation;
using FluentValidation.Results;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace SaronConnect.Infrastructure.Identity;

public sealed class AuthOptions
{
    public const string SectionName = "Auth";

    /// <summary>Allow residents to create their own accounts. Staff accounts are always created by an administrator.</summary>
    public bool AllowResidentRegistration { get; set; } = true;
}

/// <summary>Bound from configuration ("InitialAdmin"). Use user secrets or environment variables, never source control.</summary>
public sealed class InitialAdminOptions
{
    public const string SectionName = "InitialAdmin";

    public string? Email { get; set; }
    public string? Password { get; set; }
    public string FullName { get; set; } = "Administrator";
}

/// <summary>Adds the full name and ward to the sign-in cookie so they are available without a database lookup.</summary>
public sealed class AppClaimsPrincipalFactory(
    UserManager<ApplicationUser> userManager,
    RoleManager<IdentityRole> roleManager,
    IOptions<IdentityOptions> options)
    : UserClaimsPrincipalFactory<ApplicationUser, IdentityRole>(userManager, roleManager, options)
{
    protected override async Task<ClaimsIdentity> GenerateClaimsAsync(ApplicationUser user)
    {
        var identity = await base.GenerateClaimsAsync(user);
        identity.AddClaim(new Claim(AppClaimTypes.FullName, user.FullName));
        if (!string.IsNullOrWhiteSpace(user.Ward))
        {
            identity.AddClaim(new Claim(AppClaimTypes.Ward, user.Ward));
        }
        return identity;
    }
}

internal static class IdentityErrors
{
    /// <summary>Turns Identity errors into the same validation response the rest of the API uses.</summary>
    public static void ThrowIfFailed(IdentityResult result)
    {
        if (result.Succeeded) return;
        throw new ValidationException(result.Errors.Select(e => new ValidationFailure(PropertyFor(e.Code), e.Description)));
    }

    private static string PropertyFor(string code) => code switch
    {
        _ when code.StartsWith("Password", StringComparison.Ordinal) => "Password",
        _ when code.Contains("Email", StringComparison.Ordinal) || code.Contains("UserName", StringComparison.Ordinal) => "Email",
        _ when code.Contains("Role", StringComparison.Ordinal) => "Role",
        _ => string.Empty
    };
}
