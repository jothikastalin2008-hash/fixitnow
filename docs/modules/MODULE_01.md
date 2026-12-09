# Module 01 — Platform foundation

**Purpose** Establish the local React–Express–PostgreSQL stack and shared components for the role-based flows. **Inputs** Approved folder layout, runtime versions, placeholder environment settings, and the PDF design reference. **Outputs** Runnable UI and API, health response, migration tooling, and reproducible development commands.

**Dependencies** Node.js LTS, npm, Git, and PostgreSQL 17 or later. All other modules use this foundation. [Overview](MODULE_OVERVIEW.md)

## Functionality and boundaries

- **Public entry and role shells.** Provide the landing entry, shared navigation, and Resident, Staff, and Admin layouts. Supply route composition and Axios integration points for later feature pages. [Module 02](MODULE_02.md) owns authentication, sessions, role redirects, and CSRF token delivery and validation.
- **Design system.** Implement the professional teal palette through CSS and Tailwind tokens, Inter/system typography, reusable buttons, forms, cards, status chips, dialogs, sortable tables, and skeletons. Use Lucide icons with text labels and short Framer Motion transitions that honor reduced motion. Require visible focus, keyboard access, status announcements, and 4.5:1 normal-text contrast. Follow the sidebar/drawer layout and desktop/tablet/mobile breakpoints on pp. 29–30. Verify at 320 px.
- **SOLID, DRY, and Clean Architecture.** Apply the [engineering standards](../ENGINEERING_STANDARDS.md) through the approved [folder structure](../REPOSITORY_STRUCTURE.md). Keep presentation and HTTP translation separate from application policy and database access. Compose Express in `app.js` so HTTP tests can import it independently of the listener, with startup, listener ownership, and shutdown in `server.js`. Reuse theme tokens, UI primitives, the Axios client, error mapping, and one PostgreSQL pool per API process. Introduce domain services and repositories with the features that own them.

## Frontend, backend, and database

| Layer | Requirements |
| --- | --- |
| React | Establish shared route/layout structure, reusable UI states, credential-capable Axios configuration and response/field-error mapping. Give 02 the session and CSRF integration points. |
| Express | Validate environment configuration before listening. Register health and the shared middleware described below. Keep application composition independently testable and centralize HTTP error mapping. |
| PostgreSQL | Use isolated local and test databases, UTF-8, a connection pool, and explicit ordered migrations run with a separate role. Verify runtime connectivity with a restricted application role. Domain tables are introduced by their owning modules. |

## API and runtime controls

| Operation | Inputs and result |
| --- | --- |
| `GET /health` | No input. Return HTTP 200 with basic service health and no infrastructure details. Test PostgreSQL connectivity separately. |

