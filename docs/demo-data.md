# Demo data

All data is fictional and is stored in the browser's `localStorage` under keys prefixed `saronconnect:`. Seeds are built in `src/app/core/data/demo-seed.ts`. Dates are generated relative to the current date, so the app always looks current (for example some follow-ups are overdue and some are due today).

Static Saron content (history timeline, directory placeholders) is in `src/app/core/data/discover.data.ts`.

## What is seeded

| Collection | Count | Notes |
| --- | --- | --- |
| Cases | 20 | Water leaks, potholes, illegal dumping, streetlights, waste collection, stormwater drains, infrastructure, electricity. Mix of statuses, priorities and ages (up to about 110 days) to populate monthly trends. |
| Projects | 7 | Roads, community hall, parks, water pipes, streetlights, stormwater, sports field. All flagged `isDemo` and labelled "Demonstration project". |
| Announcements | 8 | Meeting, water interruption, road maintenance, clean-up, event, development update, one expired example and one unpublished draft. |
| Notifications | about 7 | Welcome, new requests, overdue follow-ups, project reminder. |
| Councillor | 1 | Fictional profile. Ward, address and hours say "to be confirmed". |

Every case has a resident-facing update history, an internal activity timeline and, for some, internal notes and a municipal reference. Fictional municipal references look like `DEMO-SCF-48213`. Resident names, phone numbers (`071 555 01xx`) and emails (`@example.com`) are invented.

## Rules the seed follows

- Municipal references are only present where the status path justifies them. Cases without a municipal reference never show "Municipal Reference Recorded".
- Seeded records are marked `isDemo: true`. Records created while using the app have `isDemo: false`.
- References are `SC-{year}-{number}`, starting at 1001. New requests take the next free number.

## Persistence keys

`demo-schema`, `cases`, `projects`, `announcements`, `councillor`, `settings`, `notifications` (localStorage) and `demo-session` (sessionStorage, demo login).

If the seed shape changes, increment `SCHEMA_VERSION` in `demo-data.service.ts`. Old data is discarded and reseeded on next load.

## Resetting

Admin > Settings > Reset demo data, or the footer link. Both call `DemoDataService.reset()`.

## Storage limits

Browsers allow roughly 5 MB per origin. Uploaded photos are downscaled to at most 1000 px and re-encoded as JPEG (about 100 KB each, maximum 3 per request) before being stored. If storage is full, writes fail with a console warning and the in-memory state continues to work until reload.

## Privacy note

Demo data is not a production-secure record system and must not be used for real resident information.
