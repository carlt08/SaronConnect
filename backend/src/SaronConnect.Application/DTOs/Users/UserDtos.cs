using SaronConnect.Application.Common;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Application.DTOs.Users;

public sealed record CreateUserRequest
{
    public string Email { get; init; } = string.Empty;
    public string FullName { get; init; } = string.Empty;
    public string? PhoneNumber { get; init; }
    public string? Ward { get; init; }
    public string Role { get; init; } = string.Empty;
    /// <summary>Initial password. The user should change it after the first sign-in.</summary>
    public string Password { get; init; } = string.Empty;
}

public sealed record UpdateUserRequest
{
    public string Email { get; init; } = string.Empty;
    public string FullName { get; init; } = string.Empty;
    public string? PhoneNumber { get; init; }
    public string? Ward { get; init; }
}

public sealed record UpdateUserStatusRequest
{
    public AccountStatus? Status { get; init; }
}

public sealed record UpdateUserRoleRequest
{
    public string Role { get; init; } = string.Empty;
}

public sealed record UserListQuery : PageQuery
{
    public string? Q { get; init; }
    public string? Role { get; init; }
}

public sealed record UserResponse(
    string Id,
    string Email,
    string FullName,
    string? PhoneNumber,
    string? Ward,
    string Role,
    AccountStatus Status,
    DateTime CreatedDate);
