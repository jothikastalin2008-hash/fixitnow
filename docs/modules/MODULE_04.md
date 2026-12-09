# Module 04 — Complaint intake, triage, and tracking

**Purpose** Capture a traceable request, let admins triage it, and show authorized lists and history. **Inputs** Category, requested priority, location, description, optional attachment, complaint/filter IDs, and an admin decision. **Outputs** Complaint reference and status, owner-scoped lists and timeline, and a verified ticket for assignment or terminal rejection.

**Dependencies** [02](MODULE_02.md) supplies access, audit, and private media. [03](MODULE_03.md) supplies active lookups. [05](MODULE_05.md) supplies staff assignment scope when available. Introduce [06's](MODULE_06.md) notification migration and transactional writer here, then reuse that implementation. [07](MODULE_07.md) supplies metrics for the resident dashboard.

## Functionality, frontend, and backend

- **Intake and dashboard composition.** React builds the resident dashboard with personal counts, recent complaints, date filters and quick actions once 07's API is available. Build Register Complaint with lookup selection, validation and image preview. Express validates active lookups and inserts `Pending`, initial status history, and the admin alert atomically. Preserve a human-facing complaint reference distinct from the database ID.
- **Tracking and history.** React builds My Complaints, Track Complaint/detail and History views with scoped filters, pagination, and chronological actor/time events. Express uses the same complaint scope for lists, details, history and attachments: resident owner, staff assigned in 05, or admin. Scope reads before pagination and counts.
- **Admin triage.** Build the separate Complaints queue, priority confirmation, verify and reject controls, and rejection reason entry. Express verifies a pending complaint or records terminal rejection with a reason and commits relevant history, audit and alerts. Preserve the requested priority when setting the admin-confirmed priority. 05 owns assignment and evidence; 06 owns review and reopen.

## API requirements

| Operation | Access, input, and result |
| --- | --- |
| `POST /complaints` | Resident, categoryId/priorityId/location/description and optional image → 201 ticket. Input priorityId is requested priority. |
| `GET /complaints` | Authorized scope, status/categoryId/pagination → 200 tickets. |
| `GET /complaints/:id` | Authorized scope → 200 ticket including separate requestedPriorityId and confirmedPriorityId. |
| `GET /complaints/:id/history` | Authorized scope → 200 chronological timeline. |
| `PATCH /complaints/:id/verify` | Admin, decision/note and confirmed priorityId for verification → 200 Verified or Rejected ticket. |
| `GET /complaints/:id/attachment` | Approved addition. Authorized complaint scope → 200 private file or 404 if missing/inaccessible. |

## PostgreSQL, security, and exit checks

Create `complaints` with unique reference, resident/category FKs, distinct required `requested_priority_id` and nullable `confirmed_priority_id` FKs, status check, location/description, private attachment key, and create/update/resolve/close timestamps. Split priority FKs as approved in the [implementation plan](../MODULE_IMPLEMENTATION_PLAN.md#approved-decisions-and-pdf-differences). Index resident/date, status/date, and category/date. Create append-only `status_history` with complaint/actor, from/to, note, timestamp, and complaint/time/ID index.

For uploads, enforce the approved request limits, JPEG/PNG/WebP signatures and 5 MB per image. Keep bytes private, use opaque keys, and clean up objects after failed writes. Test T04, T05, T14, priority preservation, triage and rejection, scopes, allowed and denied media reads, and rollback of ticket/history/alerts on failure. PDF pp. 6–7, 9, 16–17, 26–28, 37–39, 45, 49, 53, 57.
