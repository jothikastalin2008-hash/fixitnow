# Repository structure

This is the target layout for implementation. Add paths when their phase first needs them. The layout follows PDF page 50 and adds explicit locations for external adapters, API artifacts, and test fixtures. Use the trackable name `env.example` with placeholders when configuration templates are introduced.

```text
Fix_it_now/
  .agents/skills/              # Task-specific agent instructions
  frontend/
    env.example
    package.json
    src/
      main.jsx                 # React mount and providers
      App.jsx                  # Application composition
      routes/                  # Route table and navigation guards
      layouts/                 # Resident, Staff, and Admin shells
      pages/
        auth/
        shared/
        resident/
        staff/
        admin/
      components/              # Reusable UI and form primitives
      context/                 # Session provider
      hooks/                   # Reusable React stateful behavior
      services/                # Axios client and feature API modules
      styles/                  # Theme tokens and responsive CSS
      assets/
      utils/                   # Small pure helpers with clear callers
  backend/
    env.example
    package.json
    src/
      app.js                   # Express app composition for runtime and tests
      server.js                # Startup, listener, and shutdown
      config/                  # Environment, PostgreSQL, and mail configuration
      routes/                  # HTTP routes and middleware composition
      middleware/              # Auth, scope helpers, CSRF, upload limits, errors
      validators/              # Request fields, types, and limits
      controllers/             # Translate HTTP requests and responses
      services/                # Domain policy and transaction boundaries
      models/                  # Parameterized PostgreSQL repositories
      adapters/                # SMTP and private media storage
      utils/                   # Small shared token, error, or logging helpers
    tests/
      fixtures/                # Synthetic API and database test data
  database/
    migrations/                # Ordered, versioned schema changes
    seeds/                     # Repeatable release reference data
  docs/
    api/                       # OpenAPI and Postman when API contracts exist
    ACCEPTANCE.md
    ENGINEERING_STANDARDS.md
    REPOSITORY_STRUCTURE.md
    SECURITY_STANDARDS.md
```

## Request flow and ownership

- React pages compose UI and call feature API modules through the shared Axios client. Route guards and session state control navigation. The API decides access.
- Express composes applicable middleware and request validation at the route boundary. Controllers translate between HTTP and services. Services own lifecycle rules, resource decisions, and transactions. Models run scoped SQL using the caller's transaction client when applicable.
- Keep database constraints and indexes in migrations. Run migrations with a separate role. Keep HTTP and SQL tests on disposable data. Put UI tests alongside the behavior they cover or follow the established frontend test layout once introduced.
- Use adapters for storage and mail so business rules can be exercised with isolated fixtures. Keep environment parsing at startup and runtime secrets on the server.
