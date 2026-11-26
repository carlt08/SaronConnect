using System.Runtime.CompilerServices;
using Microsoft.Extensions.Options;
using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Cases;
using SaronConnect.Application.DTOs.Dashboard;
using SaronConnect.Application.DTOs.Users;
using SaronConnect.Application.Interfaces.Repositories;
using SaronConnect.Application.Interfaces.Services;
using SaronConnect.Domain.Entities;

namespace SaronConnect.UnitTests;

// Small hand-written fakes keep the tests readable and free of mocking frameworks.

public sealed class FixedTimeProvider(DateTimeOffset now) : TimeProvider
{
    public DateTimeOffset Now { get; set; } = now;
    public override DateTimeOffset GetUtcNow() => Now;
}

public sealed class FakeCurrentUser : ICurrentUser
{
    private readonly string? _role;

    private FakeCurrentUser(string? userId, string name, string? role, string? ward)
    {
        UserId = userId;
        DisplayName = name;
        _role = role;
        Ward = ward;
    }

    public static FakeCurrentUser Anonymous() => new(null, "Anonymous", null, null);
    public static FakeCurrentUser Administrator() => new("admin-1", "Admin User", Roles.Administrator, null);
    public static FakeCurrentUser Councillor(string ward = "Saron", string id = "councillor-1") => new(id, "Cllr Test", Roles.Councillor, ward);
    public static FakeCurrentUser Resident(string id = "resident-1") => new(id, "Resident User", Roles.Resident, null);

    public bool IsAuthenticated => UserId is not null;
    public string? UserId { get; }
    public string DisplayName { get; }
    public string? Ward { get; }
    public bool IsInRole(string role) => _role == role;
}

public sealed class FakeCaseRepository : ICaseRepository
{
    public List<Case> Items { get; } = [];

    public Task<Case?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        Task.FromResult(Items.FirstOrDefault(c => c.Id == id));

    public Task<Case?> GetByReferenceAsync(string referenceNumber, CancellationToken cancellationToken) =>
        Task.FromResult(Items.FirstOrDefault(c => c.ReferenceNumber == referenceNumber));

    public Task<(IReadOnlyList<Case> Items, int Total)> ListAsync(CaseFilter filter, CancellationToken cancellationToken)
    {
        var query = Items.AsEnumerable();
        if (filter.Ward is not null) query = query.Where(c => string.Equals(c.Ward, filter.Ward, StringComparison.OrdinalIgnoreCase));
        if (filter.ResidentId is not null) query = query.Where(c => c.ResidentId == filter.ResidentId);
        var list = query.ToList();
        return Task.FromResult<(IReadOnlyList<Case>, int)>((list.Skip(filter.Skip).Take(filter.Take).ToList(), list.Count));
    }

    // Includes cases that are added but not yet saved, which lets tests simulate a reference clash.
    public Task<int> GetHighestSequenceAsync(int year, CancellationToken cancellationToken) =>
        Task.FromResult(Items.Where(c => c.ReferenceYear == year).Select(c => c.ReferenceSequence).DefaultIfEmpty(0).Max());

