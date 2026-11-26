namespace SaronConnect.API.Configuration;

public static class Policies
{
    /// <summary>Administrators and councillors.</summary>
    public const string Staff = "Staff";
    public const string Administrator = "Administrator";
}

public static class RateLimitPolicies
{
    public const string CaseSubmission = "case-submission";
    public const string Tracking = "tracking";
    public const string Auth = "auth";
}

public static class CorsPolicies
{
    public const string Frontend = "frontend";
}

public sealed class RateLimitingOptions
{
    public const string SectionName = "RateLimiting";

    public int CaseSubmissionPermitLimit { get; set; } = 10;
    public int CaseSubmissionWindowMinutes { get; set; } = 60;
    public int TrackingPermitLimit { get; set; } = 30;
    public int TrackingWindowMinutes { get; set; } = 10;
    public int AuthPermitLimit { get; set; } = 10;
    public int AuthWindowMinutes { get; set; } = 5;
}

public static class Csrf
{
    /// <summary>Readable by JavaScript. Angular's HttpClient copies it into the request header automatically.</summary>
    public const string CookieName = "XSRF-TOKEN";
    public const string HeaderName = "X-XSRF-TOKEN";
}
