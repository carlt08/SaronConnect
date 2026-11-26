using Microsoft.EntityFrameworkCore;
using SaronConnect.Application.Interfaces.Repositories;
using SaronConnect.Domain.Entities;
using SaronConnect.Domain.Enums;
using SaronConnect.Infrastructure.Persistence.Context;

namespace SaronConnect.Infrastructure.Persistence.Repositories;

public sealed class ProjectRepository(AppDbContext db) : IProjectRepository
{
    public Task<Project?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        db.Projects
            .Include(p => p.Milestones)
            .Include(p => p.Updates)
            .AsSplitQuery()
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

    public async Task<(IReadOnlyList<Project> Items, int Total)> ListAsync(ProjectStatus? status, ProjectCategory? category,
        int skip, int take, CancellationToken cancellationToken)
    {
        var query = db.Projects.AsNoTracking();
        if (status is not null) query = query.Where(p => p.Status == status);
        if (category is not null) query = query.Where(p => p.Category == category);

        var total = await query.CountAsync(cancellationToken);
        var items = await query
            .OrderByDescending(p => p.LastUpdated).ThenBy(p => p.Id)
            .Skip(skip).Take(take)
            .Include(p => p.Milestones)
            .Include(p => p.Updates)
            .AsSplitQuery()
            .ToListAsync(cancellationToken);
        return (items, total);
    }

    public Task<int> CountActiveAsync(CancellationToken cancellationToken) =>
        db.Projects.CountAsync(p => p.Status == ProjectStatus.InProgress || p.Status == ProjectStatus.Delayed, cancellationToken);

    public void Add(Project project) => db.Projects.Add(project);

    public void Remove(Project project) => db.Projects.Remove(project);
}

public sealed class AnnouncementRepository(AppDbContext db) : IAnnouncementRepository
{
    public Task<Announcement?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        db.Announcements.FirstOrDefaultAsync(a => a.Id == id, cancellationToken);

    public async Task<(IReadOnlyList<Announcement> Items, int Total)> ListAsync(DateOnly? activeOn, AnnouncementCategory? category,
        int skip, int take, CancellationToken cancellationToken)
    {
        var query = db.Announcements.AsNoTracking();
        if (category is not null) query = query.Where(a => a.Category == category);

        IOrderedQueryable<Announcement> ordered;
        if (activeOn is { } today)
        {
            // Residents see urgent notices first, then the newest.
            ordered = query
                .Where(a => a.IsPublished && (a.ExpiryDate == null || a.ExpiryDate >= today))
                .OrderBy(a => a.Priority == AnnouncementPriority.Urgent ? 0 : a.Priority == AnnouncementPriority.Important ? 1 : 2)
                .ThenByDescending(a => a.PublishedDate);
        }
        else
        {
            ordered = query.OrderByDescending(a => a.PublishedDate);
        }

        var total = await ordered.CountAsync(cancellationToken);
        var items = await ordered.ThenBy(a => a.Id).Skip(skip).Take(take).ToListAsync(cancellationToken);
        return (items, total);
    }

    public void Add(Announcement announcement) => db.Announcements.Add(announcement);

    public void Remove(Announcement announcement) => db.Announcements.Remove(announcement);
}

public sealed class SiteSettingsRepository(AppDbContext db) : ISiteSettingsRepository
{
    public Task<SiteSettings> GetAsync(CancellationToken cancellationToken) =>
        db.SiteSettings.SingleAsync(s => s.Id == SiteSettings.SingletonId, cancellationToken);
}

public sealed class OutboxRepository(AppDbContext db) : IOutboxRepository
{
    public void Add(OutboundMessage message) => db.OutboundMessages.Add(message);

    public void Remove(OutboundMessage message) => db.OutboundMessages.Remove(message);
}
