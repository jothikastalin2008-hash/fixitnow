# FixItNow

FixItNow tracks maintenance requests from resident submission through admin triage, technician repair, and resident confirmation. Module 01 provides the public entry, Resident, Staff, and Admin workspace previews, a live API health page, and the PostgreSQL migration foundation.

## Prerequisites

- [Node.js](https://nodejs.org/en/about/previous-releases) 24.x or 26.x LTS and npm 11.x.
- Git and [PostgreSQL](https://www.postgresql.org/download/) 17 or later with the `psql` client on PATH. Use a local database cluster you administer.
- Chromium for browser tests. Playwright can install its own copy or use a locally installed Chrome.

The frontend uses Vite 7.3 and Rollup's official portable binding for compatibility with Windows Application Control. Tailwind compiles through PostCSS.

## Install and configure

Run from the repository root in PowerShell. On macOS/Linux, use `npm` and `cp` in place of `npm.cmd` and `Copy-Item`.

```powershell
npm.cmd --prefix backend ci
npm.cmd --prefix frontend ci
Copy-Item backend/env.example backend/.env
Copy-Item backend/env.example backend/.env.test
Copy-Item frontend/env.example frontend/.env
```

Run the following once with your local PostgreSQL administrator, replacing `postgres` if needed. If your cluster uses a different port, add `-p <port>`. Enter different passwords for the four login roles when prompted and store them in the corresponding local environment files.

```powershell
psql -h 127.0.0.1 -U postgres -d postgres -f database/setup-local.sql
```

| Setting | Local development | Isolated tests |
| --- | --- | --- |
| `NODE_ENV` | `development` | `test` |
| `DB_HOST` | `127.0.0.1` | `127.0.0.1` |
| `DB_PORT` | `5432` by default | Same cluster port |
| `DB_NAME` | `fixitnow_dev` | `fixitnow_test` |
| `DB_USER` | `fixitnow_app` | `fixitnow_test_app` |
| `DB_PASSWORD` | Development app role password | Test app role password |
| `MIGRATION_DB_USER` | `fixitnow_migrator` | `fixitnow_test_migrator` |
| `MIGRATION_DB_PASSWORD` | Development migration role password | Test migration role password |

The setup script creates separate UTF-8 databases and credentials, revokes public database and application schema access, and grants runtime roles CONNECT and schema USAGE. Later migrations grant operations on their own domain objects. The runner records and checks migration digests in a private schema, serializes concurrent runs, and applies pending files in filename order. Keep applied files immutable and write each SQL file to run inside a transaction managed by the runner.

Backend defaults are `HOST=127.0.0.1`, `PORT=3000`, `APP_ORIGIN=http://localhost:5173`, `DB_SSL=disable`, and `SHUTDOWN_GRACE_MS=10000`. `DB_HOST`, `DB_NAME`, and the credentials for the operation are required. Use `DB_SSL=verify` with a trusted PostgreSQL certificate for TLS. Production requires verified database TLS, an HTTPS `APP_ORIGIN`, and a same-origin HTTPS serving layer. Forward `/health` and `/api/v1` to Express, serve the frontend build and React route fallback, and configure the HTML response's CSP and HSTS at the serving layer in Module 08.

Frontend defaults use the Vite proxy for `/health` and `/api/v1` at `http://127.0.0.1:3000`. Set `DEV_API_TARGET` for a different local backend port. For direct cross-origin development, set `VITE_API_ORIGIN` to the full API origin, `APP_ORIGIN` to the API origin for those direct requests, and `CORS_ORIGINS` to the exact frontend origin or comma-separated full origins. Enable `CORS_CREDENTIALS=true` for allowlisted frontends using the credential-capable client. Module 01 permits cross-origin GET and HEAD on `/health` with safelisted request headers. Keep database and migration settings in the backend environment.

## Run locally

Run the migration explicitly, then verify the runtime role:

```powershell
npm.cmd --prefix backend run migrate
npm.cmd --prefix backend run db:check
```

Start the API and UI in two terminals at the repository root:

```powershell
# Terminal 1
npm.cmd --prefix backend start
# Terminal 2
npm.cmd --prefix frontend run dev
```

Open `http://localhost:5173/`. The role previews also open directly at `/resident`, `/staff`, and `/admin`. `/status` calls the running API through the dev proxy. Use `npm.cmd --prefix backend run dev` for API watch mode.

```powershell
curl.exe -i http://127.0.0.1:3000/health
curl.exe -i http://localhost:5173/health
```

Expect HTTP 200 and `{"data":{"status":"ok"}}`. Responses include `X-Correlation-ID`, Helmet's CSP, and `X-Content-Type-Options: nosniff`. HTTPS configuration adds HSTS. Use the documented `db:check` command to verify database access separately. API requests and checks are described in [OpenAPI](docs/api/openapi.yaml) and the [Postman collection](docs/api/FixItNow.postman_collection.json).

Press Ctrl+C in the API's foreground terminal for graceful shutdown, or send SIGTERM to the Node process on POSIX. The API logs `shutdown_started` and then `shutdown_completed` with `poolClosed: true`. A cleanup error or grace period expiry emits `shutdown_failed` and exits with code 1.

## Build and verify

```powershell
npm.cmd --prefix frontend run build
npm.cmd --prefix backend run build
npm.cmd --prefix frontend run lint
npm.cmd --prefix backend run lint
npm.cmd --prefix frontend run format:check
npm.cmd --prefix backend run format:check
npm.cmd --prefix backend test
npm.cmd --prefix backend run test:db

Push-Location frontend
npx.cmd playwright install chromium
npm.cmd test
Pop-Location
```

The backend build checks the Node entry point and imports its module graph. The database test applies the baseline with the migration role, retries concurrently, exercises denied access through the app role, and verifies atomic rollback and client release. Run it against the disposable database in `backend/.env.test`. The browser suite starts Vite on port 5178 and the API on 3101 using the same test database. Set `PLAYWRIGHT_CHANNEL=chrome` to use an installed Chrome in place of Playwright Chromium.

The HTTP test covers allowed and denied development preflights, HTTPS header configuration, controlled failures, log redaction, and bounded graceful shutdown. To reproduce the preflight against a manually configured CORS allowlist, replace the allowed origin below with your configured frontend origin.

```powershell
curl.exe -i -X OPTIONS http://127.0.0.1:3000/health -H "Origin: http://localhost:5173" -H "Access-Control-Request-Method: GET"
curl.exe -i -X OPTIONS http://127.0.0.1:3000/health -H "Origin: http://localhost:5174" -H "Access-Control-Request-Method: GET"
```

The allowed preflight returns 204 with the explicit origin, and the denied preflight returns 403 without a CORS grant. Use the [Module 01 verification record](docs/modules/MODULE_01.md#verification-record) for the observed results.

## Project references

- [Repository instructions](AGENTS.md), [implementation rules](RULES.md), and [constraints](CONSTRAINTS.md)
- [Project context](PROJECT_CONTEXT.md), [design PDF](FixItNow_Project_Documentation_Updated.pdf), and [development workflow](DEVELOPMENT_WORKFLOW.md)
- [Repository structure](docs/REPOSITORY_STRUCTURE.md), [engineering standards](docs/ENGINEERING_STANDARDS.md), and [security standards](docs/SECURITY_STANDARDS.md)
- [Module overview](docs/modules/MODULE_OVERVIEW.md) and [acceptance criteria](docs/ACCEPTANCE.md)
