# Module 02 — Identity, profiles, and account access

**Purpose** Establish identity and safely manage access, recovery, and the current user's profile. **Inputs** Name, normalized email, password, verification/reset or email-change token, profile fields, avatar, and admin activation changes. **Outputs** Pending or verified account, authenticated session and role redirect, updated profile, and append-only audit events.

**Dependencies** [Module 01](MODULE_01.md) for runtime and layouts. Provides account, token, mail, private-media, and audit-write infrastructure. [Module 03](MODULE_03.md) owns technician invitation orchestration and [Module 07](MODULE_07.md) owns the audit viewer.

## Functionality and boundaries

- **Provisioning and authentication.** Use a secure operator CLI for the first admin, with credentials supplied securely at execution and hashed before storage. Public registration creates Residents. Implement email verification and resend, login, session restoration, logout, forgot password, and reset. Resolve the role from `/auth/me` and route to the matching shell.
- **Profile and settings.** Support own name, phone, avatar, and email-alert preference. Keep the registered address until the pending address is verified with an expiring single-use token bound to account and purpose. Refresh the header after changes. Serve avatar bytes privately to the authorized account.
- **Account administration.** Build the Users list with role/active filters and admin-only activation controls. Apply the administrator and technician safeguards below through the existing activation endpoint.

## Frontend and application boundaries

- **React.** Build registration, login, verification/resend, recovery/reset, logout, profile, settings, and Users screens. Reuse [Module 01](MODULE_01.md)'s teal theme, form components, Axios client, and error mapper. At 320 px, keep forms readable and operable by keyboard with visible focus and persistent labels. Associate field errors with inputs, announce status messages, indicate loading, prevent duplicate submits, and preserve applicable non-sensitive input on recoverable failures. Show an explicit pending-email and session-expired state. Resolve `/auth/me` before role redirects and clear stale account and CSRF state on logout or revocation.
- **SOLID, DRY, and Clean Architecture.** Apply the [engineering standards](../ENGINEERING_STANDARDS.md) and [approved repository layout](../REPOSITORY_STRUCTURE.md). Express route middleware handles session checks, role gates, Origin/CSRF, throttling, and multipart limits. Validators normalize and validate allowlisted inputs. Controllers map validated input and service outcomes to the existing HTTP contract. Services own account policy, token use, activation guard decisions and transaction boundaries. Repositories in `backend/src/models/` run parameterized SQL using the service's transaction client. Inject Nodemailer and private storage through adapters. Reuse account validation, token lifecycle, revocation, and audit logic for the flows that need it. Keep the transport and storage details out of the account rules.

## Identity security and sessions

- **Credentials and public responses.** Normalize email and enforce calibrated bcrypt, a 12-character minimum, and a 72-byte UTF-8 maximum. Apply IP and normalized-account limits to login, registration, verification resend, and forgot/reset password flows. For token-only reset calls, use an IP limit and apply the account limit once a valid token identifies the account. Return 429 with retry guidance when limited. Use consistent failure messages and comparable password-check work for unknown accounts and wrong passwords. Return the documented unverified-account 403 only after validating credentials. Use the same public forgot/resend response for eligible, unknown, and ineligible addresses, including SMTP delivery failure. Preserve the PDF's T01 duplicate-registration 409 with a generic conflict message, and record that its status remains an account-existence signal. Apply the [security standards](../SECURITY_STANDARDS.md) for logging and secret handling.
- **JWT and cookies.** Issue a signed 15-minute JWT in a Secure HttpOnly SameSite=Lax cookie whose lifetime matches the token. Verify the configured signing algorithm and signature, subject, issuer, audience, expiry, and token version. Resolve current role, verification, and active status from the account before granting access. Keep JWTs out of response bodies and browser storage. At expiry require sign-in. On logout, clear the cookie using matching cookie scope and reset client session and CSRF state.
- **Login and authenticated CSRF.** Validate the request's trusted `Origin` before issuing a login cookie, including when the browser has no session. Reject cross-origin login and login requests without a trusted Origin under the baseline browser contract. Enforce this server-side independently of Module 01 CORS. For authenticated mutations, fetch the dedicated session-bound token from `GET /auth/csrf`, keep it in session state, and require the matching `X-CSRF-Token` and trusted Origin before mutation. An additional pre-authentication token or Origin fallback requires a decision and contract review.
- **Session revocation.** Increment the stored token version atomically with a successful password reset, account deactivation, and confirmed registered-email change. Check it on every protected call so an older cookie remains rejected after reactivation. After a confirmed email change, clear the confirming client's session and require sign-in with the new verified address. Ordinary profile edits, avatar updates, and a pending email-change request preserve the current session. Define any additional security-sensitive events with the change that introduces them.

