---
name: api-integration
description: Keep FixItNow REST contracts, Axios clients, OpenAPI, and Postman requests aligned across frontend and backend.
---

# FixItNow API integration

Start with the PDF endpoint tables on pages 42–48, [project context](../../../PROJECT_CONTEXT.md) for actor and scope, and the [repository structure](../../../docs/REPOSITORY_STRUCTURE.md) for contract artifacts.

- Document each `/api/v1` operation's authorized actor, resource scope, fields, filters, response, and failure cases. Use JSON for ordinary requests and multipart for image uploads. Centralize credential, CSRF, and error handling in the Axios client.
- Use a `data` envelope and include `meta.page`, `meta.limit`, and `meta.total` for lists. Default to page 1 and limit 20, with a maximum limit of 100. Handle 204 as an empty response.
- Distinguish 401 for missing or expired sessions, 403 for denied actions, 404 for missing or inaccessible resources, 409 for conflicts and invalid transitions, and 422 for field validation. Preserve 413 and 415 for upload errors, 429 for throttling, and generic 500 messages with a correlation ID.
- Keep validators, callers, OpenAPI, Postman examples, and integration checks aligned. Keep the human-readable complaint reference distinct from its persistent ID and preserve ID precision.
- Verify a scoped request, a relevant denied request, and changed filters or multipart behavior. Resolve the affected decisions for report filters, profile email changes, or media links before connecting dependent callers.
