# FixItNow module overview

The eight modules follow the roadmap in the [60-page architecture PDF](../../FixItNow_Project_Documentation_Updated.pdf). This overview describes ownership, dependencies, and integration. The [implementation plan](../MODULE_IMPLEMENTATION_PLAN.md) records approved changes to the PDF, open decisions, task estimates, and daily checklists.

## Modules and implementation sequence

| Day | Module | Purpose | Required predecessors |
| --- | --- | --- | --- |
| 1 | [01 — Platform foundation](MODULE_01.md) | Establish the React shell, Express runtime, PostgreSQL tooling, and common conventions. | Local tooling |
| 1 | [02 — Identity, profiles, and account access](MODULE_02.md) | Establish verified accounts, sessions, recovery, profile/settings, and admin account control. | 01 |
| 2 | [03 — Reference data and staff administration](MODULE_03.md) | Maintain classifications and the technician roster, including admin-led onboarding. | 01, 02 |
| 2 | [04 — Complaint intake, triage, and tracking](MODULE_04.md) | Accept requests, verify or reject them, and expose scoped complaint and timeline views. | 01–03 |
| 3 | [05 — Assignment and repair](MODULE_05.md) | Allocate work and support owned tasks, progress, repair evidence, and resolution. | 02–04 |
| 3 | [06 — Resident review, feedback, and alerts](MODULE_06.md) | Confirm or reopen work, capture a single optional rating, and expose user notifications. | 02, 04, 05 |
| 4 | [07 — Dashboards, reporting, and audit](MODULE_07.md) | Deliver live role metrics and admin-only reports and audit views. | 02–06 |
| 4 | [08 — Release, verification, and operations](MODULE_08.md) | Verify the integrated candidate and document deployment, recovery, and maintenance. | 01–07 |

The approved schedule is two modules per day for one developer, with 32 hours available. Full-scope effort is estimated at 47–70 hours, a gap of 15–38 hours. Day 4 targets a tested, integrated candidate. Record incomplete baseline work and unverified acceptance gates at the cutoff. The implementation plan gives the criteria for labeling a build a candidate or preview.

## Architecture and integration flow

1. The browser uses React JavaScript with Vite and React Router. Role layouts, accessible components, and a shared Axios client consume the Express.js API over the same origin in the target deployment.
2. Express validates the request, verifies the account, and enforces role and resource scope. Controllers map HTTP, services enforce domain rules and transactions, and repositories use pooled parameterized `pg` queries. Use [shared engineering rules](../ENGINEERING_STANDARDS.md) and [security standards](../SECURITY_STANDARDS.md).
3. PostgreSQL 17 or later owns relational integrity, history, status projections, and aggregate reads. Use ordered migrations, UTC persistence, local-time display, and separate database roles for runtime and migrations. SMTP handles identity and optional lifecycle emails. Protected disk or private object storage holds media bytes while PostgreSQL holds metadata and opaque keys.
4. Each module calls the shared capabilities listed below. Scope reads before pagination or aggregation. Persist ticket changes, relevant history, audit, and in-app alerts in the same transaction. Send optional lifecycle email after commit.

| Shared capability | Owner and handoff |
| --- | --- |
| App composition, layout, Axios, and database tooling | 01 sets up the infrastructure. 02 connects real sessions and CSRF to it. |
| Accounts, audit writes, and mail/media adapters | 02 owns the accounts and adapters. 03 owns roster/onboarding orchestration. 04 and 05 authorize complaint and evidence reads. 07 owns audit queries and viewer. |
| Lookup and staff records | 03 owns these records. 05 uses them for eligibility and supplies the active-assignment guard for staff deactivation. The guard is completed against real assignment storage when 05 lands. |
| Complaint and history | 04 owns storage and scoped reads. 05 writes assignment and repair transitions via shared lifecycle behavior. 06 owns confirmation and reopening decisions. |
| Persisted alerts | 06 owns alert persistence and read behavior. Introduce its migration and shared transactional writer during 04 so intake and triage can emit real alerts. 05 and 06 reuse the same writer. |
| Dashboards | 04 and 05 compose resident and staff screens. 07 owns the dashboard endpoint and aggregate rules and wires the real data into those screens. |
| Release checks | 01–07 verify their own behavior. 08 runs the integrated acceptance, security, responsive, and operational checks. |

## API conventions

All feature routes are under `/api/v1`. Health uses `GET /health`. Use JSON for ordinary requests and multipart for images. Use `data` envelopes for JSON success and `meta.page`, `meta.limit`, and `meta.total` for paginated lists. Default to page 1 and limit 20 with maximum 100. A 204 has an empty body. Authorized media routes return file bytes. Use a field-level error envelope, 400 for malformed input, 401 for invalid or expired sessions, 403 for forbidden actions, 404 for missing or inaccessible resources when appropriate, 409 for conflicts, 422 for invalid fields, 413/415 for upload errors, 429 for throttling, and a generic 500 with a correlation ID. Treat complaint references as human-facing identifiers and preserve database ID precision in the approved API representation. Keep handlers, validators, Axios, OpenAPI, and Postman aligned.

## Overall project workflow

| Stage | Actor and result |
| --- | --- |
| Enter and sign in | A resident registers, verifies email and signs in. Staff use admin-led onboarding. The app resolves the session and displays the correct role shell. |
| Submit and track | A resident submits category, requested priority, location, description, and an optional image. The system creates a `Pending` ticket, initial history, and an admin alert. |
| Triage | An admin verifies the ticket and confirms priority, or rejects it with a reason. `Rejected` is terminal. |
| Allocate | An admin manually assigns verified work to an eligible technician. Reassignment from `Assigned` or `In Progress` requires a reason, ends the earlier assignment, and returns the ticket to `Assigned`. |
| Repair | The current technician starts work, submits repair evidence, and moves `In Progress` to `Resolved` with evidence. The owner receives a resolution alert. |
| Review | The resident owner confirms to `Closed` and may rate once, or reopens `Resolved` or `Closed` to `Verified` with a reason before the seven-day deadline anchored to resolution. |
| Operate | Users read their own alerts and role dashboards. Admins monitor reports and audit records. |

## Source coverage and scope

| PDF section | Modules covering it |
| --- | --- |
| Product areas, screens, roles, and navigation (pp. 4–17) | 01–07. The specs include all 16 illustrated screens and the proposed landing, verification, recovery, staff dashboard, evidence upload, resident verification, and audit views. |
| Stack, three-tier architecture, workflow, and UI/UX (pp. 18–32) | 01 establishes the stack and teal design system. 02–07 own their role flows and screen behavior. |
| Data dictionary and APIs (pp. 33–48) | 02–07 own the 14 data entities and 41 PDF feature operations. 01 owns health. Approved API additions are identified in their owning modules. |
| Security, repository layout, roadmap, testing, operations (pp. 49–58) | 01 establishes infrastructure. All modules apply applicable controls. 08 verifies release readiness and the full [T01–T17 acceptance set](../ACCEPTANCE.md). |

Optional features in the PDF are lifecycle email alerts and admin report exports. Verification and recovery emails are part of identity. AI categorization, automatic assignment, chatbot intake, real-time push, predictive maintenance, multilingual support, QR intake, and a native mobile app remain future enhancements (p. 59). The baseline serves one organization. Payments, inventory, emergency dispatch, and multi-tenant isolation are outside its scope. Social sign-in, Remember Me, and delete icons are artwork cues with no approved baseline contract.