    public Task<IReadOnlyList<CaseStatsRow>> GetStatsAsync(string? ward, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<CaseStatsRow>>(Items
            .Where(c => ward is null || c.Ward == ward)
            .Select(c => new CaseStatsRow(c.Id, c.ReferenceNumber, c.Title, c.Status, c.Category, c.CreatedDate, c.ResolvedDate, c.FollowUpDate))
            .ToList());

    public Task<IReadOnlyList<ActivityFeedItem>> GetRecentActivityAsync(string? ward, int take, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<ActivityFeedItem>>([]);

    public Task<(int Received, int Resolved)> GetPublicCountsAsync(CancellationToken cancellationToken) =>
        Task.FromResult((Items.Count, Items.Count(c => c.IsClosed)));

    public void Add(Case caseEntity) => Items.Add(caseEntity);

    public void Remove(Case caseEntity) => Items.Remove(caseEntity);
}

public sealed class FakeSiteSettingsRepository : ISiteSettingsRepository
{
    public SiteSettings Settings { get; } = CreateSettings();

    public Task<SiteSettings> GetAsync(CancellationToken cancellationToken) => Task.FromResult(Settings);

    private static SiteSettings CreateSettings()
    {
        // SiteSettings has a private constructor because the single row is seeded by a migration.
        var settings = (SiteSettings)RuntimeHelpers.GetUninitializedObject(typeof(SiteSettings));
        settings.UpdateReporting("https://example.org/report", true, DateTime.UtcNow);
        return settings;
    }
}

public sealed class FakeOutbox : IOutboxRepository
{
    public List<OutboundMessage> Messages { get; } = [];

    public void Add(OutboundMessage message) => Messages.Add(message);

    public void Remove(OutboundMessage message) => Messages.Remove(message);
}

public sealed class FakeUnitOfWork : IUnitOfWork
{
    public int SaveCount { get; private set; }
    public int FailuresBeforeSuccess { get; set; }

    public Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        if (FailuresBeforeSuccess > 0)
        {
            FailuresBeforeSuccess--;
            throw new UniqueConstraintException("duplicate");
        }
        SaveCount++;
        return Task.CompletedTask;
    }
}

public sealed class FakeFileStorage : IFileStorage
{
    public Dictionary<string, byte[]> Files { get; } = [];

    public Task<string> SaveAsync(byte[] content, string extension, CancellationToken cancellationToken)
    {
        var key = $"{Guid.NewGuid():N}{extension}";
        Files[key] = content;
        return Task.FromResult(key);
    }

    public Task<Stream?> OpenReadAsync(string storageKey, CancellationToken cancellationToken) =>
        Task.FromResult<Stream?>(Files.TryGetValue(storageKey, out var bytes) ? new MemoryStream(bytes) : null);

    public Task DeleteAsync(string storageKey, CancellationToken cancellationToken)
    {
        Files.Remove(storageKey);
        return Task.CompletedTask;
    }
}

public sealed class FakeAuditLogger : IAuditLogger
{
    public List<string> Actions { get; } = [];

    public void Record(string action, string entityType, string entityId, string summary) => Actions.Add(action);
}

public sealed class FakeUserService : IUserService
{
    public List<StaffMemberResponse> Staff { get; } = [new("councillor-1", "Cllr Test", Roles.Councillor)];

    public Task<IReadOnlyList<StaffMemberResponse>> GetStaffAsync(CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<StaffMemberResponse>>(Staff);

    public Task<StaffMemberResponse?> FindStaffAsync(string id, CancellationToken cancellationToken) =>
        Task.FromResult(Staff.FirstOrDefault(s => s.Id == id));

    public Task<PagedResult<UserResponse>> ListAsync(UserListQuery query, CancellationToken cancellationToken) => throw new NotSupportedException();
    public Task<UserResponse> GetAsync(string id, CancellationToken cancellationToken) => throw new NotSupportedException();
    public Task<UserResponse> CreateAsync(CreateUserRequest request, CancellationToken cancellationToken) => throw new NotSupportedException();
    public Task<UserResponse> UpdateAsync(string id, UpdateUserRequest request, CancellationToken cancellationToken) => throw new NotSupportedException();
    public Task<UserResponse> SetStatusAsync(string id, UpdateUserStatusRequest request, CancellationToken cancellationToken) => throw new NotSupportedException();
    public Task<UserResponse> SetRoleAsync(string id, UpdateUserRoleRequest request, CancellationToken cancellationToken) => throw new NotSupportedException();
}

public static class TestClock
{
    public static readonly DateTimeOffset Now = new(2026, 3, 15, 10, 0, 0, TimeSpan.Zero);

    public static AppClock Create(FixedTimeProvider? time = null) =>
        new(time ?? new FixedTimeProvider(Now), Options.Create(new RegionOptions()));
}
