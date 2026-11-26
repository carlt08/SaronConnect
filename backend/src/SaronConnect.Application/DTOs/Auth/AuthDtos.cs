namespace SaronConnect.Application.DTOs.Auth;

public sealed record LoginRequest
{
    public string Email { get; init; } = string.Empty;
    public string Password { get; init; } = string.Empty;
}

public sealed record RegisterRequest
{
    public string Email { get; init; } = string.Empty;
    public string Password { get; init; } = string.Empty;
    public string FullName { get; init; } = string.Empty;
    public string? PhoneNumber { get; init; }
}

public sealed record ForgotPasswordRequest
{
    public string Email { get; init; } = string.Empty;
}

public sealed record ResetPasswordRequest
{
    public string Email { get; init; } = string.Empty;
    public string Token { get; init; } = string.Empty;
    public string NewPassword { get; init; } = string.Empty;
}

public sealed record CurrentUserResponse(string Id, string Email, string FullName, string Role, string? Ward);

/// <summary>Login outcome. Error messages are deliberately generic so they do not reveal which accounts exist.</summary>
public sealed record LoginResult(bool Succeeded, CurrentUserResponse? User, string? Error)
{
    public static LoginResult Success(CurrentUserResponse user) => new(true, user, null);
    public static LoginResult Failed(string error) => new(false, null, error);
}