## Avatar and SMTP handling

- **Private avatar upload.** Authenticate and authorize the owner before upload processing. Use Multer for one image per avatar request and a limit of 5 MB per image. Allow JPEG, PNG, and WebP only. Detect type from actual bytes, validate the image is structurally decodable within bounded image-processing limits, and reject corrupt, truncated, or mismatched content. Use a server-generated opaque key, with any extension derived from the validated format. Discard client filenames as storage input and store bytes privately. Serve them through the authorized avatar read endpoint using the validated content type. Preserve the existing avatar if replacement fails. Clean up failed replacement objects and retire old objects only after the metadata change commits.
- **Account email.** Use Nodemailer with validated SMTP settings and the configured app origin for verification and recovery links. Send mail after persisting the applicable account/token state. Handle SMTP failures with a sanitized operational error and correlation ID. Use the same public recovery/resend response for delivery success and failure. Let users request a replacement through the existing throttled flows and expire or invalidate superseded tokens according to their purpose. Keep raw tokens, links, SMTP credentials, provider traces, and message bodies out of API responses and logs.

## Administrator controls and module handoff

- **Administrator safeguards.** Reject administrator self-deactivation through the Users action and API. Preserve at least one active, verified Admin capable of signing in. Serialize relevant administrator activation changes, then recheck the acting Admin's authorization and the remaining eligible administrator count in the same transaction as the update. Reject conflicts before writing or revoking sessions. This guards against two concurrent requests deactivating the remaining administrators.
- **Technician deactivation.** Keep the Staff deactivation UI action unavailable and reject the API mutation until Module 03's policy and [Module 05](MODULE_05.md)'s active-assignment check are wired. Treat an unavailable or failed guard as denial. Enable the action only when the check runs consistently with the account update and allocation transaction. Module 03 owns invitations and workforce policy. Module 05 owns assignment state and concurrency. Use verified Staff fixtures for the Module 02 sign-in checks while those integrations are pending.

## API requirements

| Operation | Access, input, and result |
| --- | --- |
| `POST /auth/register` | Public, name/email/password → 201 pending Resident. |
| `POST /auth/verify-email` | Public, token → 200 verified. |
| `POST /auth/login` | Public, email/password → 200 user and session cookie. |
| `GET /auth/me` | Verified active account → 200 current user and role. |
| `POST /auth/forgot-password` | Public, email → 200 generic response. |
| `POST /auth/reset-password` | Public, token/password → 200 reset. |
| `POST /auth/logout` | Authenticated → 204 and clear cookie. |
| `POST /auth/resend-verification` | Public, email → 200 generic response. |
| `GET /profile` | Authenticated owner → 200 profile. |
| `PATCH /profile` | Owner, name/phone/emailAlerts → 200 updated profile. |
| `POST /profile/avatar` | Owner, multipart file → 200 avatar metadata. |
| `GET /users` | Admin, role/active/pagination → 200 users. |
| `PATCH /users/:id/active` | Admin, active flag → 200 account. |
| `GET /auth/csrf` | Approved addition. Authenticated → 200 `data.csrfToken`, with `Cache-Control: no-store`. |
| `GET /profile/avatar` | Approved addition. Owner → 200 authorized file. |
| `POST /profile/email-change` | Approved addition. Owner, new email → 202 request accepted. |
| `POST /profile/email-change/verify` | Approved addition. Owner, token → 200 verified email change. |

## PostgreSQL and atomic writes

- Seed `roles` with Resident, Staff, and Admin. In `users`, enforce unique normalized email, role FK, and indexed role/active state. Store password hash, phone/avatar key, verification timestamp, active flag, token version, email-alert flag and timestamps.
- Create `email_verification_tokens` and `password_reset_tokens` with user FKs, unique 32-byte `bytea` digests, expiry/consumption times, and user/expiry indexes. Bind verification target and purpose. Use 24-hour registration and email-change verification and 30-minute reset expiry. Invalidate superseded tokens for the relevant purpose.
- In one transaction, lock or conditionally consume the eligible token, recheck purpose, account, target, expiry and unused state, and apply the account update with any version increment and applicable audit write. For email change, recheck normalized address uniqueness at confirmation. Roll back token consumption if the account update fails. Allow at most one successful mutation for parallel uses of the same token. Keep SMTP and private object operations outside the transaction.
- Create `audit_logs` with actor, action, entity, time, and sanitized details. Module 07 owns audit reads and presentation. Audit relevant account and activation changes without logging credential or token material.

