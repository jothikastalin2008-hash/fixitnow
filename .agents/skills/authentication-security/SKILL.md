---
name: authentication-security
description: Implement or review FixItNow account verification, sessions, role access, recovery, CSRF, and protected media.
---

# FixItNow authentication and security

Use [project constraints](../../../CONSTRAINTS.md), [security standards](../../../docs/SECURITY_STANDARDS.md), [open decisions](../../../PROJECT_CONTEXT.md#open-decisions), and PDF pages 17, 22, 28, and 49.

- Normalize email and restrict public signup to Resident. Require active and verified accounts for protected requests. Reload the account and role, then enforce the operation's ownership or assignment scope. Keep role and activation under admin control.
- Validate passwords at a minimum of 12 characters and a maximum of 72 UTF-8 bytes before bcrypt hashing with calibrated cost. Apply IP and account throttling for login, signup, and recovery. Use generic recovery and resend responses.
- Issue a signed 15-minute JWT in a Secure HttpOnly SameSite=Lax cookie. Validate algorithm, subject, issuer, audience, expiry, and current token version. Apply Origin and CSRF token checks on mutations. Clear the session cookie and client session on logout.
- Generate cryptographically random single-use verification and reset tokens. Store SHA-256 hashes, expire verification at 24 hours and reset at 30 minutes, and consume the token atomically with the change. Increment the token version on password reset.
- For private media, enforce resource authorization before reading bytes. Apply the upload and response controls in the security standards. Confirm production headers and sanitized logging at the normal API entry point.
- Resolve the applicable bootstrap, invitation, pending email, and CSRF delivery contract before implementation depends on it. Verify expired and used credentials, role and ownership denial, CSRF rejection, and private media access with synthetic fixtures.
