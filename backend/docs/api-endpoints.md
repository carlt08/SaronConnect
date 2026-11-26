# API endpoints

The base path is `/api`. All bodies are JSON (`application/json`).

- **Enums** use kebab-case strings, for example `"in-progress"`, `"water-sanitation"` or `"municipal-ref-recorded"`. They are the same values the Angular models use. Query-string filters use the same values.
- **Dates:** instants are ISO 8601 UTC (`2026-03-15T10:00:00Z`). Date-only values use `yyyy-MM-dd`.
- **Lists** are paged: `?page=1&pageSize=25` (the maximum is 200). They return `{ "items": [...], "total": 0, "page": 1, "pageSize": 25 }`.
- **Errors** are [RFC 7807 Problem Details](https://www.rfc-editor.org/rfc/rfc7807) (`application/problem+json`) with a `traceId`. Validation errors add `errors: { "field": ["message"] }`.
- **State-changing requests** (POST, PUT, PATCH, DELETE) need the `X-XSRF-TOKEN` header (see [authentication.md](authentication.md)).

| Status | Meaning |
| --- | --- |
| 400 | Validation failed, a business rule was broken, or the CSRF token is missing |
| 401 | You need to sign in |
| 403 | Signed in, but your role is not allowed to do this |
| 404 | Not found, or you are not allowed to know it exists |
| 409 | Not possible right now (for example, councillor assistance is switched off, or you tried to remove the last administrator) |
| 429 | Rate limit reached |

Access levels used in the tables: **Public** (no sign-in), **Signed in** (any role), **Staff** (Administrator or Councillor), **Admin** (Administrator only).

## Authentication: `/api/auth`

| Method | Route | Access | Body → Response |
| --- | --- | --- | --- |
| GET | `/csrf-token` | Public | → 204. Sets the `XSRF-TOKEN` cookie. |
| POST | `/login` | Public, rate-limited | `{ email, password }` → 200 `CurrentUser`, or 401 |
| POST | `/logout` | Public | → 204 |
| POST | `/register` | Public, rate-limited, when enabled | `{ email, password, fullName, phoneNumber? }` → 201 `CurrentUser` (a Resident) |
| GET | `/me` | Public | → 200 `CurrentUser`, or 401. Also refreshes the `XSRF-TOKEN` cookie. |
| POST | `/forgot-password` | Public, rate-limited | `{ email }` → 202, always |
| POST | `/reset-password` | Public, rate-limited | `{ email, token, newPassword }` → 204 |

`CurrentUser`: `{ id, email, fullName, role, ward }`

## Cases: `/api/cases`

| Method | Route | Access | Body → Response |
| --- | --- | --- | --- |
| GET | `/` | Staff (own ward; Admin sees all) | Query: `q, status, category, priority, from, to, sort (newest\|oldest\|updated), page, pageSize` → `Paged<CaseSummary>` |
| GET | `/statistics` | Public | → `{ requestsReceived, requestsResolved }` |
| GET | `/assignees` | Staff | → `[{ id, fullName, role }]` |
| GET | `/{id}` | Staff | → `Case` (full details; the view is recorded in the audit log) |
| POST | `/` | Public, rate-limited, when enabled | `CreateCase` → 201 `CaseSubmission`. Returns 409 when councillor assistance is off. |
| PUT | `/{id}` | Staff | `UpdateCase` → `Case` |
| PATCH | `/{id}/status` | Staff | `{ status, message? }` → `Case`. Returns 400 for `municipal-ref-recorded` without a reference. |
| POST | `/{id}/updates` | Staff | `{ message }` → 201 `CaseUpdate` (resident-facing) |
| GET | `/{id}/updates` | Staff or owner | → `CaseUpdate[]` |
| POST | `/{id}/notes` | Staff | `{ note }` → 201 `CaseNote` (internal) |
| GET | `/{id}/notes` | Staff | → `CaseNote[]` |
| POST | `/{id}/municipal-reference` | Staff | `{ municipalReference, feedback? }` → `Case` |
| GET | `/track/{reference}` | Owner or staff, rate-limited | → `PublicCase`, or 404 |
| POST | `/track/{reference}` | Public, rate-limited | `{ phone }` → `PublicCase`, or 404 |
| DELETE | `/{id}` | Admin | → 204 (the files are deleted too) |
| GET | `/{caseId}/attachments/{attachmentId}` | Staff or owner | → the image bytes |

`CreateCase`:

```json
{
  "category": "streetlights",
  "title": "Streetlight out",
  "description": "The light outside number 12 has been off for a week.",
  "location": "12 Church Street, Saron",
  "latitude": null,
  "longitude": null,
  "consentGiven": true,
  "resident": { "fullName": "Thandi", "phone": "071 555 0101", "email": null, "preferredContact": "whatsapp" },
  "attachments": [{ "fileName": "light.jpg", "content": "data:image/jpeg;base64,..." }]
}
```

Rules: title 5–100 characters, description 15–1000, location 5–200. The phone number must be a South African number. An email address is required when `preferredContact` is `email`. Consent is required. Up to 3 attachments are allowed. Each must be a JPEG, PNG or WebP of at most 2 MB, and is checked by its content, not its name.

`CaseSubmission`: `{ reference, category, title, location, status, submittedAt }`. It contains nothing private.

`UpdateCase`: `{ category, title, description, location, latitude?, longitude?, priority, followUpDate?, assignedToUserId? }`. Send the full set of values; `assignedToUserId: null` clears the assignee.

`Case` (staff only):

```json
{
  "id": "…", "reference": "SC-2026-1001", "category": "streetlights", "title": "…", "description": "…",
  "location": "…", "latitude": null, "longitude": null, "ward": "Saron",
  "resident": { "fullName": "…", "phone": "…", "email": null, "preferredContact": "whatsapp" },
  "submittedAnonymously": true,
  "attachments": [{ "id": "…", "fileName": "light.jpg", "mimeType": "image/jpeg", "sizeBytes": 123456, "url": "/api/cases/{id}/attachments/{attachmentId}" }],
  "status": "municipal-ref-recorded", "priority": "medium",
  "assignedTo": "Cllr Example", "assignedToUserId": "…",
  "municipalReference": "DM-2026-77", "municipalFeedback": null,
  "followUpDate": "2026-04-01",
  "submittedAt": "…", "updatedAt": "…", "resolvedAt": null,
  "consentGivenAt": "…", "consentVersion": "2026-01",
  "notes": [{ "id": "…", "text": "…", "author": "…", "createdAt": "…" }],
  "updates": [{ "id": "…", "message": "…", "status": "received", "author": "…", "createdAt": "…" }],
  "activity": [{ "id": "…", "type": "status", "text": "…", "actor": "…", "createdAt": "…" }]
}
```

`CaseSummary` has the same fields without `description`, `resident`, `attachments`, consent and the three lists, and adds `residentName`.

`PublicCase` (the **only** shape residents receive):
`{ reference, category, title, description, location, submittedAt, updatedAt, status, assistanceStatus, municipalReference, updates[] }`

Status values: `received`, `awaiting-review`, `acknowledged`, `referred`, `municipal-ref-recorded`, `in-progress`, `awaiting-municipal-response`, `resolved`, `closed`.

Category values: `water-sanitation`, `roads-potholes`, `electricity`, `waste-dumping`, `stormwater-drainage`, `streetlights`, `public-spaces`, `infrastructure`, `other`.

## Projects: `/api/projects`

| Method | Route | Access | Body → Response |
| --- | --- | --- | --- |
| GET | `/` | Public | Query: `status, category, page, pageSize` → `Paged<Project>` |
| GET | `/{id}` | Public | → `Project` |
| POST | `/` | Staff | `ProjectRequest` → 201 `Project` |
| PUT | `/{id}` | Staff | `ProjectRequest` → `Project` |
| DELETE | `/{id}` | Staff | → 204 |
| POST | `/{id}/milestones` | Staff | `{ title, description?, targetDate }` → `Project` |
| PATCH | `/{id}/milestones/{milestoneId}` | Staff | `{ status: "planned" \| "in-progress" \| "completed" }` → `Project` |
| DELETE | `/{id}/milestones/{milestoneId}` | Staff | → `Project` |
| POST | `/{id}/updates` | Staff | `{ message }` → `Project` |

`ProjectRequest`: `{ title, description, location, category, status, progress (0–100), startDate, expectedCompletion, imageUrl }`. `imageUrl` must be an app asset path (`assets/...`) or an `https://` URL.

`Project`: the same fields, plus `id`, `updatedAt`, `milestones[{ id, title, description, status, targetDate, completed, completedDate }]` and `updates[{ id, message, createdAt }]`.

## Announcements: `/api/announcements`

| Method | Route | Access | Body → Response |
| --- | --- | --- | --- |
| GET | `/` | Public | Query: `category, page, pageSize`. Staff can add `includeUnpublished=true`. Public results are only published, unexpired notices, most urgent first. |
| GET | `/{id}` | Public (if published and current) or Staff | → `Announcement` |
| POST | `/` | Staff | `{ title, category, priority, summary, body, expiresAt?, imageUrl?, publish }` → 201 `Announcement` |
| PUT | `/{id}` | Staff | the same body (`publish` is ignored) → `Announcement` |
| PATCH | `/{id}/publish` | Staff | `{ published }` → `Announcement` |
| DELETE | `/{id}` | Staff | → 204 |

`Announcement`: `{ id, title, category, summary, body, publishedAt, expiresAt, imageUrl, priority, published }`

## Dashboard: `/api/dashboard` (Staff; councillors see their own ward)

| Method | Route | Response |
| --- | --- | --- |
| GET | `/summary` | `{ totalCases, newCases, openCases, overdueFollowUps, resolvedCases, activeProjects, byStatus[], byCategory[], recentCases[], latestActivity[], upcomingFollowUps[], recentAnnouncements[] }` |
| GET | `/recent-cases?take=5` | `CaseSummary[]` |
| GET | `/activity?take=20` | `[{ id, type, text, actor, createdAt, caseId, reference }]` |
| GET | `/reports` | `{ totalReceived, resolved, outstanding, overdueFollowUps, byCategory[], byStatus[], monthlyTrend[{ label, received, resolved }] }` |

Count items: `{ key, label, count }`.

## Users: `/api/users` (Admin)

| Method | Route | Body → Response |
| --- | --- | --- |
| GET | `/` | Query: `q, role, page, pageSize` → `Paged<User>` |
| GET | `/{id}` | → `User` |
| POST | `/` | `{ email, fullName, phoneNumber?, ward?, role, password }` → 201 `User` |
| PUT | `/{id}` | `{ email, fullName, phoneNumber?, ward? }` → `User` |
| PATCH | `/{id}/status` | `{ status: "active" \| "disabled" }` → `User` |
| PATCH | `/{id}/role` | `{ role: "Administrator" \| "Councillor" \| "Resident" }` → `User` |

`User`: `{ id, email, fullName, phoneNumber, ward, role, status, createdDate }`

## Settings: `/api/settings`

| Method | Route | Access | Body → Response |
| --- | --- | --- | --- |
| GET | `/` | Public | → `{ municipalReportingUrl, councillorAssistanceEnabled, anonymousReportsEnabled, councillor: { fullName, title, ward, email, phone, officeAddress, officeHours, notifications } }`. `notifications` is included for staff only. |
| PUT | `/` | Admin | `{ municipalReportingUrl (https), councillorAssistanceEnabled }` → settings |
| PUT | `/councillor-profile` | Staff | `{ fullName, title, ward, email, phone, officeAddress, officeHours, notifications: { newCase, overdueFollowUp, weeklySummary } }` → settings |

## System

| Method | Route | Access | Response |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | `Healthy` or `Unhealthy` (includes a database check) |
| GET | `/openapi/v1.json` | Public, when `Swagger:Enabled` | OpenAPI document |
| GET | `/swagger` | Public, when `Swagger:Enabled` | Swagger UI |
