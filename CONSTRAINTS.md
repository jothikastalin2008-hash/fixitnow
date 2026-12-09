# FixItNow scope and constraints

## Product and technology

- Serve one organization with Resident, Staff, and Admin roles. Public registration creates resident accounts. Admins provision staff and admin accounts according to the identity decisions in [project context](PROJECT_CONTEXT.md#open-decisions).
- Use manual assignment and one category specialization per technician. Persist in-app alerts and poll for unread alerts. Email delivery and report exports are optional.
- Payments, inventory, emergency dispatch, and multi-tenant isolation are outside scope. AI classification, auto-assignment, chatbots, push notifications, predictive maintenance, multilingual support, QR intake, and native mobile apps are future features.
- Use React JavaScript with Vite, Express on Node.js, and PostgreSQL 17 or later. Isolate development, test, staging when present, and production data. Serve the production UI and API on one origin. Store timestamps in UTC and display local time.

## Security and data

- Require active, verified accounts for protected actions. Enforce role and resource scope on the API. Administrator authority governs role and activation changes.
- Use HTTPS, production HSTS, a Secure HttpOnly SameSite=Lax session cookie, and CSRF token and Origin checks for mutations. Rate-limit login, registration, and recovery. Apply the detailed controls in [security standards](docs/SECURITY_STANDARDS.md).
- Accept JPEG, PNG, and WebP signatures up to 5 MB per image. Use private storage, opaque storage keys, and authorized reads.
- Preserve referenced user and lookup records on deactivation. Resolve active assignments before deactivating a technician. Preserve append-only history and audit data under the approved retention policy.
- Preserve the source PDF and existing `.gitignore`. Commit placeholder-only `env.example` files when runtime configuration is introduced. Keep local `.env` files ignored.

## Design source

Use PDF pages 29–32 for the teal palette, typography, responsive behavior, and concept artwork. Apply the written role and workflow requirements when interpreting the mockups. Fine text has limited resolution and the original WebP is unavailable in this repository. See [project context](PROJECT_CONTEXT.md) for screens without direct references.
