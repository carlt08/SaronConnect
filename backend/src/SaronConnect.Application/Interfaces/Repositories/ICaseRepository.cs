using SaronConnect.Application.DTOs.Dashboard;
using SaronConnect.Domain.Entities;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Application.Interfaces.Repositories;

public sealed record CaseFilter
{
    /// <summary>Null means every ward (administrators).</summary>
    public string? Ward { get; init; }
    public string? ResidentId { get; init; }
    public string? Search { get; init; }
    public CaseStatus? Status { get; init; }
    public CaseCategory? Category { get; init; }
    public CasePriority? Priority { get; init; }
    public DateTime? SubmittedFromUtc { get; init; }
    public DateTime? SubmittedToUtc { get; init; }
    public string? Sort { get; init; }
    public int Skip { get; init; }
    public int Take { get; init; } = 25;
}

/// <summary>Lightweight projection used to build dashboard figures.</summary>
public sealed record CaseStatsRow(
    Guid Id,
    string Reference,
    string Title,
    CaseStatus Status,
    CaseCategory Category,
    DateTime CreatedDate,
    DateTime? ResolvedDate,
    DateOnly? FollowUpDate);

public interface ICaseRepository
{
    /// <summary>Loads the case with updates, notes, activity and attachments.</summary>
    Task<Case?> GetByIdAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Loads the case with its updates.</summary>
    Task<Case?> GetByReferenceAsync(string referenceNumber, CancellationToken cancellationToken);

    /// <summary>Loads cases without child collections.</summary>
    Task<(IReadOnlyList<Case> Items, int Total)> ListAsync(CaseFilter filter, CancellationToken cancellationToken);

    Task<int> GetHighestSequenceAsync(int year, CancellationToken cancellationToken);

    Task<IReadOnlyList<CaseStatsRow>> GetStatsAsync(string? ward, CancellationToken cancellationToken);

    Task<IReadOnlyList<ActivityFeedItem>> GetRecentActivityAsync(string? ward, int take, CancellationToken cancellationToken);

    Task<(int Received, int Resolved)> GetPublicCountsAsync(CancellationToken cancellationToken);

    void Add(Case caseEntity);

    void Remove(Case caseEntity);
}
