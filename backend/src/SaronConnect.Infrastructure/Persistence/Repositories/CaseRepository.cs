using Microsoft.EntityFrameworkCore;
using SaronConnect.Application.DTOs.Dashboard;
using SaronConnect.Application.Interfaces.Repositories;
using SaronConnect.Domain.Entities;
using SaronConnect.Domain.Enums;
using SaronConnect.Infrastructure.Persistence.Context;

namespace SaronConnect.Infrastructure.Persistence.Repositories;

public sealed class CaseRepository(AppDbContext db) : ICaseRepository
{
    public Task<Case?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        db.Cases
            .Include(c => c.Updates)
            .Include(c => c.Notes)
            .Include(c => c.Activities)
            .Include(c => c.Attachments)
            .AsSplitQuery()
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

    public Task<Case?> GetByReferenceAsync(string referenceNumber, CancellationToken cancellationToken) =>
        db.Cases
            .Include(c => c.Updates)
            .FirstOrDefaultAsync(c => c.ReferenceNumber == referenceNumber, cancellationToken);

    public async Task<(IReadOnlyList<Case> Items, int Total)> ListAsync(CaseFilter filter, CancellationToken cancellationToken)
    {
        var query = db.Cases.AsNoTracking();

        if (filter.Ward is not null)
        {
            var ward = filter.Ward.ToLower();
            query = query.Where(c => c.Ward.ToLower() == ward);
        }
        if (filter.ResidentId is not null) query = query.Where(c => c.ResidentId == filter.ResidentId);
        if (filter.Status is not null) query = query.Where(c => c.Status == filter.Status);
        if (filter.Category is not null) query = query.Where(c => c.Category == filter.Category);
        if (filter.Priority is not null) query = query.Where(c => c.Priority == filter.Priority);
        if (filter.SubmittedFromUtc is not null) query = query.Where(c => c.CreatedDate >= filter.SubmittedFromUtc);
        if (filter.SubmittedToUtc is not null) query = query.Where(c => c.CreatedDate < filter.SubmittedToUtc);

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var term = filter.Search.Trim().ToLower();
            query = query.Where(c =>
                c.ReferenceNumber.ToLower().Contains(term)
                || c.Title.ToLower().Contains(term)
                || c.Location.ToLower().Contains(term)
                || c.ResidentFullName.ToLower().Contains(term)
                || (c.MunicipalReferenceNumber != null && c.MunicipalReferenceNumber.ToLower().Contains(term)));
        }

        var total = await query.CountAsync(cancellationToken);

        query = filter.Sort?.ToLowerInvariant() switch
        {
            "oldest" => query.OrderBy(c => c.CreatedDate).ThenBy(c => c.Id),
            "updated" => query.OrderByDescending(c => c.UpdatedDate).ThenBy(c => c.Id),
            _ => query.OrderByDescending(c => c.CreatedDate).ThenBy(c => c.Id)
        };

        var items = await query.Skip(filter.Skip).Take(filter.Take).ToListAsync(cancellationToken);
        return (items, total);
    }

    public async Task<int> GetHighestSequenceAsync(int year, CancellationToken cancellationToken) =>
        await db.Cases.Where(c => c.ReferenceYear == year).MaxAsync(c => (int?)c.ReferenceSequence, cancellationToken) ?? 0;

    public async Task<IReadOnlyList<CaseStatsRow>> GetStatsAsync(string? ward, CancellationToken cancellationToken) =>
        await ScopeToWard(db.Cases.AsNoTracking(), ward)
            .Select(c => new CaseStatsRow(c.Id, c.ReferenceNumber, c.Title, c.Status, c.Category, c.CreatedDate, c.ResolvedDate, c.FollowUpDate))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<ActivityFeedItem>> GetRecentActivityAsync(string? ward, int take, CancellationToken cancellationToken) =>
        await (from activity in db.CaseActivities.AsNoTracking()
               join c in ScopeToWard(db.Cases.AsNoTracking(), ward) on activity.CaseId equals c.Id
               orderby activity.CreatedDate descending
               select new ActivityFeedItem(activity.Id, activity.Type, activity.Text, activity.ActorName, activity.CreatedDate, c.Id, c.ReferenceNumber))
            .Take(take)
            .ToListAsync(cancellationToken);

    public async Task<(int Received, int Resolved)> GetPublicCountsAsync(CancellationToken cancellationToken)
    {
        var received = await db.Cases.CountAsync(cancellationToken);
        var resolved = await db.Cases.CountAsync(c => c.Status == CaseStatus.Resolved || c.Status == CaseStatus.Closed, cancellationToken);
        return (received, resolved);
    }

    public void Add(Case caseEntity) => db.Cases.Add(caseEntity);

    public void Remove(Case caseEntity) => db.Cases.Remove(caseEntity);

    private static IQueryable<Case> ScopeToWard(IQueryable<Case> query, string? ward)
    {
        if (ward is null) return query;
        var lowered = ward.ToLower();
        return query.Where(c => c.Ward.ToLower() == lowered);
    }
}
