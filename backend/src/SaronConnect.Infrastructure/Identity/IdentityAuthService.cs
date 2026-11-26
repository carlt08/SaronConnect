using FluentValidation;
using FluentValidation.Results;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Auth;
using SaronConnect.Application.Interfaces.Services;
using SaronConnect.Domain.Entities;
using SaronConnect.Domain.Enums;
using SaronConnect.Infrastructure.Persistence.Context;

namespace SaronConnect.Infrastructure.Identity;

/// <summary>
/// Sign-in and account self-service. Lives in Infrastructure because it wraps ASP.NET Core Identity
/// (UserManager/SignInManager), which issues the HttpOnly authentication cookie.
/// </summary>
public sealed class IdentityAuthService(
    UserManager<ApplicationUser> userManager,
    SignInManager<ApplicationUser> signInManager,
    AppDbContext db,
    ICurrentUser currentUser,
    IPasswordResetSender resetSender,
    AppClock clock,
    IOptions<AuthOptions> options) : IAuthService
{
    private const string InvalidCredentials = "Incorrect email or password.";

    // Hashing a dummy password when the account does not exist keeps response times similar,
    // so the timing of a failed login does not reveal whether an email is registered.
    private static readonly string DummyHash = new PasswordHasher<ApplicationUser>().HashPassword(new ApplicationUser(), Guid.NewGuid().ToString());

    public async Task<LoginResult> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        var user = await userManager.FindByEmailAsync(request.Email.Trim());
        if (user is null)
        {
            userManager.PasswordHasher.VerifyHashedPassword(new ApplicationUser(), DummyHash, request.Password);
            return LoginResult.Failed(InvalidCredentials);
        }

        var check = await signInManager.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true);
        if (check.IsLockedOut)
        {
            return LoginResult.Failed("Too many failed attempts. Please try again in 15 minutes.");
        }
        if (!check.Succeeded)
        {
            return LoginResult.Failed(InvalidCredentials);
        }
        if (user.Status != AccountStatus.Active)
        {
            return LoginResult.Failed("This account has been disabled. Please contact the administrator.");
        }

        await signInManager.SignInAsync(user, isPersistent: false);
        await AuditAsync(user, "SignedIn", "Signed in", cancellationToken);
        return LoginResult.Success(await ToResponseAsync(user));
    }

    public Task LogoutAsync() => signInManager.SignOutAsync();

    public async Task<CurrentUserResponse> RegisterResidentAsync(RegisterRequest request, CancellationToken cancellationToken)
    {
        if (!options.Value.AllowResidentRegistration)
        {
            throw new OperationNotAllowedException("Self-registration is not available.");
        }

        var email = request.Email.Trim();
        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            FullName = request.FullName.Trim(),
            PhoneNumber = string.IsNullOrWhiteSpace(request.PhoneNumber) ? null : request.PhoneNumber.Trim(),
            Status = AccountStatus.Active,
            CreatedDate = clock.UtcNow
        };

        IdentityErrors.ThrowIfFailed(await userManager.CreateAsync(user, request.Password));
        IdentityErrors.ThrowIfFailed(await userManager.AddToRoleAsync(user, Roles.Resident));

        await signInManager.SignInAsync(user, isPersistent: false);
        await AuditAsync(user, "ResidentRegistered", "Resident account created", cancellationToken);
        return await ToResponseAsync(user);
    }

    public async Task<CurrentUserResponse?> GetCurrentUserAsync(CancellationToken cancellationToken)
    {
        if (!currentUser.IsAuthenticated || currentUser.UserId is null) return null;
        var user = await userManager.FindByIdAsync(currentUser.UserId);
        return user is null || user.Status != AccountStatus.Active ? null : await ToResponseAsync(user);
    }

    public async Task RequestPasswordResetAsync(ForgotPasswordRequest request, CancellationToken cancellationToken)
    {
        // Always behaves the same, whether or not the account exists.
        var user = await userManager.FindByEmailAsync(request.Email.Trim());
        if (user is null || user.Status != AccountStatus.Active) return;

        var token = await userManager.GeneratePasswordResetTokenAsync(user);
        await resetSender.SendAsync(user.Email!, user.Id, token, cancellationToken);
        await AuditAsync(user, "PasswordResetRequested", "Password reset requested", cancellationToken);
    }

    public async Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken cancellationToken)
    {
        var invalid = new ValidationException([new ValidationFailure("Token", "The reset link is invalid or has expired.")]);
        var user = await userManager.FindByEmailAsync(request.Email.Trim());
        if (user is null || user.Status != AccountStatus.Active) throw invalid;

        var result = await userManager.ResetPasswordAsync(user, request.Token, request.NewPassword);
        if (result.Errors.Any(e => e.Code == nameof(IdentityErrorDescriber.InvalidToken))) throw invalid;
        IdentityErrors.ThrowIfFailed(result);
        await AuditAsync(user, "PasswordReset", "Password was reset", cancellationToken);
    }

    private async Task<CurrentUserResponse> ToResponseAsync(ApplicationUser user)
    {
        var role = (await userManager.GetRolesAsync(user)).FirstOrDefault() ?? Roles.Resident;
        return new CurrentUserResponse(user.Id, user.Email!, user.FullName, role, user.Ward);
    }

    // Written directly because the current request is not yet authenticated as this user.
    private async Task AuditAsync(ApplicationUser user, string action, string summary, CancellationToken cancellationToken)
    {
        db.AuditLogs.Add(new AuditLog(user.Id, user.FullName, action, "User", user.Id, summary, clock.UtcNow));
        await db.SaveChangesAsync(cancellationToken);
    }
}
