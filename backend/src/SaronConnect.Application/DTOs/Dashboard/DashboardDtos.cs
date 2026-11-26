using SaronConnect.Application.DTOs.Announcements;
using SaronConnect.Application.DTOs.Cases;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Application.DTOs.Dashboard;

// Shapes follow src/app/core/models/dashboard.model.ts.

public sealed record CountItem(string Key, string Label, int Count);

public sealed record MonthlyTrendPoint(string Label, int Received, int Resolved);

public sealed record FollowUpItem(Guid CaseId, string Reference, string Title, DateOnly Date, bool Overdue);

public sealed record ActivityFeedItem(Guid Id, CaseActivityType Type, string Text, string Actor, DateTime CreatedAt, Guid CaseId, string Reference);

public sealed record DashboardSummaryResponse
{
    public int TotalCases { get; init; }
    public int NewCases { get; init; }
    public int OpenCases { get; init; }
    public int OverdueFollowUps { get; init; }
    public int ResolvedCases { get; init; }
    public int ActiveProjects { get; init; }
    public IReadOnlyList<CountItem> ByStatus { get; init; } = [];
    public IReadOnlyList<CountItem> ByCategory { get; init; } = [];
    public IReadOnlyList<CaseSummaryResponse> RecentCases { get; init; } = [];
    public IReadOnlyList<ActivityFeedItem> LatestActivity { get; init; } = [];
    public IReadOnlyList<FollowUpItem> UpcomingFollowUps { get; init; } = [];
    public IReadOnlyList<AnnouncementResponse> RecentAnnouncements { get; init; } = [];
}

public sealed record ReportsSummaryResponse
{
    public int TotalReceived { get; init; }
    public int Resolved { get; init; }
    public int Outstanding { get; init; }
    public int OverdueFollowUps { get; init; }
    public IReadOnlyList<CountItem> ByCategory { get; init; } = [];
    public IReadOnlyList<CountItem> ByStatus { get; init; } = [];
    public IReadOnlyList<MonthlyTrendPoint> MonthlyTrend { get; init; } = [];
}
