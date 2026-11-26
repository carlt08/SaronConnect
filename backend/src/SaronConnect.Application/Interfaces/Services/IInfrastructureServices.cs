namespace SaronConnect.Application.Interfaces.Services;

/// <summary>Stores uploaded files outside the web root. Only a random storage key is kept in the database.</summary>
public interface IFileStorage
{
    Task<string> SaveAsync(byte[] content, string extension, CancellationToken cancellationToken);

    Task<Stream?> OpenReadAsync(string storageKey, CancellationToken cancellationToken);

    Task DeleteAsync(string storageKey, CancellationToken cancellationToken);
}

/// <summary>Adds an audit entry for the current user. The entry is saved with the next unit-of-work save.</summary>
public interface IAuditLogger
{
    void Record(string action, string entityType, string entityId, string summary);
}
