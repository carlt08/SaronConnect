namespace SaronConnect.Domain.Common;

public abstract class Entity
{
    // Version 7 GUIDs are time-ordered, which keeps database indexes compact.
    public Guid Id { get; protected set; } = Guid.CreateVersion7();
}
