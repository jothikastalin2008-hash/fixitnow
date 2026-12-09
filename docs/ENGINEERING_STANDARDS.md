# Engineering standards

Use these standards for React JavaScript, Express, PostgreSQL, and their integration. Follow [RULES.md](../RULES.md) for project-specific invariants and [security standards](SECURITY_STANDARDS.md) for defensive controls.

## SOLID and DRY

| Principle | FixItNow application |
| --- | --- |
| Single responsibility | A React page coordinates a screen, an HTTP controller translates the request and response, a service owns business rules, and a repository owns SQL. |
| Open and closed | Introduce a small extension point when a real variation appears. A private-storage adapter can add a provider behind the operations the service already uses. |
| Liskov substitution | Real and test adapters preserve the same observable contract, including errors the caller handles. Check behavior with fixtures that can exercise failures. |
| Interface segregation | Give callers only the operations and input they need. Pass an upload service an authorized resource and validated upload data. |
| Dependency inversion | Keep provider setup in application composition or configuration. Pass external dependencies explicitly where substitution aids testing or supports another provider. |
| DRY | Keep ticket transitions in the backend service, consistency constraints in PostgreSQL, API shapes in the contract, and shared UI values in theme tokens. Reuse rules with the same meaning. Keep frontend validation for feedback and enforce validation on the server. |

Favor direct code (KISS), clear names, and abstractions justified by real use (YAGNI). Prefer small functions with explicit inputs, clear return values, and side effects confined to the layer responsible for them.

## Readable and predictable JavaScript

- Use JavaScript modules and consistent tooling conventions within each package. Use `PascalCase` for React components, `use...` for hooks, and `camelCase` for variables and functions. Use `const` by default and strict equality.
- Use descriptive domain names and explicit request and response fields. Preserve distinctions among missing, empty, zero, and false. Validate configuration and external inputs at their boundaries.
- Prefer `async`/`await` and make failure paths visible. Centralize HTTP error mapping and return safe response details. Keep diagnostic context in redacted server logs.
- Use stable resource identifiers for React list keys. Keep local state near its owner, derive values during render where practical, and clean up effects such as polling. Account for stale responses when filters, users, or routes change.
- Add JSDoc for contracts where meaning, data shape, or failure behavior is difficult to infer. Explain policy and tradeoffs in comments. Use lint and formatting scripts once configured and keep unrelated churn out of the diff.

## Data integrity and operational behavior

- Model invalid data with database constraints where practical. Use stable ordering for paginated reads and review query plans for heavily used filters and dashboards.
- Recheck mutable state inside transactions. Use database constraints and locks for concurrency-sensitive invariants. Consider repeat submissions, network retries, and failures between a database write and an external side effect.
- Keep migrations ordered and review upgrade and recovery behavior. Preserve existing data and caller compatibility when rolling out changes. For breaking contracts, document the transition before changing callers.
- Bound request sizes and collection queries. Record safe correlation IDs and useful failure context. Use synthetic fixtures, check behavior through its normal entry point, and record verification gaps.
