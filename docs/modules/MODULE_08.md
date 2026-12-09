# Module 08 — Release, verification, and operations

**Purpose** Integrate and verify the baseline as a reproducible release candidate and document operating procedures. **Inputs** Modules 01–07, lockfiles, OpenAPI/Postman artifacts, migration chain, approved environment configuration, and synthetic fixtures. **Outputs** Versioned build, acceptance and security evidence, smoke results, recovery instructions and release-readiness status.

**Dependencies** [01](MODULE_01.md), [02](MODULE_02.md), [03](MODULE_03.md), [04](MODULE_04.md), [05](MODULE_05.md), [06](MODULE_06.md), and [07](MODULE_07.md). Environment-specific checks depend on available local or staging infrastructure. Production procedures are candidate handoff documentation.

## Functionality, frontend, and backend

- **Integrated build and React QA.** Use CI with lockfiles for build, lint, unit and integration checks. Review static assets and public config. Exercise each role's workflow, narrow 320 px and wider layouts, mobile drawer, keyboard focus, forms, table behavior, charts, loading/empty/error states, and reduced motion.
- **Express and environment checks.** Verify the intended same-origin TLS reverse proxy, HSTS/CSP, proxy trust, private media, SMTP sender, configuration and redacted logs where the candidate environment permits. Separate environments and credentials. Document monitoring of errors, latency, pool usage, storage, mail, and backup failures, with dependency patching and secret rotation.
- **Recovery and maintenance.** Rehearse clean migration/upgrade and test encrypted restoration and rollback with disposable data. Document retention decisions, encrypted daily backups, monthly restore exercises, and proposed RPO of 24 hours and RTO of four hours. Store backup and restore results separately from planned targets.

## API and database requirements

Reuse 01's health, 02's login, and 04's ticket-creation contracts for candidate smoke tests. Use Postman and UI journeys with Resident, Staff, and Admin fixtures. Package the existing versioned APIs and operational configuration with the release artifacts. Leave feature endpoint ownership with modules 01–07.

Run all PostgreSQL migrations explicitly with the migration role, verify restricted API credentials and reference seeds, and rehearse recovery. Keep staging fixtures synthetic and segregated. Measure proposed common-read p95 below 500 ms at 50 concurrent staging users where access permits. Record unavailable environment-specific evidence.

## Security and release gates

- Run the full [T01–T17 acceptance set](../ACCEPTANCE.md). Include scope and role denial, expired sessions, CSRF/Origin checks, parameterized SQL, safe text rendering, private uploads, throttling, dependency and secret scans, and race and rollback behavior. Resolve critical findings before declaring readiness.
- Record revision, fixture, environment, expected and actual result, evidence, and pass/fail/blocked status. Label a build as a tested candidate only when baseline requirements and mandatory checks have passed. Record incomplete work as preview or blocked status with exact gaps. Day 4 ends with the integration and verification handoff described in the [implementation plan](../MODULE_IMPLEMENTATION_PLAN.md). PDF pp. 49–51, 55–60.
