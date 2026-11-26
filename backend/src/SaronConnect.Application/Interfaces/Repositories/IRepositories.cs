using SaronConnect.Domain.Entities;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Application.Interfaces.Repositories;

public interface IProjectRepository
{
    /// <summary>Loads the project with milestones and updates.</summary>
    Task<Project?> GetByIdAsync(Guid id, CancellationToken cancellationToken);

    Task<(IReadOnlyList<Project> Items, int Total)> ListAsync(ProjectStatus? status, ProjectCategory? category, int skip, int take, CancellationToken cancellationToken);

    Task<int> CountActiveAsync(CancellationToken cancellationToken);

    void Add(Project project);

    void Remove(Project project);
}

public interface IAnnouncementRepository
{
    Task<Announcement?> GetByIdAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>
    /// When <paramref name="activeOn"/> is set, only published notices that have not expired on that date are returned,
    /// most urgent first. Otherwise everything is returned, newest first.
    /// </summary>
    Task<(IReadOnlyList<Announcement> Items, int Total)> ListAsync(DateOnly? activeOn, AnnouncementCategory? category, int skip, int take, CancellationToken cancellationToken);

    void Add(Announcement announcement);

    void Remove(Announcement announcement);
}

public interface ISiteSettingsRepository
{
    Task<SiteSettings> GetAsync(CancellationToken cancellationToken);
}

/// <summary>Messages added here are saved with the unit of work and delivered later by the dispatcher.</summary>
public interface IOutboxRepository
{
    void Add(OutboundMessage message);

    void Remove(OutboundMessage message);
}

/// <summary>Saves all pending changes (entities and audit entries) in one transaction.</summary>
public interface IUnitOfWork
{
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
