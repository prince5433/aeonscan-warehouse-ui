# Submission checklist

Deadline: **1 December 2026, 11:59 PM IST**. The organizer permits only one form submission; verify all fields before sending.

| Deliverable | Value / state |
| --- | --- |
| Public UI repository | https://github.com/prince5433/aeonscan-warehouse-ui |
| Public API repository | https://github.com/prince5433/aeonscan-warehouse-api |
| UI commit | Obtain full SHA with `git rev-parse HEAD` in the UI repository after final changes |
| API commit | `bb509f128d6952368b07c679434319490e45ff5e` |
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

Never paste passwords into public docs or confuse local credentials with hosted credentials. Keep the demo accessible for at least **30 days after the actual form submission** (through at least 28 December 2026 if submitted on 28 November), monitor quotas and report limitations honestly. The active persistent database is Neon PostgreSQL 18, migrated from Render with unchanged demo passwords and public URLs.

Disclose Render Free API sleep (after 15 minutes idle, with wake-up taking about a minute), shared Render quotas and Neon scale-to-zero/usage quotas. Neon Free has no fixed expiry; its current limits include 1 GB storage and 100 CU-hours per project/month. Historical sample rows are synthetic. Idle cold-start timing was not benchmarked. See `TEST_RESULTS.md` for actual hosted execution results.

Before sending the form, obtain the UI's final full commit SHA, copy each hosted password privately, review the requested candidate declaration and open every public link once more. The form has **not** been submitted by the agent.
