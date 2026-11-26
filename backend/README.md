# SaronConnect API

ASP.NET Core Web API for the SaronConnect Angular app. It stores community reports (cases), resident-facing updates, internal notes, municipal references, development projects, announcements, users and settings. It runs on **.NET 9**, uses **SQLite** by default, and can be switched to **PostgreSQL** in configuration.

> **Support status:** .NET 9 is a Standard Term Support (STS) release, not LTS. Microsoft's support for it ends on 10 November 2026. Plan to move to .NET 10 (LTS). In most cases you change `TargetFramework` to `net10.0`, update the `Microsoft.*` and `Npgsql` packages to 10.x, and update `global.json`.

Further reading:

- [docs/architecture.md](docs/architecture.md): the layers, how they depend on each other, and where new code goes.
- [docs/database.md](docs/database.md): the entities, migrations, and SQLite and PostgreSQL.
- [docs/authentication.md](docs/authentication.md): the roles, cookies and CSRF, resident ownership, and policies.
- [docs/api-endpoints.md](docs/api-endpoints.md): every endpoint, with its permissions and payloads.

## Technology

| Concern | Choice |
| --- | --- |
| Runtime | .NET 9 (SDK pinned in `global.json`) |
| Web | ASP.NET Core controllers, Problem Details, built-in rate limiting |
| Data | EF Core 9, SQLite (default) or PostgreSQL (Npgsql), code-first migrations |
| Identity | ASP.NET Core Identity, HttpOnly cookie, antiforgery (CSRF) tokens |
| Validation | FluentValidation |
| API docs | OpenAPI (`Microsoft.AspNetCore.OpenApi`) and Swagger UI |
| Tests | xUnit, `WebApplicationFactory` |

## Project structure

```text
backend/
├── SaronConnect.sln
├── global.json                       pins the .NET 9 SDK
├── .config/dotnet-tools.json         dotnet-ef 9 as a local tool
├── src/
│   ├── SaronConnect.Domain/          entities, enums, business rules (no framework dependencies)
│   ├── SaronConnect.Application/     services, DTOs, validators, mappings, repository and service interfaces
│   ├── SaronConnect.Infrastructure/  EF Core, repositories, migrations, Identity, file storage
│   └── SaronConnect.API/             controllers, middleware, filters, security configuration, Program.cs
├── tests/
│   ├── SaronConnect.UnitTests/       domain and application rules (fakes, no database)
│   └── SaronConnect.IntegrationTests/ the real API against a temporary SQLite database
└── docs/
```

## Prerequisites

- The .NET 9 SDK (9.0.3xx). Check with `dotnet --list-sdks`.
- A trusted HTTPS development certificate. Run `dotnet dev-certs https --trust` once.
- Node.js and npm, to run the Angular app.

## Run the API

```powershell
cd backend
dotnet tool restore                        # installs dotnet-ef 9 locally

# One-time: create the first administrator (stored in user secrets, outside the repository)
dotnet user-secrets --project src/SaronConnect.API set "InitialAdmin:Email" "you@example.org"
dotnet user-secrets --project src/SaronConnect.API set "InitialAdmin:Password" "A-Strong-Passw0rd"

dotnet run --project src/SaronConnect.API
```

The API listens on `https://localhost:7001`. In Development:

- Pending migrations are applied at startup (`Database:ApplyMigrationsOnStartup` is `true` in `appsettings.Development.json`).
- The SQLite database is created at `src/SaronConnect.API/App_Data/saronconnect.db`.
- Swagger UI is available at <https://localhost:7001/swagger>.
- The health check is at <https://localhost:7001/api/health>.

### The initial administrator

On startup the API makes sure the three roles exist. If **no administrator exists** and both `InitialAdmin:Email` and `InitialAdmin:Password` are set, it creates that administrator. If an administrator already exists, the settings are ignored, so remove the password from your secrets once the account has been created. There is no public way to register an administrator.

In production, provide the same values as environment variables (`InitialAdmin__Email`, `InitialAdmin__Password`) for the first start only.

## Configure SQLite

`appsettings.json`:

```json
"Database": {
  "Provider": "Sqlite",
  "ConnectionString": "Data Source=App_Data/saronconnect.db",
  "ApplyMigrationsOnStartup": false
}
```

A relative `Data Source` is resolved against the API project folder, and the folder is created if it is missing.

## Apply migrations

```powershell
cd backend
# SQLite
dotnet ef database update --project src/SaronConnect.Infrastructure --startup-project src/SaronConnect.API --context SqliteAppDbContext
```

