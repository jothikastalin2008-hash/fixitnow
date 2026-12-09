---
name: backend-development
description: Implement FixItNow Express endpoints, ticket lifecycle services, assignment rules, and transactional domain writes.
---

# FixItNow backend development

Use [project context](../../../PROJECT_CONTEXT.md) and PDF pages 21–28 and 42–48 for lifecycle rules and API contracts. Follow [repository structure](../../../docs/REPOSITORY_STRUCTURE.md) and the [security standards](../../../docs/SECURITY_STANDARDS.md).

- Compose authentication, role controls, and input allowlists for each route. Translate HTTP in controllers and pass explicit arguments to services. Keep queries in `models/` and external effects in adapters.
- Scope reads in SQL before pagination, including counts and reports. Apply ownership or assignment rules to detail, history, notifications, and media.
- Recheck current status, actor and resource scope, required reason, and eligibility at write time. For assignment changes, lock the complaint and retain ended assignments. Require evidence tied to the current work before resolution.
- Use one transaction client for the changed state, history, relevant audit, and in-app alerts. Send optional mail after commit and handle mail failure independently. Plan orphan cleanup if private storage succeeds and the database write fails.
- Map errors centrally and log safe correlation IDs. Use HTTP and disposable database fixtures to verify invalid transitions, cross-account access, concurrent writes, and rollback as applicable.
