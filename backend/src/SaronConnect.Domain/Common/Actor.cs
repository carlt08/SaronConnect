namespace SaronConnect.Domain.Common;

/// <summary>Who performed an action. The name is stored with history so it survives account changes.</summary>
public sealed record Actor(string? UserId, string Name)
{
    public static readonly Actor System = new(null, "SaronConnect");
}