Use the [shared API conventions](MODULE_OVERVIEW.md#api-conventions) for the OpenAPI and Postman health contract. Apply the [security standards](../SECURITY_STANDARDS.md) in the foundation middleware and runtime.

- **CORS.** Use the approved same-origin topology by default. When local frontend and API origins differ, validate an explicit environment-specific allowlist of full origins and permit only needed methods and headers. Enable credentialed CORS only for trusted origins that need it. Reject wildcard and arbitrary origin reflection, and verify allowed and denied preflights.
- **Helmet.** Register Helmet before Express routes. Verify its response headers and configure CSP for the approved application resources. Enable HSTS for the HTTPS environment and keep it off for local HTTP. Coordinate the production HTML headers at the serving layer with [Module 08](MODULE_08.md).
- **Structured request logging.** Emit structured request completion records with a correlation ID, HTTP method, route pattern or safe path, status, and duration. Use the same correlation ID in server error diagnostics. Exclude raw query strings, request bodies, credentials, tokens, cookies, and connection strings.
- **Graceful shutdown and PostgreSQL cleanup.** On `SIGINT` or `SIGTERM`, stop accepting HTTP connections and allow in-flight requests to complete within a bounded grace period. End the pool with `pool.end()` before normal exit and report cleanup errors or timeout. Release any checked-out PostgreSQL client in a `finally` path, including failed requests or migrations.

## Developer setup

- Configure ESLint and Prettier for the React and Express packages. Use ESLint for code and React rules and Prettier for formatting. Commit the configurations, expose documented lint and format-check commands, and use the lockfiles for repeatable installs.
- Supply placeholder-only environment templates for both packages. PDF p. 50 calls these `.env.example` files. Use the approved trackable names `frontend/env.example` and `backend/env.example`, and document copying each to the corresponding local `.env`. List the required settings and keep database and migration credentials out of public Vite configuration.
- Add setup instructions to the root [README](../../README.md) when the scripts exist. Give prerequisites and supported versions, package directories, lockfile install commands, environment template steps, local database and migration setup, start commands and expected URLs, and the build, lint, format-check, test, health, and shutdown commands or checks.

## Module completion checklist

- [x] From a clean checkout, follow the README to install both packages from their lockfiles, configure local environment files, and start the React and Express processes.
- [x] Run the documented build, ESLint, and Prettier check commands. Record zero build errors, lint errors, and formatting differences.
- [x] Open the landing page and each role shell. At 320 px, verify keyboard access, visible focus, and no page-level horizontal overflow for the initial T17 check.
- [x] Verify `GET /health` returns HTTP 200 with the documented body and security headers appropriate to the environment. Record allowed and denied development CORS preflight responses when cross-origin development is enabled.
- [x] Complete an HTTP request and a controlled error check. Confirm the structured request fields, correlation ID, and absence of sensitive values in the resulting logs and error response.
- [x] Run the ordered migration smoke check on a disposable PostgreSQL database and verify connectivity with the restricted runtime role. Check that a deliberately failed operation releases its client.
- [x] Stop the API while a controlled request is in flight. Verify that new connections stop, the request drains within the configured grace period, the pool closes, and the process exits. Record the commands and observed results for all checks.

**Source alignment** PDF pp. 16–22 and 29–32 for stack and UI, p. 42 for API conventions, pp. 49–50 for security and layout, p. 52 for foundation exit checks, p. 57 for T17, and p. 58 for environment and deployment assumptions. See the [Module 01 implementation plan](../MODULE_IMPLEMENTATION_PLAN.md#module-1--platform-foundation).

## Verification record

Verified on 2026-12-09 against the Module 01 working tree on Windows with Node.js 26.14.0, npm 11.21.3, Git 2.56.1, PostgreSQL 17.12, and Chrome via Playwright. The repository had no initial Git revision, so clean setup was exercised from a fresh source snapshot excluding ignored files. The local cluster used loopback port 55432 with distinct development and disposable test databases and roles.

| Check | Command or entry point | Observed result |
| --- | --- | --- |
| Clean setup | `npm.cmd --prefix backend ci`, `npm.cmd --prefix frontend ci`, environment templates, API and Vite startup | Both installed from their lockfiles. The clean snapshot served the landing page, rendered the hero and Resident preview, and proxied `/health` with 200. |
| Build and source checks | `npm.cmd --prefix <package> run build`, `run lint`, `run format:check` | Both packages passed with zero build errors, lint errors, or formatting differences. The npm install audits reported zero known vulnerabilities in the resolved packages. |
| Initial T17 | `$env:PLAYWRIGHT_CHANNEL='chrome'` and `npm.cmd --prefix frontend test` | 6 passed. At 320 px the landing page and all three role shells supported visible keyboard focus, drawer navigation, and no page overflow. Tests exercised sorting, filtering, status retry, and the 768 px and 992 px breakpoints. The scanned pages had zero axe WCAG A/AA violations. |
| Health and headers | `curl.exe -i http://127.0.0.1:3000/health` and `npm.cmd --prefix backend test` | Health returned 200 with `{"data":{"status":"ok"}}`, a correlation ID, and Helmet headers. HTTP omitted HSTS. The automated HTTPS configuration check returned HSTS and directed browsers to upgrade insecure requests. |
| CORS and diagnostic handling | `npm.cmd --prefix backend test` and README preflights with configured development origins | Allowed preflight returned 204 with explicit origin and credentials. Denied origin, method, and header returned 403 without a CORS grant. The controlled 400 and 500 used generic messages. Request and server error logs shared the response correlation ID and omitted synthetic path, query, body, cookie, token, and exception content. |
| Migration and connectivity | `npm.cmd --prefix backend run migrate`, `run db:check`, `run test:db` | Applied `0001_public_schema.sql` and repeated it as a no-op. Concurrent runners serialized. The runtime role connected and was denied access to migration metadata. A failed migration rolled back its preceding DDL and ledger changes. Both pools released checked-out clients after failures. |
| Graceful shutdown | `npm.cmd --prefix backend test`, `run test:db`, native Windows Ctrl+C on the API entry point | The in-flight request held a real PostgreSQL client, new TCP connections were refused, and the request finished with HTTP 200 inside the five-second test grace period. The PostgreSQL session closed and the test process exited 0. Native Ctrl+C separately produced `shutdown_completed` with `poolClosed: true` and exit code 0. Timeout and cleanup errors were also exercised. |

The backend suites passed 7 HTTP and lifecycle checks and 2 PostgreSQL checks. The database-backed shutdown fixture injects the SIGINT event over IPC on Windows and uses SIGTERM on POSIX. The native Windows check exercised the production API entry point. OpenAPI 3.1 validation passed and the Postman health collection parsed. A source and build scan found no generated database passwords and confirmed local environment files are ignored. HTTPS termination and production HTML headers are release work owned by Module 08.
