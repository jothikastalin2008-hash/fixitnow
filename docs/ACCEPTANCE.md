# Acceptance criteria

These scenarios come from PDF page 57. The initial T17 passed for Module 01. T01, T02, T03 with a verified Staff fixture, T13, and T15 passed for Module 02. Other cases remain planned for their owning modules.

| ID | Scenario | Expected outcome |
| --- | --- | --- |
| T01 | Register an existing email | 409 and only one user record |
| T02 | Login as an unverified account | 403 and no session |
| T03 | Login as valid staff | 200 and staff dashboard |
| T04 | Resident reads another resident's ticket | 404 and no exposed ticket data |
| T05 | Submit a valid complaint | 201, Pending status, and initial history |
| T06 | Assign staff with the wrong specialization | 422 and no assignment |
| T07 | Two requests assign the same complaint concurrently | One active assignment and one conflict |
| T08 | Staff updates an unassigned complaint | 404 or 403 and no mutation |
| T09 | Resolve without repair evidence | 409 and status stays In Progress |
| T10 | Confirm a resolved complaint | Closed status, history, and alert |
| T11 | Reopen within the approved window | Verified status and persisted reason |
| T12 | Repeat feedback submission | 409 and one feedback row |
| T13 | Reset with an expired token | 422 and password unchanged |
| T14 | Upload a harmless fixture with disallowed file content and an image extension | 415 and no accessible file |
| T15 | Send a protected mutation without CSRF | 403 and no change |
| T16 | Compare report totals to known seeded data | Totals match the fixture |
| T17 | Use mobile navigation | No page overflow and keyboard navigation works |

The Module 01 working tree was verified with Chrome and Playwright on Windows at 320 px using the landing page and each workspace preview. The skip link, drawer controls, focus return on Escape, guide navigation, and table sorting worked by keyboard. All tested pages fit the viewport and the checked pages had zero axe WCAG A/AA violations. See the [verification record](modules/MODULE_01.md#verification-record).

The Module 02 identity checks used disposable PostgreSQL, loopback SMTP, and generated Resident, Staff, and Admin accounts. T01 returned 409 with one account. T02 returned 403 without a cookie. T03 returned 200 and routed verified Staff to `/staff`. T13 returned 422 and retained the original password. T15 denied missing or incorrect CSRF with 403 and retained the prior profile. T03 will be repeated after onboarding and dashboard integration. See the [verification record](modules/MODULE_02.md#verification-record).

Record case ID, revision, environment, role, fixture, expected and observed results, pass or fail, and sanitized evidence. Mark pending cases as planned or blocked and give the specific reason. Check integration outcomes in the database when the assertion concerns persistence, and use the browser for user-visible behavior.
