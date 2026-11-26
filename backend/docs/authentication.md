# Authentication and authorisation

## Roles

Each user has exactly one role.

| Role | Can | Cannot |
| --- | --- | --- |
| **Administrator** | Everything: manage users and roles, change application settings (the assistance switch and the reporting URL), see and manage cases in **every** ward, delete cases, manage projects and announcements, see dashboards and reports. | Disable their own account, change their own role, or remove the last active administrator. |
| **Councillor** | See and manage cases in **their own ward**: change status, record municipal references, add internal notes, publish resident updates, assign, set priority and follow-up dates. Manage projects and announcements. Update the public councillor profile. See dashboards and reports for their ward. | Manage users, change application settings, delete cases, or see other wards' cases. |
| **Resident** | Submit reports, and track and view updates on cases they submitted while signed in. There is no "my reports" list: every report goes to the one staff case list. | Access any staff endpoint, or see any other resident's case. |

People who have not signed in can submit reports (when `Cases:AllowAnonymousReports` is `true`), track a case with its reference **and** the phone number used, and read public projects, announcements and settings.

Councillor ward scoping: a case gets its ward from `Cases:Ward` when it is created. A councillor sees a case only if their account's `Ward` matches it (ignoring case). A councillor with no ward sees no cases. Requests for cases in other wards return **404**, so the API does not reveal that they exist.

## How sign-in works

The API uses ASP.NET Core Identity with a **cookie**, not tokens in JavaScript.

1. The app calls `GET /api/auth/me` (or `GET /api/auth/csrf-token`). The API sets a JavaScript-readable `XSRF-TOKEN` cookie.
2. `POST /api/auth/login` with email and password. Angular automatically copies `XSRF-TOKEN` into the `X-XSRF-TOKEN` header.
3. On success the API sets `SaronConnect.Auth`:
   - `HttpOnly`, so JavaScript cannot read it and XSS cannot steal it.
   - `Secure`, so it is only sent over HTTPS.
   - `SameSite=Strict`, so it is not sent on requests started by other sites.
   - It expires after 8 hours with sliding expiry.
4. The app calls `GET /api/auth/me` again. The CSRF token is bound to the signed-in user, so it must be renewed after signing in or out.
5. `POST /api/auth/logout` clears the cookie.

Nothing about the session is stored in `localStorage` or `sessionStorage`.

Other protections:

- **Passwords** are hashed by Identity (PBKDF2). They need at least 10 characters, with an upper-case letter, a lower-case letter and a digit.
- **Lockout** applies after 5 failed attempts, for 15 minutes.
- **Generic errors:** failed logins return "Incorrect email or password." whether or not the account exists, and the response takes the same time in both cases.
- **Security stamp:** the stamp is validated on every request. Disabling a user or changing their role ends their existing sessions immediately.
- **Rate limits** apply per IP: sign-in, registration and password reset (`RateLimiting:Auth*`), case submission and tracking.
- **Password reset:** `POST /api/auth/forgot-password` always returns 202. The reset token must be delivered by email, which is planned for a later phase. In Development the token is written to the log so the flow can be tested. `POST /api/auth/reset-password` checks it.
- **Registration** (`POST /api/auth/register`) only ever creates **Resident** accounts. Staff accounts are created by an administrator (`POST /api/users`). There is no public way to become an administrator.

### CSRF protection

Every POST, PUT, PATCH and DELETE must include `X-XSRF-TOKEN` with the value of the `XSRF-TOKEN` cookie (`Filters/AntiforgeryValidationFilter`). Another website can make the browser send cookies, but it cannot read them, so it cannot supply the header. Angular's `HttpClient` does this automatically for **relative URLs**, which is why the Angular app uses `apiBaseUrl: '/api'`.

### Deployment topology

Cookie authentication assumes the app and the API share an origin. For example, `https://saronconnect.example/` serves the app and `https://saronconnect.example/api` is reverse-proxied to the API. In development, `proxy.conf.json` gives the same result.

If the app and API **must** live on different sites, do not just relax `SameSite`. The alternatives are:

1. Put them on sub-domains of one site (`app.example.org` and `api.example.org`), use `SameSite=Lax`, add the app origin to `Cors:AllowedOrigins`, and send the CSRF header yourself. Angular does not add it to absolute URLs.
2. Or switch to short-lived bearer tokens held in memory (never in `localStorage`), with refresh tokens in an HttpOnly cookie. This is a larger change. Document the decision before you implement it.

## Resident ownership and tracking

- When a **signed-in resident** submits a report, the case's `ResidentId` is set from the server-side identity. The request body never says who the owner is.
- **Anonymous** reports have no owner. Contact details are stored on the case for the ward office only.
- `GET /api/cases/track/{reference}` returns the resident-safe view only to the owner or to staff who manage the case.
- `POST /api/cases/track/{reference}` with `{ "phone": "..." }` lets an anonymous resident prove they made the report. The phone number is normalised (for example, `071 555 0101` and `+27 71 555 0101` match) and compared in constant time. A wrong reference and a wrong phone number give the same 404. Tracking is rate-limited.
- The resident-safe view (`PublicCaseResponse`) contains no name, phone number, email address, internal notes, assignee or activity log.

## Authorisation policies

The API checks permissions in two layers. It never relies on the Angular app hiding buttons, and it never trusts a role, user id or ownership claim sent by the client.

1. **Endpoint policies** (`Configuration/ApiConstants.cs`):
   - `Staff`: role Administrator or Councillor.
   - `Administrator`: role Administrator.
   - The **fallback policy** requires a signed-in user. Any endpoint without `[AllowAnonymous]` or another policy needs authentication by default.
2. **Service checks** (`CurrentUserGuards`): every service method checks the role again, and case methods also check the ward or ownership. So the rules still hold if a service is reused somewhere else.

The current user always comes from the cookie, through `ICurrentUser` (`HttpCurrentUser`). It reads the user id, role, name and ward claims, which are refreshed from the database on each request.

## Audit log

`AuditLogs` records sign-ins, registrations, password resets, user and role changes, settings changes, case views (because they show resident contact details), and case, project and announcement changes. Each entry stores who, what, which record, when, and a short summary. Passwords, tokens and resident contact details are never written to the audit log or to application logs.