Adding migrations, and the PostgreSQL commands, are covered in [docs/database.md](docs/database.md). The API never deletes or recreates a database, and it does not use `EnsureCreated()`.

## Try the endpoints in Swagger

1. Open <https://localhost:7001/swagger>.
2. Run `GET /api/auth/csrf-token`. Swagger UI then copies the `XSRF-TOKEN` cookie into the `X-XSRF-TOKEN` header automatically.
3. Run `POST /api/auth/login` with your administrator's email and password.
4. Run `GET /api/auth/csrf-token` again, because the token is tied to the signed-in user.
5. Call any endpoint, for example `GET /api/dashboard/summary`.

To create a councillor, call `POST /api/users` with `"role": "Councillor"` and `"ward": "Saron"`. The ward must match `Cases:Ward`, because councillors only see cases from their own ward.

## Connect the Angular app (API mode)

The Angular app has two data modes. They are chosen at build time and cannot be switched from the browser.

| Command (repository root) | Mode | Notes |
| --- | --- | --- |
| `npm start` | demo | Sample data in browser storage. No API calls. |
| `npm run start:api` | api | Proxies `/api` to `https://localhost:7001` (`proxy.conf.json`). |
| `npm run build` | demo | Production build of the demonstration. |
| `npm run build:api` | api | Production build for the real system. |

The mode is set in `src/environments/environment*.ts` (`dataMode: 'demo' | 'api'`) and read in one place, `src/app/core/config/app-mode.config.ts`. `src/app/core/data-services.providers.ts` then provides either the `Demo*Service` or the `Api*Service` implementation of each abstract service (`CaseService`, `ProjectService`, `AnnouncementService`, `SettingsService`, `DashboardService`, `NotificationService`, `AuthService`). Components only depend on the abstract services, so they do not change between modes.

**Why `apiBaseUrl` is `/api` and not `https://localhost:7001/api`:** the authentication cookie is `HttpOnly` with `SameSite=Strict`, and Angular only adds the CSRF header to same-origin requests. Serving the app and the API from one origin is what makes cookie authentication and CSRF protection work. In development the Angular dev server's proxy provides that single origin. In production, put both behind one host, for example a reverse proxy that routes `/api` to the API. If they must be on different sites, read the alternative in [docs/authentication.md](docs/authentication.md) before changing anything.

## Run the tests

```powershell
cd backend
dotnet test
```

The integration tests start the real API against a temporary SQLite database, create it through the migrations, and delete it afterwards. They never touch your development database.

## Configuration reference

