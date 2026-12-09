---
name: deployment
description: Prepare or verify FixItNow release builds, staging, configuration, migrations, monitoring, backups, and recovery.
---

# FixItNow deployment

Read the [release workflow](../../../DEVELOPMENT_WORKFLOW.md#verification-and-release), [security standards](../../../docs/SECURITY_STANDARDS.md), and PDF page 58. Confirm the target environment and release authorization before any mutation.

- Serve static React assets and `/api/v1` via a same-origin TLS reverse proxy. Keep PostgreSQL and media storage private, use the approved SMTP sender, and isolate each environment's data and credentials.
- Commit placeholder-only `env.example` templates and manage real credentials through the environment's approved secret store. Treat frontend variables as public. Run the API and migrations under separate database roles.
- Build and test from lockfiles. Review dependency and secret scan results. Run reviewed migrations as an explicit release step. Exercise staging health, login, ticket creation, and release-specific behavior. Record the revision, migration state, and rollback procedure.
- Monitor API failures and latency, database pool utilization, storage, email, and backup failures. Rehearse encrypted backup recovery. Confirm or revise the proposed daily backup, monthly restore exercise, 24-hour RPO, and four-hour RTO against the actual environment.
- Record provider and retention decisions in the project docs. Report release blockers, including unresolved findings, missing access, and unverified restores, with evidence.
