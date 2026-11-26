using SaronConnect.Domain.Entities;

namespace SaronConnect.Application.Interfaces.Services;

public sealed record MunicipalSubmissionResult(bool Submitted, string? MunicipalReference, string Message)
{
    public static MunicipalSubmissionResult NotSupported(string message) => new(false, null, message);
}

/// <summary>
/// Extension point for a future integration with the municipality (for example SeeClickFix).
/// No integration exists yet: councillors refer cases manually and record the reference the municipality gives them.
/// Implementations must never report a submission as successful unless the municipality confirmed it.
/// </summary>
public interface IMunicipalReportingService
{
    bool SupportsAutomaticSubmission { get; }

    Task<MunicipalSubmissionResult> SubmitCaseAsync(Case caseEntity, CancellationToken cancellationToken);
}
