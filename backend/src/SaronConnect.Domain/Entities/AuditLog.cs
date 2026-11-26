using SaronConnect.Domain.Common;

namespace SaronConnect.Domain.Entities;

/// <summary>
/// Records important administrative and case-management actions.
/// Never store passwords, tokens or resident contact details in <see cref="Summary"/>.
/// </summary>
public class AuditLog : Entity
{
    private AuditLog()
    {
    }

    public AuditLog(string? userId, string userName, string action, string entityType, string entityId, string summary, DateTime timestamp)
    {
        UserId = userId;
        UserName = userName;
        Action = action;
        EntityType = entityType;
        EntityId = entityId;
        Summary = summary;
        Timestamp = timestamp;
    }

    public string? UserId { get; private set; }
    public string UserName { get; private set; } = string.Empty;
    public string Action { get; private set; } = string.Empty;
    public string EntityType { get; private set; } = string.Empty;
    public string EntityId { get; private set; } = string.Empty;
    public string Summary { get; private set; } = string.Empty;
    public DateTime Timestamp { get; private set; }
}
