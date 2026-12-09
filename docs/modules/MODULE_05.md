# Module 05 — Assignment and repair

**Purpose** Allocate eligible technicians and move repair work from assignment through evidence-backed resolution. **Inputs** Verified ticket, staff ID, assignment note or reassignment reason, work status, progress note, and repair file. **Outputs** One active assignment, staff tasks and work history, repair evidence, and a resolved complaint ready for owner review.

**Dependencies** [02](MODULE_02.md) provides role, audit, and private media services. [03](MODULE_03.md) provides staff and specialization. [04](MODULE_04.md) provides complaint data, history and the shared alert writer owned by [06](MODULE_06.md). [07](MODULE_07.md) supplies staff dashboard metrics.

## Functionality, frontend, and backend

- **Admin assignment.** React adds Assignments navigation and assign/reassign controls in the complaint workspace. Express checks active status, category match, availability, and current ticket state. `BUSY` and `OFFLINE` staff are ineligible as new assignees. Becoming `BUSY` preserves existing work. Assignment moves Verified to Assigned; reassignment from Assigned or In Progress requires a reason, ends the former assignment, and returns to Assigned.
- **Staff work.** React provides Staff Dashboard composition, Assigned Complaints, task detail, Work History, progress notes, and repair file controls. Express scopes tasks to staff and permits transitions only for the current assignee. Confirm the ended-assignment history read scope in the [decision register](../MODULE_IMPLEMENTATION_PLAN.md#remaining-decisions).
- **Resolution and evidence.** Record Assigned → In Progress → Resolved. Require an authorized evidence item on the current assignment before resolution, set the server-side resolution time, and alert the resident. Serve evidence privately to authorized complaint viewers. 06 owns the resident's confirm or reopen decision.

## API requirements

| Operation | Access, input, and result |
| --- | --- |
| `POST /complaints/:id/assignments` | Admin, staffId/note and reason on reassignment → 201 assignment. |
| `GET /staff/tasks` | Staff, scoped status/pagination → 200 assigned tasks. |
| `PATCH /complaints/:id/status` | Current assignee, allowed status and note → 200 ticket. |
| `POST /complaints/:id/evidence` | Current assignee, multipart file → 201 evidence record. |
| `GET /evidence/:id` | Authorized scope → 200 private file. |

## PostgreSQL, security, and exit checks

Create `complaint_assignments` with complaint, staff and assigner FKs, assigned/ended timestamps, note, staff/end index, and the generated unique `active_key` for one active assignment. Create `repair_evidence` with assignment/uploader FKs, unique storage key, MIME type, positive size, timestamp and assignment/date index.

Lock and recheck ticket/technician state before writing. Serialize eligibility against staff deactivation. Commit status, assignment, history, audit and alerts together. Validate file limits and signatures through the shared private-media flow. Test T06–T09, `BUSY` denial with existing work intact, concurrent assignment and repair writes, reassignment history, unsafe or denied media, old-assignment evidence, and active-work deactivation constraints. PDF pp. 11–12, 16–17, 24–28, 38–39, 47, 54, 57.
