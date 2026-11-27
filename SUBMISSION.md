# Submission checklist

Deadline: **1 December 2026, 11:59 PM IST**. The organizer permits only one form submission; verify all fields before sending.

| Deliverable | Value / state |
| --- | --- |
| Public UI repository | https://github.com/prince5433/aeonscan-warehouse-ui |
| Public API repository | https://github.com/prince5433/aeonscan-warehouse-api |
| UI commit | Obtain full SHA with `git rev-parse HEAD` in the UI repository after final changes |
| API commit | `e136fe701f6ef544b9b4d6045d4040696d83941a` |
| Hosted HTTPS UI | https://aeonscan-warehouse-ui.onrender.com |
| Hosted HTTPS API | https://aeonscan-warehouse-api.onrender.com |
| Browser login URL | https://aeonscan-warehouse-ui.onrender.com/login |
| Demo usernames | `demo_admin`, `demo_auditor`, `demo_technician` |
| Three hosted passwords | Created and verified; supply each privately in its separate form field |
| Playwright command | `npm test` |
| Primary README path | `README.md` |
| Design / AI docs | Linked from `README.md` |
| Local and hosted tests | See `TEST_RESULTS.md`; all ten hosted Playwright tests passed |
| Form | https://forms.gle/a1ctKxFCq6xQLKu66 |

Never paste local generated passwords into public docs or assume they are the hosted passwords. Use a persistent hosted relational database, verify each role with the submitted credentials, test cross-session updates and cold starts, and keep the demo accessible through 15 December 2026 where free hosting permits. Report free-tier sleep and all known incomplete work honestly.

Hosted services and all three role credentials have been verified through the running Playwright suite. Free API sleep (after 15 minutes idle, with wake-up taking about a minute), shared workspace quotas and the PostgreSQL expiry on **27 December 2026** must be disclosed. Historical sample rows are synthetic. Idle cold-start timing was not benchmarked.

Before sending the form, obtain the UI's final full commit SHA, copy each hosted password privately, review the requested candidate declaration and open every public link once more. The form has **not** been submitted by the agent.
