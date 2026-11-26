using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Cases;
using SaronConnect.Application.DTOs.Users;
using SaronConnect.Application.Interfaces.Services;
using SaronConnect.Domain.Enums;
using SaronConnect.Infrastructure.Persistence.Context;

namespace SaronConnect.Infrastructure.Identity;

/// <summary>User administration on top of ASP.NET Core Identity. Every method except the staff look-ups is for administrators only.</summary>
public sealed class IdentityUserService(
    UserManager<ApplicationUser> userManager,
    AppDbContext db,
    IAuditLogger audit,
    ICurrentUser currentUser,
    AppClock clock) : IUserService
{
    // Member-initialised (not a positional record) so EF can translate filters applied after the projection.
    private sealed class UserWithRole
    {
        public required ApplicationUser User { get; init; }
        public string? Role { get; init; }

        public void Deconstruct(out ApplicationUser user, out string? role) => (user, role) = (User, Role);
    }

    public async Task<PagedResult<UserResponse>> ListAsync(UserListQuery query, CancellationToken cancellationToken)
    {
        currentUser.RequireAdministrator();
        var users = UsersWithRoles();

        if (!string.IsNullOrWhiteSpace(query.Role)) users = users.Where(u => u.Role == query.Role);
        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var term = query.Q.Trim().ToLower();
            users = users.Where(u => u.User.FullName.ToLower().Contains(term) || u.User.Email!.ToLower().Contains(term));
        }

        var total = await users.CountAsync(cancellationToken);
        var page = await users
            .OrderBy(u => u.User.FullName).ThenBy(u => u.User.Id)
            .Skip(query.Skip).Take(query.SafePageSize)
            .ToListAsync(cancellationToken);
        return new PagedResult<UserResponse>(page.Select(ToResponse).ToList(), total, query.SafePage, query.SafePageSize);
    }

    public async Task<UserResponse> GetAsync(string id, CancellationToken cancellationToken)
    {
        currentUser.RequireAdministrator();
        return ToResponse(await LoadAsync(id, cancellationToken));
    }

    public async Task<UserResponse> CreateAsync(CreateUserRequest request, CancellationToken cancellationToken)
    {
        currentUser.RequireAdministrator();
        var email = request.Email.Trim();
        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            EmailConfirmed = true,
            FullName = request.FullName.Trim(),
            PhoneNumber = Clean(request.PhoneNumber),
            Ward = Clean(request.Ward),
            Status = AccountStatus.Active,
            CreatedDate = clock.UtcNow
        };

        IdentityErrors.ThrowIfFailed(await userManager.CreateAsync(user, request.Password));
        IdentityErrors.ThrowIfFailed(await userManager.AddToRoleAsync(user, request.Role));

        audit.Record("UserCreated", "User", user.Id, $"Created a {request.Role} account");
        await db.SaveChangesAsync(cancellationToken);
        return ToResponse(new UserWithRole { User = user, Role = request.Role });
    }

    public async Task<UserResponse> UpdateAsync(string id, UpdateUserRequest request, CancellationToken cancellationToken)
    {
        currentUser.RequireAdministrator();
        var (user, role) = await LoadAsync(id, cancellationToken);

        var email = request.Email.Trim();
        if (!string.Equals(user.Email, email, StringComparison.OrdinalIgnoreCase))
        {
            IdentityErrors.ThrowIfFailed(await userManager.SetEmailAsync(user, email));
            IdentityErrors.ThrowIfFailed(await userManager.SetUserNameAsync(user, email));
        }
        user.FullName = request.FullName.Trim();
        user.PhoneNumber = Clean(request.PhoneNumber);
        user.Ward = Clean(request.Ward);
        IdentityErrors.ThrowIfFailed(await userManager.UpdateAsync(user));

        audit.Record("UserUpdated", "User", user.Id, "Updated account details");
        await db.SaveChangesAsync(cancellationToken);
        return ToResponse(new UserWithRole { User = user, Role = role });
    }

    public async Task<UserResponse> SetStatusAsync(string id, UpdateUserStatusRequest request, CancellationToken cancellationToken)
    {
        currentUser.RequireAdministrator();
        var (user, role) = await LoadAsync(id, cancellationToken);
        var status = request.Status!.Value;

        if (status == AccountStatus.Disabled)
        {
            if (user.Id == currentUser.UserId)
            {
                throw new OperationNotAllowedException("You cannot disable your own account.");
            }
            if (role == Roles.Administrator)
            {
                await EnsureAnotherActiveAdministratorAsync(user.Id, cancellationToken);
            }
        }

        user.Status = status;
        IdentityErrors.ThrowIfFailed(await userManager.UpdateAsync(user));
        // A new security stamp ends any existing sessions for this user.
        await userManager.UpdateSecurityStampAsync(user);

        audit.Record("UserStatusChanged", "User", user.Id, $"Account {status.ToString().ToLowerInvariant()}");
        await db.SaveChangesAsync(cancellationToken);
        return ToResponse(new UserWithRole { User = user, Role = role });
    }

    public async Task<UserResponse> SetRoleAsync(string id, UpdateUserRoleRequest request, CancellationToken cancellationToken)
    {
        currentUser.RequireAdministrator();
        var (user, currentRole) = await LoadAsync(id, cancellationToken);
        if (currentRole == request.Role)
        {
            return ToResponse(new UserWithRole { User = user, Role = currentRole });
        }
        if (user.Id == currentUser.UserId)
        {
            throw new OperationNotAllowedException("You cannot change your own role.");
        }
        if (currentRole == Roles.Administrator)
        {
            await EnsureAnotherActiveAdministratorAsync(user.Id, cancellationToken);
        }

        if (currentRole is not null)
        {
            IdentityErrors.ThrowIfFailed(await userManager.RemoveFromRoleAsync(user, currentRole));
        }
        IdentityErrors.ThrowIfFailed(await userManager.AddToRoleAsync(user, request.Role));
        await userManager.UpdateSecurityStampAsync(user);

        audit.Record("UserRoleChanged", "User", user.Id, $"Role changed from {currentRole ?? "none"} to {request.Role}");
        await db.SaveChangesAsync(cancellationToken);
        return ToResponse(new UserWithRole { User = user, Role = request.Role });
    }

    public async Task<IReadOnlyList<StaffMemberResponse>> GetStaffAsync(CancellationToken cancellationToken) =>
        await ActiveStaff()
            .OrderBy(u => u.User.FullName)
            .Select(u => new StaffMemberResponse(u.User.Id, u.User.FullName, u.Role!))
            .ToListAsync(cancellationToken);

    public async Task<StaffMemberResponse?> FindStaffAsync(string id, CancellationToken cancellationToken) =>
        await ActiveStaff()
            .Where(u => u.User.Id == id)
            .Select(u => new StaffMemberResponse(u.User.Id, u.User.FullName, u.Role!))
            .FirstOrDefaultAsync(cancellationToken);

    private IQueryable<UserWithRole> ActiveStaff() =>
        UsersWithRoles().Where(u => u.User.Status == AccountStatus.Active && (u.Role == Roles.Administrator || u.Role == Roles.Councillor));

    // Each user has a single role, so a left join gives one row per user.
    private IQueryable<UserWithRole> UsersWithRoles() =>
        from user in db.Users
        join userRole in db.UserRoles on user.Id equals userRole.UserId into userRoles
        from userRole in userRoles.DefaultIfEmpty()
        join role in db.Roles on userRole.RoleId equals role.Id into roles
        from role in roles.DefaultIfEmpty()
        select new UserWithRole { User = user, Role = role.Name };

    private async Task<UserWithRole> LoadAsync(string id, CancellationToken cancellationToken) =>
        await UsersWithRoles().FirstOrDefaultAsync(u => u.User.Id == id, cancellationToken) ?? throw new NotFoundException("User not found.");

    private async Task EnsureAnotherActiveAdministratorAsync(string excludingUserId, CancellationToken cancellationToken)
    {
        var others = await UsersWithRoles().CountAsync(u =>
            u.Role == Roles.Administrator && u.User.Status == AccountStatus.Active && u.User.Id != excludingUserId, cancellationToken);
        if (others == 0)
        {
            throw new OperationNotAllowedException("At least one active administrator is required.");
        }
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static UserResponse ToResponse(UserWithRole u) => new(
        u.User.Id,
        u.User.Email ?? string.Empty,
        u.User.FullName,
        u.User.PhoneNumber,
        u.User.Ward,
        u.Role ?? Roles.Resident,
        u.User.Status,
        u.User.CreatedDate);
}
