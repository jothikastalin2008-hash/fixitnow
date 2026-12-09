---
name: postgresql-database
description: Design and verify FixItNow PostgreSQL migrations, constraints, reference seeds, transaction boundaries, and queries.
---

# FixItNow PostgreSQL database

Use the PDF data dictionary on pages 33–41 and [implementation rules](../../../RULES.md). PostgreSQL 17 or later is the approved target. Apply [security standards](../../../docs/SECURITY_STANDARDS.md) to queries, privileges, configuration, and fixture data.

- Order migrations by dependency and introduce them with their slices. Establish `roles`, `users`, the two token tables, and `audit_logs` for identity. Add `categories`, `priorities`, and `staff_profiles`, followed by `complaints`, `status_history`, and `notifications`. Add `complaint_assignments`, `repair_evidence`, and `feedback` with their workflows.
- Use identity keys, restrictive foreign keys, UTF-8, and `TIMESTAMPTZ(3)` as specified. Store token digests in `bytea` with a 32-byte check. Enforce valid statuses, availability, positive ranks and evidence sizes, unique ticket references, and one feedback row with a rating from 1 to 5.
- Enforce one active assignment with the dictionary's generated unique `active_key` and serialize assignment changes with a complaint row lock. Preserve historical references across reassignment, reopening, and deactivation.
- Seed Resident, Staff, Admin, Electrical, Plumbing, Internet, Cleaning, HVAC, and Low, Medium, High (ranks 1–3) repeatably by stable key. Keep fixtures for development and tests separate from release seeds.
- Index scoped reads for ownership, dates, timelines, active work, notifications, tokens, and audits as workload warrants. Verify clean migrations and upgrades from the previous available schema, plus concurrent constraints and query plans for affected frequent reads.
