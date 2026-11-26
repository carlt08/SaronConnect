using SaronConnect.Application.Common;
using SaronConnect.Application.Interfaces.Services;
using SaronConnect.Domain.Entities;
using SaronConnect.Infrastructure.Persistence.Context;

namespace SaronConnect.Infrastructure.Services;

public sealed class AuditLogger(AppDbContext db, ICurrentUser currentUser, AppClock clock) : IAuditLogger
{
    public void Record(string action, string entityType, string entityId, string summary) =>
        db.AuditLogs.Add(new AuditLog(
            currentUser.UserId,
            currentUser.IsAuthenticated ? currentUser.DisplayName : "Anonymous",
            action,
            entityType,
            entityId,
            summary.Length > 500 ? summary[..500] : summary,
            clock.UtcNow));
}

/// <summary>
/// Placeholder until the municipality provides an integration. It never pretends a submission succeeded:
/// councillors refer cases manually and record the reference the municipality gives them.
/// </summary>
public sealed class ManualMunicipalReportingService : IMunicipalReportingService
{
    public bool SupportsAutomaticSubmission => false;

    public Task<MunicipalSubmissionResult> SubmitCaseAsync(Case caseEntity, CancellationToken cancellationToken) =>
        Task.FromResult(MunicipalSubmissionResult.NotSupported(
            "Automatic municipal submission is not available. Refer the case to the municipality manually and record the municipal reference number."));
}
