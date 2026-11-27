# Submission checklist

Deadline: **1 December 2026, 11:59 PM IST**. The organizer permits only one form submission; verify all fields before sending.

| Deliverable | Value / state |
| --- | --- |
| Public UI repository | https://github.com/prince5433/aeonscan-warehouse-ui |
| Public API repository | https://github.com/prince5433/aeonscan-warehouse-api |
| UI commit | Obtain full SHA with `git rev-parse HEAD` in the UI repository after final changes |
| API commit | `4257d1b70a177b4720914021a5f01837ee3288d9` |
| Hosted HTTPS UI | Pending deployment |
| Hosted HTTPS API | Pending deployment |
| Browser login URL | Pending deployment; use hosted UI `/login` |
| Demo usernames | `demo_admin`, `demo_auditor`, `demo_technician` |
| Three hosted passwords | Generate distinct private passwords at deployment; enter separately in the form |
| Playwright command | `npm test` |
| Primary README path | `README.md` |
| Design / AI docs | Linked from `README.md` |
| Local tests | See `TEST_RESULTS.md` |
| Form | https://forms.gle/a1ctKxFCq6xQLKu66 |

Never paste local generated passwords into public docs or assume they are the hosted passwords. Use a persistent hosted relational database, verify each role with the submitted credentials, test cross-session updates and cold starts, and keep the demo accessible through 15 December 2026 where free hosting permits. Report free-tier sleep and all known incomplete work honestly.

**The submission is not complete until hosting and private credentials are populated and verified.** Do not submit this checklist as evidence of a working hosted demo.
