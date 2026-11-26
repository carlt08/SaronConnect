# SaronConnect

**Your town. Your community. Your connection.**

SaronConnect is a community platform for Saron, Western Cape. Residents can discover Saron, report service issues, ask the ward councillor for help, track requests and follow local projects and notices. The ward councillor gets a private dashboard to manage requests, publish updates and keep residents informed.

> SaronConnect is an independent community platform. It is **not** the official Drakenstein Municipality website and is not endorsed by or affiliated with the municipality.

The Angular app runs in one of two **data modes**, chosen at build time:

| Mode | What it uses | Start it with |
| --- | --- | --- |
| **Demo** | Seeded sample data in the browser. No server, no real accounts. | `npm start` |
| **API** | The ASP.NET Core (.NET 9) API in [backend/](backend/README.md), with a database, real sign-in and roles | `npm run start:api` (with the API running) |

There is no email or WhatsApp integration yet in either mode.

## Technology stack

- Angular 20 (standalone components, signals, lazy-loaded routes)
- TypeScript (strict), Reactive Forms, Angular Router, HttpClient
- SCSS with CSS custom properties (no UI framework, no chart library)
- Demo mode: browser `localStorage`. API mode: ASP.NET Core 9 Web API, EF Core, SQLite or PostgreSQL, ASP.NET Core Identity (see [backend/README.md](backend/README.md))

PrimeNG was deliberately not added: custom components keep the bundle small, work well on older phones and avoid an unnecessary dependency.

## Prerequisites

- Node.js 20.19+ or 22.12+ (tested on Node 24)
- npm 10+

The globally installed Angular CLI is not required. Use the local CLI through `npx ng` or the npm scripts.

## Install and run

```bash
npm install
npm start          # demo mode, http://localhost:4200
npm run build      # demo-mode production build in dist/SaronConnect
```

### API mode

```bash
# 1. Start the API (first time: see backend/README.md to create the administrator)
cd backend && dotnet run --project src/SaronConnect.API      # https://localhost:7001

# 2. In another terminal, from the repository root
npm run start:api   # http://localhost:4200, /api is proxied to the API
npm run build:api   # production build in API mode
```

### Switching between Demo mode and API mode

The mode is a build setting, not a runtime switch, so nobody can change it from the browser.

- `src/environments/environment*.ts` set `dataMode: 'demo' | 'api'` and `apiBaseUrl` (keep `/api`). `angular.json` chooses the file: `development` and `production` use demo; `api-development` and `api` use API mode.
- `src/app/core/config/app-mode.config.ts` is the single place the app reads the mode from.
- `src/app/core/data-services.providers.ts` provides either the `Demo*Service` or the `Api*Service` implementation of `CaseService`, `ProjectService`, `AnnouncementService`, `SettingsService`, `DashboardService`, `NotificationService` and `AuthService`. Components only use those abstract services, so they do not change between modes.

In API mode the browser stores nothing in `localStorage`. The sign-in session is an HttpOnly cookie, and residents must enter the phone number they used to track a request.

## How demo mode works

- On first launch the app seeds 20 cases, 7 projects, 8 announcements, activity histories, follow-ups and notifications into `localStorage` (keys start with `saronconnect:`).
- Every change (submitting a request, changing a status, publishing a notice) is saved back to `localStorage`, so public pages and the dashboard stay consistent.
- All seeded records are marked as demonstration data in the UI.
- Only `StorageService` touches browser storage. Components never read `localStorage` directly.
- Data is **not** a production-secure record system. Anyone with access to the browser can read it.

### Demo login

Open `/admin/login` (or "Councillor demo login" in the top bar or footer).

- Email: `councillor@demo.saronconnect.local`
- Password: `demo1234`

This is a clearly labelled demo login. It is not secure authentication.

### Reset demo data

Either:

- Admin > Settings > **Reset demo data**, or
- the **Reset demo data** link in the public footer.

Both ask for confirmation and restore the original seed (including settings).

## Main routes

