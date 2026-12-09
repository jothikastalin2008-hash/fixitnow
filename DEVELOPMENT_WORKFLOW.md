# FixItNow development workflow

The current stage defines the product, standards, skills, and target layout. After an implementation request, use the following sequence and document the actual commands alongside the scripts that implement them.

## Prepare the first runnable slice

1. Confirm supported Node.js LTS, npm, Git, and PostgreSQL 17 or later. Use pgAdmin when helpful to inspect the local database and query plans. Record the runtime versions and commands established by the implementation.
2. Add only the packages and folders needed for the first slice. Set up the React route shell and theme tokens, the Express app and error handling with `GET /health` from PDF page 52, and the migration runner. Represent an unresolved session honestly while identity is pending.
3. Once manifests and lockfiles exist, install with `npm ci` in each application directory. Create local `.env` files from the corresponding `env.example`. Use isolated database, mail, and storage settings. Run migrations explicitly using a migration role, apply reference seeds when available, and exercise runtime connectivity with a restricted application role.
4. Check the real UI and health endpoint, build and lint both packages where scripts apply, and verify connectivity and migration behavior with a disposable database. Add a quick-start command sequence to the README when those commands exist.

## Deliver later slices

1. Identify the phase, authorized actor, resource scope, required behavior, contract, and acceptance cases. Record policy questions and the dependent work they block.
2. Implement the smallest complete change through the affected schema, service, API, and UI. Review the diff and update the applicable contracts, migration notes, security controls, and acceptance evidence.
3. Exercise the normal entry point and relevant invalid, denied, and concurrent cases. Check persisted outcomes where an operation changes state.

## Phases and exit checks

| Phase | Deliverable | Exit checks |
| --- | --- | --- |
| 1. Foundation | React role shell, teal tokens, Express health endpoint, database tooling | Build, lint, health, and PostgreSQL connectivity |
| 2. Identity | Verification, recovery, sessions, profiles, role routing, and early audit writes | Unverified, expired, invalid-credential, CSRF, and forbidden-role cases |
| 3. Reference data and staff | Lookup management, seed values, staff invitations, and eligibility | Duplicate and inactive lookup behavior, permission checks |
| 4. Complaint intake | Resident submission and tracking, admin triage, and initial history and alerts | Scope enforcement, field validation, private upload rejection, atomic writes |
| 5. Assignment and repair | Assignment, reassignment, technician tasks, and evidence | Concurrent assignment, wrong specialization, unassigned staff, missing evidence |
| 6. Review and alerts | Confirmation, reopening, feedback, and alert actions | Reopen deadline, duplicate rating, notification ownership |
| 7. Reports and audit | Dashboard metrics, filtered reports, and audit viewer | Fixture totals, role denial, and date boundaries |
| 8. Release | Staging and production readiness | PDF acceptance cases T01–T17, security checks, responsive QA, smoke tests, rollback and restore rehearsal |

## Verification and release

- Use unit tests for validators, policy rules, eligibility, and formulas. Use isolated PostgreSQL integration tests for constraints, concurrent mutations, atomicity, and scoped access. Exercise HTTP contracts with Postman and React workflows with React Testing Library or Playwright as applicable.
- Record results and gaps against the [acceptance criteria](docs/ACCEPTANCE.md). Apply the [security standards](docs/SECURITY_STANDARDS.md) and record the scope of security verification.
- Build and test from lockfiles in CI. Verify staging health, login, and ticket creation. Record migration and recovery results. Measure the proposed p95 under 500 ms for common reads at 50 concurrent staging users, RPO of 24 hours, and RTO of four hours against the chosen infrastructure.
