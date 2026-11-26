# Architecture

The SaronConnect API is a **modular monolith**: one deployable ASP.NET Core application, split into four projects with strict dependency rules. There are no microservices, message buses or generic repositories. Each layer only does its own job.

```mermaid
flowchart LR
    Angular["Angular app<br/>(Demo or API mode)"] -->|HTTPS /api, cookie + X-XSRF-TOKEN| API
    subgraph Backend
      API["SaronConnect.API<br/>controllers · filters · middleware · security"]
      App["SaronConnect.Application<br/>services · DTOs · validators · interfaces"]
      Dom["SaronConnect.Domain<br/>entities · enums · business rules"]
      Inf["SaronConnect.Infrastructure<br/>EF Core · repositories · Identity · file storage"]
    end
    API --> App
    API --> Inf
    App --> Dom
    Inf --> App
    Inf --> DB[("SQLite / PostgreSQL")]
    Inf --> Files[("Upload folder")]
```

Each arrow means "references". **Domain references nothing.** **Application references only Domain.** Infrastructure implements the interfaces declared in Application. API wires everything together and handles HTTP.

## Layers

### Domain (`SaronConnect.Domain`)

- Entities: `Case` (with `CaseUpdate`, `CaseNote`, `CaseActivity` and `CaseAttachment`), `Project` (with `ProjectMilestone` and `ProjectUpdate`), `Announcement`, `AuditLog` and `SiteSettings`.
- Enums and `CaseText`, the resident-facing wording (status labels, default public messages).
- **Business rules live on the entities.** For example, `Case.ChangeStatus` refuses "Municipal Reference Recorded" when no municipal reference has been recorded. `Case.RecordMunicipalReference` validates the format and advances early statuses. `Case.Submit` creates the first public update and activity entry.
- Entities expose read-only collections and private setters, so every change goes through a method that keeps the rules.
- The Domain project has no dependency on EF Core or ASP.NET Core.

### Application (`SaronConnect.Application`)

- **Service interfaces and implementations:** `ICaseService`/`CaseService`, `IProjectService`, `IAnnouncementService`, `IDashboardService` and `ISettingsService`. Services load entities through repositories, call domain methods, record audit entries and save through `IUnitOfWork`.
- **Permission checks:** `ICurrentUser` and `CurrentUserGuards` (`RequireStaff`, `RequireAdministrator`, `TryGetCaseWardScope`). Controllers also apply policies, so the rules are checked twice.
- **Repository interfaces** (`ICaseRepository` and others) and **infrastructure interfaces** (`IFileStorage`, `IAuditLogger`, `IMunicipalReportingService`, `IAuthService`, `IUserService`).
- **DTOs** (requests and responses), **validators** (FluentValidation) and **mappings** (entity to DTO).
- Exceptions with a meaning (`NotFoundException`, `ForbiddenException`, `OperationNotAllowedException` and others), which the API turns into Problem Details.

### Infrastructure (`SaronConnect.Infrastructure`)

- `AppDbContext` (EF Core and Identity), with one small derived context per provider (`SqliteAppDbContext`, `PostgresAppDbContext`) so each provider keeps its own migrations.
- Entity configurations (`Persistence/Configurations`), repositories and migrations.
- Identity: `ApplicationUser`, `IdentityAuthService` (sign-in, registration, password reset) and `IdentityUserService` (user administration). These live here because they wrap ASP.NET Core Identity's `UserManager` and `SignInManager`.
- `LocalFileStorage` (uploads saved under random names outside the web root), `AuditLogger` and `ManualMunicipalReportingService`.
- `DependencyInjection.AddInfrastructure`, the only place that picks the database provider.

### API (`SaronConnect.API`)

- Thin controllers: each action calls one service method and returns the result.
- `Filters/ValidationFilter` runs the FluentValidation validator for each request body.
- `Filters/AntiforgeryValidationFilter` enforces CSRF tokens on every state-changing request.
- `Middleware/ApiExceptionHandler` and `ApiExceptionFilter` turn exceptions into RFC 7807 Problem Details. Clients never see stack traces.
- `Middleware/SecurityHeadersMiddleware` adds `nosniff`, `X-Frame-Options`, the Content Security Policy for `/api`, and `Cache-Control: no-store`.
- `Extensions/ServiceCollectionExtensions` configures the cookie, policies, CORS, rate limiting and JSON. Enums are serialised as kebab-case strings, for example `in-progress`.

## How a request flows

`PATCH /api/cases/{id}/status`:

1. Authentication middleware reads the HttpOnly cookie. The security stamp is checked on every request, so a disabled user is signed out straight away.
2. The `Staff` authorisation policy runs, then the antiforgery filter checks `X-XSRF-TOKEN`.
3. `ValidationFilter` validates `ChangeCaseStatusRequest`.
4. `CasesController.ChangeStatus` calls `ICaseService.ChangeStatusAsync`.
5. `CaseService` checks the user is staff and that the case is in their ward, calls `Case.ChangeStatus` (the domain rule), records an audit entry and saves once through `IUnitOfWork`.
6. The response is a `CaseResponse` DTO. EF entities are never returned.

## Design decisions

| Decision | Reason |
| --- | --- |
| Rules on entities, orchestration in services | Rules can be unit-tested without a database. Services stay short. |
| One repository per aggregate, no generic repository | Each query is named and readable. Nothing hides EF behind a leaky abstraction. |
| Identity services in Infrastructure | `UserManager` and `SignInManager` are framework types. The Application layer only sees `IAuthService` and `IUserService`. |
| A derived `DbContext` per provider | SQLite and PostgreSQL need different migration SQL. Each context keeps its own migration history. |
| Exceptions for "not found" and "forbidden" | One place (the exception filter) maps them to HTTP status codes. Services read naturally. |
| Cases from another ward return 404, not 403 | This does not reveal that a case exists. |
| Enums stored as text | The data is readable, and enum members can be reordered safely. |
| Guid v7 keys generated in code | Ids are time-ordered, so indexes stay compact, and EF knows that new child rows are inserts. |

## Where to add new features

| You want to… | Add or change |
| --- | --- |
| Add a business rule to cases | A method on `Case` (Domain), then call it from `CaseService`. Add a unit test in `tests/SaronConnect.UnitTests`. |
| Add a field | The entity property, its configuration in `Persistence/Configurations`, the DTO and mapping, the validator, and a migration for **each** provider (see [database.md](database.md)). |
| Add an endpoint | A request/response DTO and validator (Application), the service method, and a controller action with the right `[Authorize]` policy. |
| Add a new feature area | A Domain entity, an Application interface, service, DTOs and validators, an Infrastructure repository and configuration, then an API controller. Register the services in the two `DependencyInjection` classes. |
| Integrate with the municipality | Implement `IMunicipalReportingService` in Infrastructure and register it instead of `ManualMunicipalReportingService`. |
| Add another message type or channel | Compose it in `CaseMessageComposer` (Application), add an `IMessageSender` in `Infrastructure/Notifications`, and register it in `AddNotifications`. |

## The Angular side

The Angular app depends on abstract services (`CaseService`, `ProjectService`, `AnnouncementService`, `SettingsService`, `DashboardService`, `NotificationService` and `AuthService`). `src/app/core/data-services.providers.ts` provides the `Demo*` or `Api*` implementation according to `environment.dataMode`. The API implementations live in `src/app/core/services/api/`. They call the endpoints described in [api-endpoints.md](api-endpoints.md) and map the responses to the Angular models.
