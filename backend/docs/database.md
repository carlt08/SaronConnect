# Database

## Entities and relationships

```mermaid
erDiagram
    AspNetUsers ||--o{ Cases : "ResidentId (owner, optional)"
    AspNetUsers ||--o{ Cases : "AssignedCouncillorId (optional)"
    Cases ||--o{ CaseUpdates : "resident-facing updates"
    Cases ||--o{ CaseNotes : "internal notes"
    Cases ||--o{ CaseActivities : "activity timeline"
    Cases ||--o{ CaseAttachments : "photo metadata"
    Projects ||--o{ ProjectMilestones : ""
    Projects ||--o{ ProjectUpdates : ""
```

`Announcements`, `AuditLogs` and `SiteSettings` stand alone. The ASP.NET Core Identity tables (`AspNetUsers`, `AspNetRoles`, `AspNetUserRoles` and others) hold accounts and roles.

| Table | Purpose | Notes |
| --- | --- | --- |
| `Cases` | Community issues and requests for councillor assistance | `ReferenceNumber` (SC-YYYY-NNNN) is unique. `MunicipalReferenceNumber` is a separate, optional field. `ResidentId` is null for anonymous reports. Contact details and consent (`ConsentGivenDate`, `ConsentVersion`) are stored on the case. `Ward` limits which councillors can see it. |
| `CaseUpdates` | Resident-facing timeline | `IsPublic` is true for all current updates. Public endpoints filter on it. |
| `CaseNotes` | Internal notes | Never mapped into a resident-facing DTO. |
| `CaseActivities` | What happened and who did it | Shown to staff only. |
| `CaseAttachments` | Photo metadata | The file itself is in `FileUploads:StoragePath` under a random `StorageKey`, never in the database. |
| `Projects`, `ProjectMilestones`, `ProjectUpdates` | Development projects | `ProgressPercentage` is 0–100. Milestones have a status (`Planned`, `InProgress`, `Completed`) and a completed date. |
| `Announcements` | Community notices | Public only when `IsPublished` is true and `ExpiryDate` is empty or not yet passed. |
| `AuditLogs` | Important actions and access to resident details | Has no foreign key to users, so the history survives if an account is deleted. No passwords, tokens or contact details are stored. |
| `SiteSettings` | One row: the reporting URL, the assistance switch and the councillor's public profile | Created by the initial migration with placeholder values. |
| `OutboundMessages` | Outbox of email and WhatsApp messages | Written in the same transaction as the case change. Has status (`Pending`, `Sent`, `Failed`), attempt count and next attempt time. It contains recipients' contact details, so include it in your retention policy. There is no foreign key to `Cases`. |

Conventions:

- Keys are `Guid` (version 7, time-ordered) and are generated in code.
- Every `DateTime` is stored and returned in **UTC**. Date-only values (follow-up, start, expiry) use `DateOnly`.
- Enums are stored as text, for example `MunicipalRefRecorded`.
- Deleting a case deletes its updates, notes, activity and attachment rows (cascade), and the API then deletes the files. Deleting a user only clears `ResidentId` and `AssignedCouncillorId` on cases.

## Migrations

There are **two migration sets**, because SQLite and PostgreSQL generate different SQL:

| Provider | Context | Folder |
| --- | --- | --- |
| SQLite | `SqliteAppDbContext` | `src/SaronConnect.Infrastructure/Persistence/Migrations/Sqlite` |
| PostgreSQL | `PostgresAppDbContext` | `src/SaronConnect.Infrastructure/Persistence/Migrations/PostgreSql` |

Run all commands from `backend/` after `dotnet tool restore`.

### Add a migration (after changing an entity or a configuration)

Create it for **both** providers with the same name:

```powershell
dotnet ef migrations add AddCaseWard --project src/SaronConnect.Infrastructure --startup-project src/SaronConnect.API `
  --context SqliteAppDbContext --output-dir Persistence/Migrations/Sqlite

dotnet ef migrations add AddCaseWard --project src/SaronConnect.Infrastructure --startup-project src/SaronConnect.API `
  --context PostgresAppDbContext --output-dir Persistence/Migrations/PostgreSql
```

Creating a migration does not connect to a database: the design-time factories in `Persistence/Context/DesignTime.cs` use placeholder connection strings. Read the generated code before you commit it, and look for anything that drops columns or tables.

### Update the database

```powershell
# SQLite (uses Database:ConnectionString from the API's configuration)
dotnet ef database update --project src/SaronConnect.Infrastructure --startup-project src/SaronConnect.API --context SqliteAppDbContext

# PostgreSQL
dotnet ef database update --project src/SaronConnect.Infrastructure --startup-project src/SaronConnect.API --context PostgresAppDbContext `
  --connection "Host=...;Database=saronconnect;Username=...;Password=..."
```

You can also set `Database:ApplyMigrationsOnStartup` to `true`, which is the default in Development. The API then applies pending migrations when it starts. It never drops or recreates a database, and it never calls `EnsureCreated()`. If migrations are pending and automatic migration is off, the API logs a warning and skips seeding.

For production, a reviewed SQL script is safer:

```powershell
dotnet ef migrations script --idempotent --project src/SaronConnect.Infrastructure --startup-project src/SaronConnect.API --context PostgresAppDbContext -o migrate.sql
```

### Remove the last migration (only if it has not been applied anywhere)

```powershell
dotnet ef migrations remove --project src/SaronConnect.Infrastructure --startup-project src/SaronConnect.API --context SqliteAppDbContext
```

## Switching between SQLite and PostgreSQL

The provider is chosen in one place, `Infrastructure/DependencyInjection.cs`, from configuration:

```json
"Database": {
  "Provider": "PostgreSQL",
  "ConnectionString": "Host=db.example;Database=saronconnect;Username=saron;Password=<from secret store>"
}
```

No other code changes. Services, controllers and repositories use provider-neutral EF Core LINQ only. There are no raw SQL queries.

Steps to move a running system to PostgreSQL:

1. Create an empty PostgreSQL database and a user with rights to create tables.
2. Apply the PostgreSQL migrations (see above).
3. Copy the data. EF Core does not do this automatically. For a small installation the simplest route is to export each SQLite table to CSV and import it in dependency order: `AspNetRoles`, `AspNetUsers`, `AspNetUserRoles`, `SiteSettings`, `Cases`, the case child tables, `Projects` and their children, `Announcements`, `AuditLogs`. Copy the upload folder as well.
4. Change the configuration and restart the API.

### Differences to be aware of

| Topic | SQLite | PostgreSQL |
| --- | --- | --- |
| Date/time | Stored as text. The model converts values back to UTC. | `timestamp with time zone`. Values must be UTC, which the API ensures. |
| Text comparison | Case-sensitive by default. The repositories compare in lower case. | Case-sensitive. Same queries, same behaviour. |
| Concurrent writers | One writer at a time. Fine for one ward office. | Designed for many concurrent users. |
| Unique-violation detection | `SqliteException` with extended code 2067 | `PostgresException` with SQL state `23505`. Both are mapped to `UniqueConstraintException` (used when two cases are submitted at the same moment). |
| Migrations | Its own set | Its own set |
| Backups | Copy the `.db` file while the API is stopped, or use `sqlite3 .backup` | `pg_dump` |

## Seeding

- The initial migration creates the `SiteSettings` row with placeholder contact details.
- At startup, roles are created and the first administrator is created **only** when no administrator exists and `InitialAdmin:*` is configured (see the [README](../README.md)).
- There is no sample data in API mode. The Angular demo data remains available in Demo mode.
