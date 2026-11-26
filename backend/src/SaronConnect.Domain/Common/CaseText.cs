using SaronConnect.Domain.Enums;

namespace SaronConnect.Domain.Common;

/// <summary>Resident-facing wording, kept in one place so the API and reports use the same text as the Angular app.</summary>
public static class CaseText
{
    public const string ReceivedMessage =
        "Your request has been received by SaronConnect. This is not an official municipal service ticket.";

    public static string StatusLabel(CaseStatus status) => status switch
    {
        CaseStatus.Received => "Received by SaronConnect",
        CaseStatus.AwaitingReview => "Awaiting Review",
        CaseStatus.Acknowledged => "Acknowledged",
        CaseStatus.Referred => "Referred to Municipality",
        CaseStatus.MunicipalRefRecorded => "Municipal Reference Recorded",
        CaseStatus.InProgress => "In Progress",
        CaseStatus.AwaitingMunicipalResponse => "Awaiting Municipal Response",
        CaseStatus.Resolved => "Resolved",
        CaseStatus.Closed => "Closed",
        _ => status.ToString()
    };

    public static string CategoryLabel(CaseCategory category) => category switch
    {
        CaseCategory.WaterSanitation => "Water and Sanitation",
        CaseCategory.RoadsPotholes => "Roads and Potholes",
        CaseCategory.Electricity => "Electricity",
        CaseCategory.WasteDumping => "Waste and Illegal Dumping",
        CaseCategory.StormwaterDrainage => "Stormwater and Drainage",
        CaseCategory.Streetlights => "Streetlights",
        CaseCategory.PublicSpaces => "Public Spaces",
        CaseCategory.Infrastructure => "Infrastructure",
        CaseCategory.Other => "Other",
        _ => category.ToString()
    };

    public static string DefaultPublicMessage(CaseStatus status, string? municipalReference) => status switch
    {
        CaseStatus.Received => "Your request has been received by SaronConnect.",
        CaseStatus.AwaitingReview => "Your request is waiting to be reviewed by the councillor\u2019s office.",
        CaseStatus.Acknowledged => "The councillor\u2019s office has reviewed and acknowledged your request.",
        CaseStatus.Referred => "Your request has been referred to the municipality for action.",
        CaseStatus.MunicipalRefRecorded when municipalReference is not null =>
            $"A municipal reference number has been recorded: {municipalReference}.",
        CaseStatus.MunicipalRefRecorded => "A municipal reference number has been recorded for this matter.",
        CaseStatus.InProgress => "Work on this matter is in progress.",
        CaseStatus.AwaitingMunicipalResponse => "We are waiting for a response from the municipality.",
        CaseStatus.Resolved => "This matter has been marked as resolved.",
        CaseStatus.Closed => "This request has been closed.",
        _ => string.Empty
    };

    public static string AssistanceStatus(CaseStatus status) => status switch
    {
        CaseStatus.Received or CaseStatus.AwaitingReview => "Requested - waiting for the councillor\u2019s office to review",
        CaseStatus.Resolved or CaseStatus.Closed => "Assistance completed",
        _ => "Councillor is following up"
    };
}
