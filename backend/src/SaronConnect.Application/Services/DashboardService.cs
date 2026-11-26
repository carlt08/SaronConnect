using System.Globalization;
using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Cases;
using SaronConnect.Application.DTOs.Dashboard;
using SaronConnect.Application.Interfaces.Repositories;
using SaronConnect.Application.Interfaces.Services;
using SaronConnect.Application.Mappings;
using SaronConnect.Domain.Common;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Application.Services;

/// <summary>Dashboard and report figures, calculated from the database for the cases the user may see.</summary>
public sealed class DashboardService(
    ICaseRepository cases,
    IProjectRepository projects,
    IAnnouncementRepository announcements,
    ICurrentUser currentUser,
    AppClock clock) : IDashboardService
{
    private const int TrendMonths = 6;
    private static readonly CultureInfo SouthAfrica = CultureInfo.GetCultureInfo("en-ZA");

    public async Task<DashboardSummaryResponse> GetSummaryAsync(CancellationToken cancellationToken)
    {
        var rows = await GetRowsAsync(cancellationToken);
        var today = clock.Today;

        return new DashboardSummaryResponse
        {
            TotalCases = rows.Count,
            NewCases = rows.Count(r => r.Status is CaseStatus.Received or CaseStatus.AwaitingReview),
            OpenCases = rows.Count(r => !IsClosed(r.Status)),
            OverdueFollowUps = rows.Count(r => IsOverdue(r, today)),
            ResolvedCases = rows.Count(r => IsClosed(r.Status)),
            ActiveProjects = await projects.CountActiveAsync(cancellationToken),
            ByStatus = CountByStatus(rows),
            ByCategory = CountByCategory(rows),
            RecentCases = await GetRecentCasesAsync(5, cancellationToken),
            LatestActivity = await GetActivityAsync(8, cancellationToken),
            UpcomingFollowUps = rows
                .Where(r => !IsClosed(r.Status) && r.FollowUpDate is not null)
                .OrderBy(r => r.FollowUpDate)
                .Take(6)
                .Select(r => new FollowUpItem(r.Id, r.Reference, r.Title, r.FollowUpDate!.Value, r.FollowUpDate < today))
                .ToList(),
            RecentAnnouncements = (await announcements.ListAsync(null, null, 0, 3, cancellationToken)).Items
                .Select(a => a.ToResponse())
                .ToList()
        };
    }

    public async Task<IReadOnlyList<CaseSummaryResponse>> GetRecentCasesAsync(int take, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        if (!currentUser.TryGetCaseWardScope(out var ward)) return [];
        var (items, _) = await cases.ListAsync(new CaseFilter { Ward = ward, Sort = "newest", Take = Math.Clamp(take, 1, 50) }, cancellationToken);
        return items.Select(c => c.ToSummary()).ToList();
    }

    public async Task<IReadOnlyList<ActivityFeedItem>> GetActivityAsync(int take, CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        if (!currentUser.TryGetCaseWardScope(out var ward)) return [];
        return await cases.GetRecentActivityAsync(ward, Math.Clamp(take, 1, 100), cancellationToken);
    }

    public async Task<ReportsSummaryResponse> GetReportsAsync(CancellationToken cancellationToken)
    {
        var rows = await GetRowsAsync(cancellationToken);
        var today = clock.Today;

        return new ReportsSummaryResponse
        {
            TotalReceived = rows.Count,
            Resolved = rows.Count(r => IsClosed(r.Status)),
            Outstanding = rows.Count(r => !IsClosed(r.Status)),
            OverdueFollowUps = rows.Count(r => IsOverdue(r, today)),
            ByCategory = CountByCategory(rows),
            ByStatus = CountByStatus(rows),
            MonthlyTrend = MonthlyTrend(rows, today)
        };
    }

    private async Task<IReadOnlyList<CaseStatsRow>> GetRowsAsync(CancellationToken cancellationToken)
    {
        currentUser.RequireStaff();
        return currentUser.TryGetCaseWardScope(out var ward) ? await cases.GetStatsAsync(ward, cancellationToken) : [];
    }

    private static bool IsClosed(CaseStatus status) => status is CaseStatus.Resolved or CaseStatus.Closed;

    private static bool IsOverdue(CaseStatsRow row, DateOnly today) =>
        !IsClosed(row.Status) && row.FollowUpDate is not null && row.FollowUpDate < today;

    private static List<CountItem> CountByStatus(IReadOnlyList<CaseStatsRow> rows) =>
        Enum.GetValues<CaseStatus>()
            .Select(s => new CountItem(EnumNames.ToKebab(s), CaseText.StatusLabel(s), rows.Count(r => r.Status == s)))
            .ToList();

    private static List<CountItem> CountByCategory(IReadOnlyList<CaseStatsRow> rows) =>
        Enum.GetValues<CaseCategory>()
            .Select(c => new CountItem(EnumNames.ToKebab(c), CaseText.CategoryLabel(c), rows.Count(r => r.Category == c)))
            .Where(i => i.Count > 0)
            .ToList();

    private List<MonthlyTrendPoint> MonthlyTrend(IReadOnlyList<CaseStatsRow> rows, DateOnly today)
    {
        var points = new List<MonthlyTrendPoint>();
        for (var i = TrendMonths - 1; i >= 0; i--)
        {
            var month = new DateOnly(today.Year, today.Month, 1).AddMonths(-i);
            points.Add(new MonthlyTrendPoint(
                month.ToString("MMM", SouthAfrica),
                rows.Count(r => SameMonth(r.CreatedDate, month)),
                rows.Count(r => r.ResolvedDate is { } resolved && SameMonth(resolved, month))));
        }
        return points;
    }

    private bool SameMonth(DateTime utc, DateOnly month)
    {
        var local = clock.ToLocal(utc);
        return local.Year == month.Year && local.Month == month.Month;
    }
}
