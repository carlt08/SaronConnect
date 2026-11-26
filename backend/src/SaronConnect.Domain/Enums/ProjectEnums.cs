namespace SaronConnect.Domain.Enums;

public enum ProjectStatus
{
    Proposed,
    AwaitingApproval,
    AwaitingFunding,
    Approved,
    InProgress,
    Delayed,
    Completed
}

public enum ProjectCategory
{
    Roads,
    Water,
    CommunityFacilities,
    PublicSpaces,
    Lighting,
    Stormwater
}

public enum MilestoneStatus
{
    Planned,
    InProgress,
    Completed
}