## Acceptance tests

Run HTTP checks with disposable PostgreSQL, use a controlled clock for expiry, and use isolated mail and storage adapters. Exercise role routing and forms through the browser as well as the API. Follow the [project acceptance criteria](../ACCEPTANCE.md) for case IDs and evidence.

| Area | Positive check | Negative check and observable result |
| --- | --- | --- |
| Registration, authentication, and roles | Register a Resident, verify, sign in and confirm the expected role route. Bootstrap an Admin through the CLI and sign in as a verified Staff fixture for T03. | Duplicate registration returns 409 with one account (T01). Correct credentials on an unverified account return 403 with no cookie (T02). Unknown email and wrong password have equivalent responses. Inactive users receive no session, and injected role/active fields cannot elevate access. |
| Session, logout, and claims | A valid 15-minute cookie returns the current account through `/auth/me`. Check flags, scope, and expiry. Logout clears the cookie and client session. | Expired, wrongly signed, wrong-issuer/audience, and stale-version JWTs fail protected calls. A non-admin cannot read Users or change activation. |
| Recovery and token atomicity | A valid reset changes the password once and permits a fresh login. A valid verification or email-change token updates its intended account once. | Expired reset returns 422 with the password unchanged (T13). Reject expired, replayed, superseded, cross-account, and wrong-purpose tokens. Race two consumes and verify one commit. Induce an account-write failure and verify the token remains unconsumed. |
| Revocation and profile | An owner updates name, phone, preferences, or avatar. A pending email leaves the old address valid. Confirm the new address and sign in with it. | Protected calls with pre-reset, pre-deactivation, or pre-email-change cookies fail. Reactivation leaves old cookies invalid. Duplicate or unverified email changes leave the registered address unchanged. Self-edited role, activation, and direct email fields have no privileged effect. |
| Avatar | Upload a valid JPEG, PNG, or WebP within 5 MB and read it through the authorized endpoint. Verify that storage uses the generated key. | Verify 413 above the cap and 415 for disallowed, spoofed, or malformed image content. Use a harmless path-like filename and verify it cannot influence the key or path. Unauthenticated and cross-account access fail. A failed replacement preserves the prior image and leaves no accessible orphan. |
| CSRF | A login from an approved Origin issues the cookie, and a protected mutation with the session's token and Origin succeeds. | Foreign or missing trusted Origin on login issues no cookie. Missing or mismatched session CSRF token or untrusted Origin on mutation returns 403 with unchanged state (T15). |
| Throttling and SMTP | Requests below approved limits work. A replacement verification or reset request works after a simulated SMTP failure through the existing throttled flow. | Verify IP and account throttling for login, registration, resend, and recovery, with 429 and retry guidance. Compare eligible and unknown/ineligible recovery/resend responses. Simulated SMTP failure exposes no account status, recipient, token, or provider details. |
| Administrator controls | An authorized Admin can deactivate another eligible account when a verified active Admin remains and the account has no blocking policy. | Reject self-deactivation, concurrent requests that could leave no usable Admin, and Staff deactivation with active work or an unavailable/failed assignment guard. Verify denied updates leave activation and token version unchanged. Retest the Staff guard after Modules 03 and 05 integrate. |

## Module completion checklist

- [x] Run the documented build, ESLint, and Prettier checks from Module 01. Apply identity migrations and role seeds to disposable PostgreSQL and verify constraints and the operator-only bootstrap.
- [x] Complete Resident registration, verification, login, recovery, logout, and role routing through React. Verify 320 px layout, keyboard operation, labels, loading, and announced error/status states. Record T01–T03 and retest T03 after staff onboarding and dashboard integration.
- [x] Record expiry, replay, concurrent token-consumption and rollback results. Verify T13 and reject stale cookies after reset, account deactivation, email confirmation, and reactivation as applicable.
- [x] Verify approved profile updates, pending and confirmed email behavior, private avatar read/write, size and content limits, and safe replacement or rollback.
- [x] Record allowed and denied login Origin and authenticated CSRF checks, including T15. Verify 429 behavior and response parity for every approved throttling scope, and exercise recovery under a simulated SMTP failure.
- [x] Exercise Admin authorization, self-deactivation and last-admin protection, and fail-closed Staff deactivation. Record the integrated assignment check as pending until Modules 03 and 05 are ready.
- [x] Confirm OpenAPI and Postman preserve all existing Module 02 methods, paths, request fields and success statuses. Record observed results with revision, role, fixture and environment, plus any unresolved or blocked checks.

