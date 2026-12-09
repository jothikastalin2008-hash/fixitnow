# FixItNow repository instructions

## Read before implementing

1. Locate the affected roles, workflow, and decisions in [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md). Use the [project PDF](FixItNow_Project_Documentation_Updated.pdf) for the detailed source requirements and design references. Record explicit user decisions that clarify or supersede it.
2. Read [RULES.md](RULES.md), [CONSTRAINTS.md](CONSTRAINTS.md), and the applicable sections of the [engineering standards](docs/ENGINEERING_STANDARDS.md), [security standards](docs/SECURITY_STANDARDS.md), and [repository structure](docs/REPOSITORY_STRUCTURE.md).
3. Identify the phase, expected behavior, and verification entry point using [DEVELOPMENT_WORKFLOW.md](DEVELOPMENT_WORKFLOW.md) and [acceptance criteria](docs/ACCEPTANCE.md). When a policy is unresolved, record the affected behavior and continue independent work.

## Select the relevant skills

| Work | Project skill |
| --- | --- |
| React pages, routes, role layouts, or client state | [Frontend development](.agents/skills/frontend-development/SKILL.md) |
| Express handlers, domain services, or ticket transitions | [Backend development](.agents/skills/backend-development/SKILL.md) |
| SQL, migrations, seeds, or query performance | [PostgreSQL database](.agents/skills/postgresql-database/SKILL.md) |
| Screen design, theme, responsive layout, or accessibility | [UI/UX design](.agents/skills/ui-ux-design/SKILL.md) |
| Identity, authorization, CSRF, or media protection | [Authentication and security](.agents/skills/authentication-security/SKILL.md) |
| REST contracts, Axios, OpenAPI, or Postman | [API integration](.agents/skills/api-integration/SKILL.md) |
| Regressions, debugging, or acceptance evidence | [Testing and debugging](.agents/skills/testing-debugging/SKILL.md) |
| Environment configuration, staging, or release | [Deployment](.agents/skills/deployment/SKILL.md) |
| Cross-layer review, coding standards, or security verification gaps | [Engineering review](.agents/skills/engineering-review/SKILL.md) |

## Implement and verify

Use the domain and API integration skills together when contracts cross tiers. Keep each change to a working slice. Review scope enforcement, validation, error paths, and persistence as applicable. Exercise the normal entry points, record checks actually run, and report unresolved decisions or findings.

The current foundation task covers documentation and directories. Application code and dependency installation start with a subsequent implementation request.
