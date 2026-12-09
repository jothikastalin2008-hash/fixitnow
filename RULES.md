# FixItNow implementation rules

Read [engineering standards](docs/ENGINEERING_STANDARDS.md) for SOLID, DRY, readability, and reliability. Use [security standards](docs/SECURITY_STANDARDS.md) for trust boundaries and defensive review, and [repository structure](docs/REPOSITORY_STRUCTURE.md) for code placement.

## Application boundaries

- Compose role layouts and feature views from shared React components. Read the session through the auth provider and send requests through feature API modules using the shared Axios client.
- Compose applicable security middleware and validation before handlers run. Controllers translate HTTP, services decide policy and own transactions, repositories run scoped SQL, and adapters handle external systems.
- Enforce actor and resource access for each protected operation. Include lists, detail views, history, alerts, reports, and media. Apply scope before pagination, counts, and aggregation.
- Commit ticket state, assignment changes, relevant history, audit, and in-app alerts together. Deliver optional email after commit and handle delivery failures independently.

## Contracts and data

- Maintain versioned `/api/v1` contracts with explicit shapes, status codes, and access rules. Update validators, callers, OpenAPI, Postman, and affected integration checks together.
- Bind query values and allowlist dynamic sorting. Use ordered migrations and repeatable reference seeds with stable keys. Preserve historical references when an account or lookup is deactivated.
- Protect assignment, status updates, and other concurrent writes with transaction-level checks and database constraints. Use the same transaction client for every related repository call.
- Keep human-facing complaint references distinct from database IDs. Document a lossless representation for PostgreSQL `bigint` at the API boundary before wiring callers.

## Interface and review

- Use shared teal tokens and accessible components. Cover loading, empty, success, error, and permission states. Keep labels, status text, and focus visible.
- Verify the normal entry point and changed edge cases with isolated fixtures. Review the diff and record contract changes, test evidence, and verification gaps using the [workflow](DEVELOPMENT_WORKFLOW.md).
- Log correlation IDs and redacted operational context. Use synthetic data in fixtures, screenshots, and published artifacts.
