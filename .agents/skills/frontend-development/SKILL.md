---
name: frontend-development
description: Build or modify FixItNow React pages, role layouts, routing, session state, and shared frontend components.
---

# FixItNow frontend development

Read [project context](../../../PROJECT_CONTEXT.md) and PDF pages 16–18 and 29–30 for routes and interactions. Follow the [folder layout](../../../docs/REPOSITORY_STRUCTURE.md) and [JavaScript standards](../../../docs/ENGINEERING_STANDARDS.md). Use the stack components listed in project context as each slice needs them.

- Separate auth and shared pages from role pages. Let the auth provider resolve `GET /api/v1/auth/me` before redirecting to a role shell. Clear local session state on logout or confirmed expiry.
- Reuse the shell, tables, status chips, dialogs, form fields, and skeletons when their behavior matches. Render user content as text and keep secrets out of public Vite configuration.
- Read scoped data through feature API modules. Use server pagination, build timelines from persisted history, and keep dashboard grouping aligned with approved report definitions. Show loading, empty, denied, and failure states.
- Associate field errors with controls, preserve entered values on recoverable failures, block duplicate submissions while pending, and refresh affected data after success. Announce outcomes and discard stale data after an account or filter change.
- Use [API integration](../api-integration/SKILL.md) for contracts and [UI/UX design](../ui-ux-design/SKILL.md) for visuals. Exercise the role's normal route, session expiry, keyboard operation, and a narrow layout.
