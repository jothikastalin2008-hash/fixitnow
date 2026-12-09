---
name: testing-debugging
description: Reproduce and diagnose FixItNow defects and verify workflow, API, database, responsive, and acceptance behavior.
---

# FixItNow testing and debugging

Use the phase exit checks in [development workflow](../../../DEVELOPMENT_WORKFLOW.md) and the [acceptance criteria](../../../docs/ACCEPTANCE.md) for T01–T17. PDF pages 56–57 supply the source scenarios.

- Reproduce through the normal entry point with the smallest relevant role and synthetic fixture. Record expected and observed outcomes with sanitized request details and a correlation ID. Follow the request to the layer where the invariant fails.
- Use React Testing Library or Playwright for role workflows, keyboard, and narrow layouts. Use HTTP integration checks or Postman for contracts. Use disposable PostgreSQL fixtures for constraints, atomicity, and concurrent writes.
- For ticket mutations, check status, active assignment where relevant, history, audit, and alerts. Verify denied or failed writes leave consistent state. Use duplicate feedback, assignment races, missing evidence, or reopen timing cases when they exercise a changed rule.
- Verify access changes with role mismatch, ownership or assignment mismatch, expired sessions, CSRF denial, and denied media as applicable. Use harmless fixtures and redact logs, screenshots, and other evidence.
- Record the acceptance ID, environment, role, fixture, evidence, and actual outcome. Identify planned, passed, failed, and blocked cases explicitly.
