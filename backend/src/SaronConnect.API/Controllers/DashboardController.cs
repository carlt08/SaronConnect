using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SaronConnect.API.Configuration;
using SaronConnect.Application.DTOs.Cases;
using SaronConnect.Application.DTOs.Dashboard;
using SaronConnect.Application.Interfaces.Services;

namespace SaronConnect.API.Controllers;

/// <summary>Figures calculated from the database. Councillors see figures for their ward only.</summary>
[ApiController]
[Route("api/dashboard")]
[Produces("application/json")]
[Authorize(Policy = Policies.Staff)]
public sealed class DashboardController(IDashboardService dashboard) : ControllerBase
{
    [HttpGet("summary")]
    public Task<DashboardSummaryResponse> Summary(CancellationToken cancellationToken) => dashboard.GetSummaryAsync(cancellationToken);

    [HttpGet("recent-cases")]
    public Task<IReadOnlyList<CaseSummaryResponse>> RecentCases([FromQuery] int take = 5, CancellationToken cancellationToken = default) =>
        dashboard.GetRecentCasesAsync(take, cancellationToken);

    [HttpGet("activity")]
    public Task<IReadOnlyList<ActivityFeedItem>> Activity([FromQuery] int take = 20, CancellationToken cancellationToken = default) =>
        dashboard.GetActivityAsync(take, cancellationToken);

    [HttpGet("reports")]
    public Task<ReportsSummaryResponse> Reports(CancellationToken cancellationToken) => dashboard.GetReportsAsync(cancellationToken);
}