| Key | Default | Purpose |
| --- | --- | --- |
| `Database:Provider` | `Sqlite` | `Sqlite` or `PostgreSQL`. |
| `Database:ConnectionString` | `Data Source=App_Data/saronconnect.db` | Keep production connection strings in environment variables or a secret store. |
| `Database:ApplyMigrationsOnStartup` | `false` (`true` in Development) | Applies pending migrations at startup. Never drops data. |
| `InitialAdmin:Email` / `Password` / `FullName` | not set | Creates the first administrator once (see above). |
| `Auth:AllowResidentRegistration` | `true` | Allows residents to create their own accounts. |
| `Cases:AllowAnonymousReports` | `true` | Allows residents to report without an account. |
| `Cases:Ward` | `Saron` | The ward given to new cases. Councillors need the same ward. |
| `Cases:ConsentVersion` | `2026-01` | Stored with each case as evidence of which privacy notice was accepted. |
| `FileUploads:StoragePath` | `App_Data/uploads` | Upload folder. Must be outside any web root. |
| `FileUploads:MaxFilesPerCase` / `MaxFileBytes` | `3` / `2097152` | Upload limits. |
| `Region:TimeZone` | `Africa/Johannesburg` | Decides what "today" means for follow-up and expiry dates. |
| `Cors:AllowedOrigins` | `[]` (`http://localhost:4200` in Development) | Only needed if the browser calls the API cross-origin. |
| `RateLimiting:*` | see `appsettings.json` | Per-IP limits for case submission, tracking and sign-in. |
| `ReverseProxy:Enabled` | `false` | Trusts `X-Forwarded-*` headers. Enable this only behind your own proxy. |
| `Swagger:Enabled` | `false` (`true` in Development) | Serves OpenAPI and Swagger UI. |
| `Notifications:PublicSiteUrl` | `https://saronconnect.example` | Used for tracking and dashboard links in messages. |
| `Notifications:Email:*` | off (Pickup in Development) | See [Email and WhatsApp notifications](#email-and-whatsapp-notifications). |
| `Notifications:WhatsApp:*` | off | See [Email and WhatsApp notifications](#email-and-whatsapp-notifications). |

## Email and WhatsApp notifications

| Who | When | Channel |
| --- | --- | --- |
| Resident | The request is received, and every resident-facing update (status change, published update, municipal reference recorded) | Only the method the resident chose on the form: **email** or **WhatsApp**. People who chose phone or SMS are contacted directly by the ward office. |
| Councillor's office | A new request arrives (if "Notify me when a new request arrives" is on in Settings) | Email to the contact email on the councillor profile. It contains no resident contact details. |

Internal notes never trigger a message. Messages are written to an **outbox** table in the same database transaction as the change. A background worker then sends them and retries failures after 3, 9, 27 and 81 minutes, giving up after 5 attempts. A mail outage never blocks or loses a case update. Run a single API instance, otherwise two instances could send the same message.

### Email (free)

Email uses SMTP through [MailKit](https://github.com/jstedfast/MailKit), which is free and open source.

- **Development:** `Mode: "Pickup"` (the default in `appsettings.Development.json`) writes each email as a `.eml` file to `src/SaronConnect.API/App_Data/mail`. You can open the files in any mail program. No account is needed.
- **Production:** use any SMTP provider. Free tiers suitable for one ward office include Brevo (about 300 emails a day) and Mailjet (about 200 a day). A Gmail or Outlook account with an app password also works for low volumes. Check each provider's current limits and terms.

```powershell
dotnet user-secrets --project src/SaronConnect.API set "Notifications:Email:Enabled" "true"
dotnet user-secrets --project src/SaronConnect.API set "Notifications:Email:Mode" "Smtp"
dotnet user-secrets --project src/SaronConnect.API set "Notifications:Email:Host" "smtp-relay.brevo.com"
dotnet user-secrets --project src/SaronConnect.API set "Notifications:Email:Port" "587"
dotnet user-secrets --project src/SaronConnect.API set "Notifications:Email:Username" "<smtp login>"
dotnet user-secrets --project src/SaronConnect.API set "Notifications:Email:Password" "<smtp key>"
dotnet user-secrets --project src/SaronConnect.API set "Notifications:Email:FromAddress" "noreply@your-verified-domain"
```

In production, set the same keys as environment variables, for example `Notifications__Email__Password`.

### WhatsApp

There are two options.

1. **Click-to-chat (free, available now).** The case page in the dashboard shows **Message on WhatsApp** next to the resident's number. It opens WhatsApp (web or phone) with the latest update already typed in, and the staff member presses send. No account, API or cost is involved.
2. **Automatic messages through Meta's WhatsApp Cloud API (optional).** These are sent without anyone pressing send:
   - Create a Meta developer app with WhatsApp. Meta provides a **free test number** that can message up to 5 verified phone numbers, which is enough to try the feature.
   - Create a message template named `saronconnect_case_update` (Utility category) with two body variables. For example: `Update on your SaronConnect request {{1}}: {{2}}`. Wait for Meta to approve it.
   - Configure `Notifications:WhatsApp:Enabled`, `PhoneNumberId` and `AccessToken` (as a secret), and optionally `TemplateName`, `LanguageCode` and `ApiVersion`.
   - **Cost:** for a real number, Meta charges per template message that a business starts. Messages sent while the resident has an open conversation with you may be free. Pricing changes, so check Meta's current WhatsApp pricing for South Africa before you switch it on.

SMS has no free option, so it is not implemented.

## Prepare for PostgreSQL

1. Generate or update the PostgreSQL migrations (see [docs/database.md](docs/database.md)). An initial set already exists in `Persistence/Migrations/PostgreSql`.
2. Set `Database:Provider` to `PostgreSQL` and set `Database:ConnectionString`, for example `Host=...;Database=saronconnect;Username=...;Password=...`, from a secret.
3. Apply the migrations with `--context PostgresAppDbContext`.
4. Move existing data from SQLite if you need it. No automatic data copy is provided.

## Known limitations

- Password reset tokens are not emailed yet, because there is no reset page in the Angular app. In Development they are written to the log. Overdue follow-up reminders and the weekly summary email are not sent yet.
- SeeClickFix is redirect-only by design. Residents who report directly are sent to the official site. Councillors refer cases manually and record the reference number the municipality gives them.
- Uploaded photos are validated by content type and size, but they are not scanned for malware.
- All reports go to one place: the staff case list. Residents do not have a "my reports" page; they follow a request with its reference and phone number on the tracking page. The Angular app has no user-administration screens; use Swagger.
- Each user has exactly one role.
