# Module 06 — Resident review, feedback, and alerts

**Purpose** Let residents review work, close or reopen complaints, leave optional feedback, and manage their alerts. **Inputs** Owner and complaint ID, confirmation or reopen reason, rating/comment, lifecycle event, recipient, and read action. **Outputs** Closed or reopened ticket, at most one feedback entry, and persistent alerts with read state.

**Dependencies** [02](MODULE_02.md) provides identity, preferences, audit, and mail. [04](MODULE_04.md) provides complaint data and introduces this module's shared notification migration/writer. [05](MODULE_05.md) supplies resolution time, assignment state, and protected repair evidence. [07](MODULE_07.md) consumes committed review and feedback data.

## Functionality, frontend, and backend

- **Resident verification and feedback.** React shows resolution and authorized evidence, confirmation, and an optional 1–5 rating and comment. Support feedback at confirmation or later. Express permits the owner to confirm a Resolved complaint to Closed with or without feedback. Enforce one rating per complaint, including concurrent requests.
- **Reopen.** React surfaces eligibility and requires a reason. Express allows the owner to reopen Resolved or Closed to Verified before the deadline of seven elapsed days from the most recent transition to Resolved. Enforce the boundary with server-side timestamps. Closing leaves the original deadline intact. End any prior active assignment and persist state, history, audit and alerts atomically. Track feedback and reporting treatment for reopened complaints in the [decision register](../MODULE_IMPLEMENTATION_PLAN.md#remaining-decisions).
- **Notifications.** React provides a header badge, unread polling, list and read filter, and mark-one/mark-all actions. Stop polling when the session clears. Express persists alerts via the shared writer used during intake, assignment, status changes, reopening, and closure. Read/update only the recipient's records. Deliver optional lifecycle email after commit and honor the account preference. Keep SMTP failure independent of ticket completion.

## API requirements

| Operation | Access, input, and result |
| --- | --- |
| `POST /complaints/:id/confirm` | Resident owner, optional rating/comment → 200 closed ticket. |
| `POST /complaints/:id/reopen` | Resident owner, reason → 200 Verified ticket within the allowed window. |
| `POST /complaints/:id/feedback` | Resident owner, rating and optional comment → 201 feedback. |
| `GET /notifications` | Authenticated, own unread filter and pagination → 200 alerts. |
| `PATCH /notifications/:id/read` | Recipient → 200 updated read state. |
| `POST /notifications/read-all` | Authenticated, own alerts → 204. |

## PostgreSQL, security, and exit checks

Own `notifications` with recipient FK, nullable complaint FK, bounded message and event type, read and created timestamps, and recipient/read/date index. Introduce its schema and insert helper during 04, then complete the read/UI/API here. Create `feedback` with unique complaint FK, rating check 1–5, bounded comment and creation time. Preserve historical events across reopen.

Check owner and recipient scope at each call and recheck status and reopen timing inside the transaction. Return conflict for duplicate feedback or disallowed transitions. Test T10–T12, both statuses just before/at/after the deadline, closure without rating, later and concurrent rating, non-owner denial, notification isolation, and mail failure without a ticket rollback. PDF pp. 9, 13–14, 16–17, 26–28, 39–40, 45, 47–48, 54, 57.