## Approved decisions and handoff

The requester approved the Module 02 values on 2026-12-09. The IP and normalized-account limits per 15-minute window are 60/10 for login, 20/5 for registration, and 30/5 each for resend, forgot password, and reset. Token-only reset requests apply the account limit after an eligible token identifies the account. Account IDs are decimal strings. Avatars use private filesystem storage with one image up to 5 MiB, an aggregate request cap of 5 MiB plus 64 KiB, and a 16-megapixel decode limit. Local verification uses loopback SMTP capture. Deployment supplies the real SMTP configuration. Login uses trusted Origin validation and protected mutations use trusted Origin and the session-bound CSRF token.

Ongoing administrator provisioning and staff invitation policy remain future decisions. Staff deactivation fails closed until the assignment guard and account update share the required transaction in Modules 03 and 05. The integrated Staff sign-in retest remains pending onboarding and dashboard integration. See the [implementation plan decision register](../MODULE_IMPLEMENTATION_PLAN.md#remaining-decisions).

## Source alignment

The PDF defines the identity/profile contract, cookie and token baseline, admin activation, upload guards, and T01–T03, T13 and T15. The approved plan adds the CLI bootstrap, CSRF delivery, private avatar read, and two-step email change. This specification makes login Origin protection and administrative lockout safeguards explicit within those routes. See PDF pp. 4–5, 17, 19, 22, 28, 35, 40–44, 49, 52 and 57 and the [Module 02 implementation plan](../MODULE_IMPLEMENTATION_PLAN.md#module-2--identity-profiles-and-account-access).

## Verification record

Verified on 2026-12-09 in the Module 02 working tree based on `55a4e52`, on Windows with Node.js 26.14.0, npm 11.21.3, PostgreSQL 17.12, and Playwright with Chrome. Tests used generated accounts, a controlled clock, a disposable database, private temporary storage, and isolated loopback SMTP capture.

| Area | Entry point | Observed result |
| --- | --- | --- |
| Clean install and tooling | `npm.cmd --prefix backend ci` and each package's `build`, `lint`, and `format:check` | All passed. The backend lockfile install audit reported zero known vulnerabilities. A bcrypt cost 12 sample took 212 ms on the development machine. |
| Foundation and migrations | `npm.cmd --prefix backend test` and `npm.cmd --prefix backend run test:db` | 7 HTTP/runtime and 2 PostgreSQL checks passed. Applied both identity migrations and role seeds, reran idempotently, and verified restricted runtime permissions, rollback, and connection release. |
| Identity and authorization | `npm.cmd --prefix backend run test:identity` | 8 integration tests passed. T01, T02, T03 with a verified Staff fixture, T13, and T15 passed. The suite verified bootstrap idempotency, secure cookie flags, JWT expiry and claims, single-use token races, duplicate email rollback, stale-cookie rejection, all approved rate-limit scopes, SMTP failure response parity, Admin lockout prevention, and fail-closed Staff deactivation. |
| Browser | `$env:PLAYWRIGHT_CHANNEL='chrome'` and `npm.cmd --prefix frontend test` | 8 passed. The 320 px Resident test covered keyboard focus, registration, email verification, sign-in, role denial, profile updates, settings, recovery, stale-tab session expiry, pending and confirmed email change, and sign-out. Axe reported zero WCAG A/AA violations on the scanned registration screen. The verified Staff and Admin fixtures reached their workspaces, and the Admin Users view showed the Staff safeguard. The six Module 01 browser regressions passed. |
| Avatar | Backend identity suite | JPEG, PNG, and WebP uploads and authorized reads returned the validated media type. Oversize, spoofed, and corrupt uploads were rejected. Storage and metadata failures preserved the prior image and removed the unreferenced replacement. |
| API and secrets | OpenAPI schema validation, Postman contract comparison, and source/build scan | OpenAPI validated. All 17 identity operations agreed on method, path, and success status with the Postman collection. Generated credentials were absent from tracked source candidates and frontend assets. |

Duplicate registration retains the documented generic 409 response. Its status exposes an account-existence signal as required for T01. Hosted SMTP and deployment HTTPS termination require release-environment credentials and validation. The local tests exercised real SMTP connections to the isolated capture server.
