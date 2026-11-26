# Architecture

SaronConnect is a standalone-component Angular 20 application with lazy-loaded feature routes. State lives in signals; persistence is behind a small service layer so the demo storage can be replaced by an HTTP API without rewriting components.

## Folder structure

```
src/app/
  core/
    config/      saron.config.ts (app settings), images.config.ts, labels.config.ts (statuses, categories, tones)
    data/        demo-seed.ts (seed builders), discover.data.ts (static Saron content)
    guards/      adminGuard, assistanceGuard, route resolvers that load API data
    models/      typed interfaces (Case, Project, Announcement, ...)
    services/    abstract data services, plus demo/ and api/ implementations
    data-services.providers.ts  picks the demo or API implementations
  shared/
    components/  icon, logo, badge, progress-bar, safe-image, charts, pagination, toast, confirm dialog, cards
    pipes/       relativeTime, fileSize
    utilities/   dates, csv, image (validate/downscale), case-helpers, ids
  layout/        public-shell, admin-shell
  features/      home, discover, community, municipal-services, reporting, tracking,
                 development, announcements, contact, privacy, not-found, admin/*
src/assets/images/  placeholder SVGs, grouped by purpose
src/environments/   dataMode ('demo' | 'api') and apiBaseUrl per build configuration
src/styles/         design tokens, base, layout, shared component styles
```

## Layers and service boundaries

```
Components (pages, shells)
   |  read signals, call methods
Abstract services: CaseService, ProjectService, AnnouncementService, DashboardService,
                   NotificationService, SettingsService, AuthService  (+ MunicipalReportingService)
   |                                   |
Demo* implementations                  Api* implementations (services/api/)
   |                                   |
DemoDataService -> StorageService      HttpClient -> /api (ASP.NET Core, see backend/)
```

- **Components never access storage or HTTP.** They use the abstract services, which are provided by `provideDataServices()` according to `environment.dataMode`.
- **DemoDataService** seeds on first launch, persists every change and resets to seed. It is only created in demo mode.
- **DemoCaseService** owns the demo case rules. **ApiCaseService** applies the same client-side checks for instant feedback, but the API enforces every rule again, and it is the authority.
- **MunicipalReportingService** is deliberately separate from case management. It only exposes the configured SeeClickFix URL and emergency details. It never creates a case and never claims a municipal ticket exists.
- **DashboardService** derives KPIs, charts, reports and CSV export from case/project/announcement signals.
- **Toast and Confirm services** drive host components in the root `App` component.

## Key design decisions

- **Signals for reads.** Lists are exposed as readonly signals so public pages and the dashboard update instantly and consistently.
- **Observables where latency matters.** `CaseService.submit()` and `CaseService.track()` return Observables with a short delay to demonstrate loading states and match the shape of future HTTP calls.
- **Public/private separation by type.** The tracking page only receives `PublicCaseView` (no resident details, no notes, no activity log). Internal `CaseNote`s are never part of that type.
- **A municipal reference is only shown when recorded.** Setting the status "Municipal Reference Recorded" is blocked until the councillor has entered a reference.
- **Councillor assistance switch.** `assistanceGuard` redirects to `/report/unavailable` when disabled; `CaseService.submit()` also refuses to accept requests, so nothing is silently accepted.
- **Route order.** The `admin` route is declared before the public shell route so the public `**` wildcard does not capture it.
- **No external UI dependencies.** Icons are inline SVG, charts are SVG/CSS, dialogs use native `<dialog>`.
- **Accessibility.** Skip link, labelled controls, `aria-live` regions, visible focus, native dialog focus trapping, `prefers-reduced-motion` support and 44px touch targets.
- **Mobile-first.** Public site has a bottom action bar on phones; admin uses an off-canvas drawer; tables stack into labelled rows on small screens.

## Routing

`app.routes.ts` lazy-loads every page with `loadComponent`, and the admin area with `loadChildren` (`features/admin/admin.routes.ts`). Route params are bound to component inputs (`withComponentInputBinding`).

## Demo and API implementations

- Mutations keep the same component-facing signatures in both modes. In API mode they send the request, then replace the cached record with the server's version. If the server refuses, a toast explains why and the record is reloaded.
- Route resolvers in `admin.routes.ts` (`loadCases`, `loadCase`, `loadDashboard` and others) fetch API data before an admin page opens. In demo mode they complete immediately.
- In API mode, an app initializer checks the session (`GET /api/auth/me`, which also issues the CSRF cookie) and loads public settings before the first screen.
- `sessionExpiredInterceptor` returns staff to the login page when the API reports that the session has ended.
- The `isDemo` badges and the demo wording only appear in demo mode.
