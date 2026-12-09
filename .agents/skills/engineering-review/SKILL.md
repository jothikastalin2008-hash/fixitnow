---
name: engineering-review
description: Review FixItNow changes for engineering standards, cross-layer correctness, secure coding, and verification gaps before merge or release.
---

# FixItNow engineering review

Read [engineering standards](../../../docs/ENGINEERING_STANDARDS.md), [security standards](../../../docs/SECURITY_STANDARDS.md), and the relevant domain skill. Use [product context](../../../PROJECT_CONTEXT.md) to distinguish documented requirements from open decisions.

1. Trace the changed behavior through its normal entry point. For a cross-tier change, follow the request from React through Express to the affected PostgreSQL reads or writes. Verify that callers, the API contract, and existing records remain compatible.
2. For a protected operation, locate the verified-account check, actor and resource scope, and input allowlist. For lists and reports, check that scope applies before counts and pagination. For uploads, review bounded input, private storage, and authorization of the read path.
3. For ticket or account writes, locate where invariants are rechecked at write time. Examine transaction ownership, relevant history and audit writes, constraints, concurrent requests, and failure after an external side effect. Check that each test observes the behavior it claims to verify.
4. Review readability, duplicated policy, and dependency changes. Prefer a local correction for a local issue. Report findings by impact with a file and line, an affected workflow, and the smallest practical correction. Record checks run and any gaps. Keep review fixtures harmless and isolated from real user data.
