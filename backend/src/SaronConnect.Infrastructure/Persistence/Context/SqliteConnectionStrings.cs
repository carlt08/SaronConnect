using Microsoft.Data.Sqlite;

namespace SaronConnect.Infrastructure.Persistence.Context;

internal static class SqliteConnectionStrings
{
    /// <summary>
    /// Makes a relative "Data Source" relative to the API's content root (not the shell's current folder)
    /// and creates the folder, so the database always ends up in the same place.
    /// </summary>
    public static string Resolve(string connectionString, string contentRoot)
    {
        var builder = new SqliteConnectionStringBuilder(connectionString);
        if (builder.Mode == SqliteOpenMode.Memory || builder.DataSource is "" or ":memory:")
        {
            return connectionString;
        }

        if (!Path.IsPathRooted(builder.DataSource))
        {
            builder.DataSource = Path.GetFullPath(Path.Combine(contentRoot, builder.DataSource));
        }
        Directory.CreateDirectory(Path.GetDirectoryName(builder.DataSource)!);
        return builder.ToString();
    }
}
