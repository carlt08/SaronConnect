using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Announcements;
using SaronConnect.Application.Interfaces.Repositories;
using SaronConnect.Application.Interfaces.Services;
using SaronConnect.Application.Mappings;
using SaronConnect.Domain.Entities;

namespace SaronConnect.Application.Services;

public sealed class AnnouncementService(
    IAnnouncementRepository announcements,
    IUnitOfWork unitOfWork,
    IAuditLogger audit,
    ICurrentUser currentUser,
    AppClock clock) : IAnnouncementService
{
    public async Task<PagedResult<AnnouncementResponse>> ListAsync(AnnouncementListQuery query, CancellationToken cancellationToken)
    {
        // Drafts and expired notices are only ever listed for staff.
        DateOnly? activeOn = query.IncludeUnpublished && currentUser.IsStaff() ? null : clock.Today;
        var (items, total) = await announcements.ListAsync(activeOn, query.Category, query.Skip, query.SafePageSize, cancellationToken);
        return new PagedResult<AnnouncementResponse>(items.Select(a => a.ToResponse()).ToList(), total, query.SafePage, query.SafePageSize);
    }

    public async Task<AnnouncementResponse> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var announcement = await LoadAsync(id, cancellationToken);
        if (!currentUser.IsStaff() && !announcement.IsActive(clock.Today))
        {
            throw new NotFoundException();
        }
        return announcement.ToResponse();
    }

    public async Task<AnnouncementResponse> CreateAsync(AnnouncementRequest request, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        var announcement = Announcement.Create(ToDetails(request), request.Publish, clock.UtcNow);
        announcements.Add(announcement);
        audit.Record(request.Publish ? "AnnouncementPublished" : "AnnouncementDrafted", nameof(Announcement),
            announcement.Id.ToString(), $"Created \"{announcement.Title}\"");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return announcement.ToResponse();
    }

    public async Task<AnnouncementResponse> UpdateAsync(Guid id, AnnouncementRequest request, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        var announcement = await LoadAsync(id, cancellationToken);
        announcement.Update(ToDetails(request), clock.UtcNow);
        audit.Record("AnnouncementUpdated", nameof(Announcement), announcement.Id.ToString(), $"Updated \"{announcement.Title}\"");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return announcement.ToResponse();
    }

    public async Task<AnnouncementResponse> SetPublishedAsync(Guid id, SetPublishedRequest request, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        var announcement = await LoadAsync(id, cancellationToken);
        announcement.SetPublished(request.Published, clock.UtcNow);
        audit.Record(request.Published ? "AnnouncementPublished" : "AnnouncementUnpublished", nameof(Announcement),
            announcement.Id.ToString(), $"\"{announcement.Title}\"");
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return announcement.ToResponse();
    }

    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        var announcement = await LoadAsync(id, cancellationToken);
        announcements.Remove(announcement);
        audit.Record("AnnouncementDeleted", nameof(Announcement), announcement.Id.ToString(), $"Deleted \"{announcement.Title}\"");
        await unitOfWork.SaveChangesAsync(cancellationToken);
    }

    private async Task<Announcement> LoadAsync(Guid id, CancellationToken cancellationToken) =>
        await announcements.GetByIdAsync(id, cancellationToken) ?? throw new NotFoundException();

    private static AnnouncementDetails ToDetails(AnnouncementRequest r) =>
        new(r.Title, r.Summary, r.Body, r.Category!.Value, r.Priority!.Value, r.ExpiresAt, r.ImageUrl);
}
