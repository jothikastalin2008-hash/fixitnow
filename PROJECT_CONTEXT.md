# FixItNow project context

FixItNow lets residents report and track maintenance problems, staff record assigned repairs, and admins triage work and monitor service. Use this file for the product baseline, the [project PDF](FixItNow_Project_Documentation_Updated.pdf) for source details, and the [acceptance criteria](docs/ACCEPTANCE.md) for verification. Page references use the PDF page numbers.

## Baseline modules

| Module | Required behavior | PDF pages |
| --- | --- | --- |
| Authentication and security | Resident signup, verification, login, recovery, role redirect, and sign-out | 4, 17, 22, 28 |
| Profile management | Own profile, avatar, and notification preferences with re-verification for email changes | 5, 44 |
| Resident dashboard | Personal metrics, recent tickets, date filters, and quick actions | 6, 48 |
| Complaint management | Resident intake and admin triage with requested and confirmed priority | 7, 45 |
| Categories and priorities | Controlled classifications, ranks, and deactivation of referenced values | 8, 46 |
| Tracking and history | Scoped lists and a persisted timeline with actor and timestamp | 9, 28, 45 |
| Staff management | Invitations, one specialization, availability, and assignment-aware deactivation | 10, 17, 46 |
| Assignment | Admin allocation and reassignment of eligible staff with history | 11, 28, 47 |
| Staff work | Assigned tasks, work history, progress, repair images, and resolution | 12, 17, 47 |
| Notifications | Persisted in-app alerts, unread polling, read actions, and optional email | 13, 28, 48 |
| Feedback | Owner confirmation and optional single rating and comment | 14, 27, 48 |
| Reports and audit | Admin dashboards, filtered aggregates, and audit logs | 15, 48–49 |

## Role access and lifecycle

Residents create complaints and can read, confirm, reopen, and rate their own complaints. Staff see assigned work and record progress and evidence. Admins access all complaints and manage triage, assignments, users, staff, lookups, reports, and audit. Each role manages its own profile and notifications.

| Actor and action | Transition and rule |
| --- | --- |
| Resident submits | Create `Pending` with initial history. |
| Admin triages | Move `Pending` to `Verified` or to terminal `Rejected`. Rejection requires a reason. |
| Admin assigns | Move `Verified` to `Assigned` after checking active staff, matching specialization, and availability. Specialization is required. |
| Admin reassigns | Move `Assigned` or `In Progress` to `Assigned`. Require a reason and end the previous assignment. |
| Assigned staff starts or resolves work | Move `Assigned` to `In Progress`, then `In Progress` to `Resolved` once repair evidence exists. |
| Resident owner confirms | Move `Resolved` to `Closed`. Allow one rating from 1 to 5 with an optional comment at confirmation or later. |
| Resident owner reopens | Move `Resolved` or `Closed` to `Verified` with a reason and end the prior assignment where applicable. The proposed window is seven days. Timing and feedback policy remain open. |

## Architecture and source map

React uses Vite, JavaScript, CSS and Tailwind, React Router, Axios, Framer Motion, Lucide React, and Recharts as the relevant slices need them. Express serves versioned `/api/v1` contracts and uses JWT, bcrypt, express-validator, Multer, and Nodemailer. PostgreSQL stores media metadata through pooled `pg` repositories. Protected disk or private object storage holds the bytes and SMTP handles email. The [repository structure](docs/REPOSITORY_STRUCTURE.md) translates the layout into code ownership.

PDF pages 18–26 cover the stack and flows, 33–41 cover the ER diagram and data dictionary, 42–49 cover API and security, and 50–58 cover structure, phases, acceptance, and operations.

The embedded collage and crops cover 16 screens. The landing page, verification, recovery, staff dashboard, evidence upload, resident verification, and audit lack standalone artwork. Their baseline behavior comes from the written requirements. Social sign-in, Remember Me, and delete icons appear in the art without approved baseline contracts.

On 2026-12-09 the requester authorized Module 01 implementation, dependency installation, and local verification. The trackable environment templates use `env.example`. The public role previews provide routing and layout for use before account access. Starting Module 02 requires the requester's explicit approval.

On 2026-12-09 the requester approved Module 02 and its 15-minute IP and account throttling windows, 24-hour email-change tokens, and decimal-string account IDs. Approved limits per window are 60/10 for login, 20/5 for registration, and 30/5 each for resend, forgot password, and reset. Local tests use loopback SMTP capture. Deployments configure real SMTP with TLS. Avatars use private filesystem storage with one 5 MiB image per request, a 5 MiB plus 64 KiB aggregate limit, and a 16-megapixel decode limit. Login uses the required trusted Origin, and authenticated mutations use the dedicated session-bound CSRF token. Starting Module 03 requires the requester's explicit approval.

## Open decisions

| Resolve before | Question |
| --- | --- |
| Identity | How is the first admin bootstrapped? What are the staff and admin invitation flows, pending-email-change state, and CSRF token delivery contract? |
| Identity and intake | What rate-limit thresholds and time windows apply by action and environment? Confirm per-operation upload counts and aggregate request limits before wiring affected forms and endpoints. |
| First API payload using database IDs | Which lossless representation will the API use for PostgreSQL `bigint` IDs? Keep the public complaint reference separate. |
| Profile, intake, and evidence | Which authorized endpoints serve avatars and complaint attachments? Define resource visibility and links consistently with protected repair evidence. |
| Assignment | Is `BUSY` eligible for additional work? What happens to active tickets when staff specialization or availability changes? |
| Review | For `Resolved` and `Closed` tickets, which event starts the proposed seven-day reopen window? How does reopening affect existing feedback and reporting? |
| Reports | How do the documented status and staff filters map to the narrower report API? Define formulas, date boundaries, and inclusion of reopened tickets. |
| Release | Set audit and media retention, choose hosting, private storage and SMTP providers, and confirm recovery targets against actual infrastructure. |

When a decision is confirmed, record who approved it, the date, the affected phase, the adopted behavior, and any effect on existing data or callers. Keep examples, artwork, and proposed targets distinct from approved requirements.