| Public | Purpose |
| --- | --- |
| `/` | Home |
| `/discover` | History timeline and local directory (placeholders) |
| `/community` | Community hub |
| `/municipal-services` | Service areas and how reporting works |
| `/report` | "How would you like to report this issue?" |
| `/report/municipality` | Explanation then redirect to SeeClickFix (new tab, no SaronConnect case) |
| `/report/councillor` | 3-step councillor assistance request form |
| `/report/confirmation/:reference` | Submission confirmation |
| `/report/unavailable` | Shown when councillor assistance is switched off |
| `/track`, `/track/:reference` | Resident request tracking |
| `/development`, `/development/:id` | Project tracker |
| `/news`, `/news/:id` | Noticeboard |
| `/contact`, `/privacy` | Contact details and privacy notice |

| Admin (demo login required) | Purpose |
| --- | --- |
| `/admin/dashboard` | KPIs, charts, recent cases, follow-ups, activity |
| `/admin/cases`, `/admin/cases/:id` | Search, filter, sort, paginate; manage a case |
| `/admin/projects`, `/admin/projects/new`, `/admin/projects/:id` | Project management |
| `/admin/announcements`, `/admin/announcements/new`, `/admin/announcements/:id` | Announcement management |
| `/admin/reports` | Reports and CSV export |
| `/admin/settings` | Profile, ward info, reporting URL, assistance switch, demo tools |

## Where to replace images

All images are local placeholder SVGs in `src/assets/images/` (served at `/assets/images/`). Every reference is centralised in `src/app/core/config/images.config.ts`.

1. Drop your photograph into the matching folder (for example `src/assets/images/hero/saron-hero.jpg`).
2. Update the file extension for that entry in `images.config.ts` (`.svg` to `.jpg`).
3. Reset the demo data (seeded records store image paths in `localStorage`).

If an image fails to load, an attractive placeholder is shown instead.

## Where to configure the SeeClickFix URL

- Default: `src/app/core/config/saron.config.ts` (`municipalReportingUrl`).
- At runtime: Admin > Settings > **Official municipal reporting** (must be `https://`). This value is stored in the browser for the demo.
- The same file holds `councillorAssistanceEnabled`, the emergency number, demo login and upload limits.

The URL is never hard-coded elsewhere.

## Demonstration checklist

1. Browse the public site on a phone-sized screen and on desktop.
2. `/report` > Option 1 > **Continue to SeeClickFix**: a new tab opens, no SaronConnect case or reference is created.
3. `/report` > Option 2: submit a request and copy the reference (for example `SC-2026-1021`).
4. Sign in to the dashboard, open the new case, change the status, add an internal note, add a resident-facing update, record a municipal reference, set a follow-up date.
5. Open `/track/<reference>` as a resident: updates and the municipal reference are visible, internal notes and contact details are not.
6. Create a project and an announcement, publish it, then view it on the public site.
7. Search and filter cases, then export CSV from Reports.
8. Turn off councillor assistance in Settings: `/report/councillor` redirects to `/report/unavailable`.
9. Reset the demo data.

## Backend and API integration

The API, its architecture, the database, authentication and every endpoint are documented in [backend/README.md](backend/README.md) and [backend/docs/](backend/docs/). Frontend notes:

- [docs/architecture.md](docs/architecture.md)
- [docs/api-integration-plan.md](docs/api-integration-plan.md)
- [docs/demo-data.md](docs/demo-data.md)

## Privacy and security notes

- Designed with POPIA principles: data minimisation, explicit consent, no public display of contact details, internal notes separated from public updates.
- The public tracking page can only receive a `PublicCaseView`, which has no resident details or internal notes.
- Uploads are validated (type and size) and downscaled before being stored.
- CSV export excludes resident contact details and neutralises spreadsheet formula injection.
- Real access control must be enforced by the future API. Route guards here are demo-only.

## Known limitations

- Demo data lives in one browser and is not shared between devices.
- Demo authentication is not secure and has a single role.
- No real map; the location picker is a labelled placeholder.
- No real notifications, email or WhatsApp.
- Discover Saron directory entries are placeholders until verified information is supplied.
- Municipal contact details other than the emergency number are marked "To be confirmed".
- Seeded images are placeholder illustrations.
