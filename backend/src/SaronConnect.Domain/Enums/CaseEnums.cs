namespace SaronConnect.Domain.Enums;

// Member names are serialised as kebab-case (e.g. WaterSanitation -> "water-sanitation")
// so they match the values used by the Angular application.

public enum CaseCategory
{
    WaterSanitation,
    RoadsPotholes,
    Electricity,
    WasteDumping,
    StormwaterDrainage,
    Streetlights,
    PublicSpaces,
    Infrastructure,
    Other
}

public enum CaseStatus
{
    Received,
    AwaitingReview,
    Acknowledged,
    Referred,
    MunicipalRefRecorded,
    InProgress,
    AwaitingMunicipalResponse,
    Resolved,
    Closed
}

public enum CasePriority
{
    Low,
    Medium,
    High,
    Urgent
}

public enum ContactMethod
{
    Phone,
    Whatsapp,
    Sms,
    Email
}

public enum CaseActivityType
{
    Created,
    Status,
    Note,
    Update,
    Reference,
    FollowUp,
    Assignment,
    Priority,
    Details
}
