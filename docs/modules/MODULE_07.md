# Module 07 — Dashboards, reporting, and audit

**Purpose** Expose trusted role dashboards and administrative reporting and audit reads. **Inputs** Account role and scope, date bounds, status/category/priority/technician filter, and audit actor/action filters. **Outputs** Scoped counts and recent activity, report aggregates, charts and authorized audit entries.

**Dependencies** [02](MODULE_02.md) provides audit capture and account scope. [03](MODULE_03.md) provides lookup and staff data. [04](MODULE_04.md) and [05](MODULE_05.md) provide dashboard screen composition and complaint/assignment history. [06](MODULE_06.md) provides committed review outcomes. This module owns aggregate definitions and the audit viewer.

## Functionality, frontend, and backend

- **Dashboard integration.** In React, connect resident charts/counts, recent complaints and quick actions to owner-scoped data. Connect the staff dashboard to authorized assigned work. Build the admin dashboard with complaint, in-progress, resolution, and active-staff readouts using approved definitions.
- **Reports & Analytics.** Build date, status, category, priority, and technician filters where applicable. Use Recharts for responsive line, bar, and donut views with labels, legends and tabular fallback. Include exports only if the optional contract is approved.
- **Audit Logs.** Display paginated admin-only entries with actor/action filters. Express reads sanitized audit projections written by 02 and later domain mutations. Keep chronology and allowlisted sorting stable.
- **Aggregate policy.** Express scopes before aggregating, shares lifecycle status groups across reports and dashboards, and uses committed records. Confirm report time source, resolution-rate formula, requested versus confirmed priority attribution, historical versus current technician attribution and reopened-ticket treatment in the [decision register](../MODULE_IMPLEMENTATION_PLAN.md#remaining-decisions).

## API requirements

| Operation | Access, input, and result |
| --- | --- |
| `GET /dashboard` | Authenticated, role-scoped `from`/`to` → 200 metrics. |
| `GET /reports/summary` | Admin, `from`, `to`, `status`, `categoryId`, `priorityId`, `staffId` where applicable → 200 aggregates. The approved filters reconcile PDF pp. 15 and 48 and extend priority filtering. |
| `GET /audit-logs` | Admin, `actorId`, `action`, pagination → 200 audit entries. |

Accept ISO 8601 date bounds with an offset, normalize to UTC, and use an inclusive start and exclusive end. Validate bounds and status against the lifecycle allowlist. Require positive valid IDs and correctly typed referenced records for category, priority, and staff, preserving historical references to inactive records. Reject unsupported parameters and apply all filters inside the authorized scope. See the [filter matrix](../MODULE_IMPLEMENTATION_PLAN.md#module-7--dashboards-reporting-and-audit).

## PostgreSQL, security, and exit checks

Read committed data from `complaints`, `status_history`, `complaint_assignments`, staff/account and lookup tables, and `feedback` when required by the metric. Read `audit_logs` through existing actor/entity/date indexes. Check one-to-many joins to prevent double counts and review query plans before adding indexes. Use parameterized predicates and explicit response shapes.

Test T16 with known fixture totals, role denial, every filter and combinations, date boundaries, reopened data, audit redaction, chart labels/fallback, and representative query plans. PDF pp. 6, 12, 15–18, 27–30, 40, 48–49, 55–57.
