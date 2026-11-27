# Executed verification

## Final hosted verification (Neon PostgreSQL)

Executed on **28 November 2026 at 12:23 am IST** after switching the live API to Neon PostgreSQL 18. **10 passed, 0 failed, 0 skipped, 0 flaky** in **122.1 seconds** using the unchanged Chromium suite against the real public HTTPS UI/API.

- Final full report: [neon-hosted-playwright-results.json](docs/verification/neon-hosted-playwright-results.json)
- Migration/cutover summary: [neon-migration-summary.json](docs/verification/neon-migration-summary.json)

The existing Playwright command ran with the hosted API/UI base URLs and all six hosted credential values supplied through environment variables. No local servers were started. Checkout paths in the committed report are normalized, and private credentials were checked and absent. All ten scenarios listed below passed again, including stock mutations, session revocation, cross-session refresh, mobile sizing and connection-error recovery.

Before cutover, a private consistent source snapshot and canonical imported-record comparison verified preservation of warehouse stock, account password hashes and history. All three demo roles/passwords were checked on Neon. A fresh login through the public API then produced a session hash in Neon, independently confirming that the live service uses the new database. Old login sessions were not migrated. Public URLs and demo passwords did not change.

Neon Free has no fixed expiry; free-tier compute/storage/network quotas and Render API sleep remain limitations. The candidate must keep the services available for at least 30 days after actual submission and monitor usage. Future availability, idle cold-start timing and quota exhaustion were not benchmarked.

## Initial hosted verification (Render database, before migration)

Executed on **27 November 2026 at 11:33 pm IST** against the real Render UI/API, using Chromium and privately supplied hosted credentials. **10 passed, 0 failed, 0 skipped, 0 flaky**, in **106.2 seconds**.

- UI: https://aeonscan-warehouse-ui.onrender.com
- API: https://aeonscan-warehouse-api.onrender.com
- Login: https://aeonscan-warehouse-ui.onrender.com/login
- Complete recorded JSON report: [hosted-playwright-results.json](docs/verification/hosted-playwright-results.json) (checkout paths normalized; credentials checked and absent).

The existing suite was executed with `node node_modules/@playwright/test/cli.js test` (the command behind `npm test`), `API_BASE_URL` / `UI_BASE_URL` pointing at the public HTTPS services, and all six hosted `EVAL_*` values supplied through environment variables. No local servers were started and no successful warehouse API responses were mocked. The same ten browser scenarios listed below passed. Test stock was unloaded again; disposable user access was deactivated and operation history retained.

At this initial run, the deployed API URL, exact CORS origin and direct login route were separately checked, and persistence used Render PostgreSQL 18 in Oregon. The original database's 27 December 2026 expiry was subsequently removed from the active application by migrating to Neon Free. The historical report above remains unchanged. Idle cold-start timing, future availability and quota exhaustion were not benchmarked.

## Local SQLite verification

Recorded local verification: **27 November 2026, 10:02 PM IST**. Command: `npm run verify`.

| Check | Actual outcome |
| --- | --- |
| Fresh SQLite migrations and environment-driven demo seed | Passed |
| Django system check | Passed, no issues |
| Backend tests | **10 passed**, including concurrent loads |
| TypeScript strict compilation | Passed |
| Vite production build | Passed; initial JS 327.12 kB / 103.34 kB gzip; dashboard separately loaded |
| Chromium Playwright tests | **10 passed, 0 failed, 0 skipped, 0 flaky** |
| Playwright duration | 38.4 seconds |
| Uncommitted full JSON report | `test-results/results.json` |
| Committed execution record | `docs/verification/playwright-results.json` |

The committed JSON copy contains the complete suite/reporter results, with only machine-specific checkout paths normalized. The reporter itself always emits the unmodified full report at `PLAYWRIGHT_JSON_OUTPUT_FILE`, or `test-results/results.json` by default. No failure-only reporting is used.

Runtime: Windows, Python 3.12.10, Node.js 20.20.2, npm 10.8.2, Playwright 1.65.1 with its installed Chromium. Verification used a newly migrated/seeded file-backed SQLite database at a unique temporary path and automatically chosen UI/API ports. The wrapper stopped its servers and removed that temporary database. Tests read disposable credentials from environment; generated local passwords were checked against the report and were absent.

## Browser scenarios actually executed

1. Invalid login, valid admin login, 25 labelled floor cells, A1 explanation, reload persistence and logout.
2. Technician UI load with quantity/details assertions, followed by unload and restored stock count.
3. Auditor dashboard/chart/inventory search; forbidden stock mutation and user administration through the API.
4. Technician direct-route redirect and backend denial of audit/user endpoints.
5. Rejected occupied destination, A1 storage, negative/fractional quantity, duplicate active pallet and stale unload; unchanged stock count.
6. A separate API session loads/unloads while an auditor watches the UI; each map transition appears within the asserted five-second window.
7. Admin creates an account, resets its password, changes role and deactivates access; old sessions are rejected and the updated role is checked through the API.
8. All roles read shuttle data; UI shows persisted identifier and battery.
9. 390×844 mobile viewport: map/pallet inspection, no document horizontal overflow, modal open and Escape close.
10. Simulated warehouse API network loss shows a clear warning, disables new loading and recovers after retry.

## Earlier failures and corrections

- Initial Django run: 9 passed, 1 concurrency error caused by shared in-memory SQLite lock behaviour. A disposable file-backed test database now exercises the real busy-timeout behaviour; subsequent backend runs passed all 10 tests.
- Initial Playwright attempt started before the Chromium download finished: 1 API-only test passed and 9 tests could not launch the browser. Browser installation was completed before the next run.
- Following browser runs exposed a password help/label association issue, a role-dropdown selector mismatch, and a real short-desktop layout bug where Sign out extended below the fixed sidebar. Corrected the accessible password label, used the combobox role locator, enabled sidebar scrolling and compacted its short-screen content. Fonts were also bundled locally to remove third-party font requests. Final run above passed all scenarios.

## Reproduce

After `npm install` and Chromium installation, with the API repository available beside the UI as `warehouse-api`:

```sh
npm run verify
```

For the evaluator's already-running services, set `API_BASE_URL`, `UI_BASE_URL` (or `BASE_URL`), all six `EVAL_*` variables and optionally `PLAYWRIGHT_JSON_OUTPUT_FILE`, then run **`npm test`**. That command does not launch servers. `npx playwright install chromium` is a separate prerequisite.

## Remaining coverage gaps

No real hardware, exhaustive accessibility audit, other browser engine, production load or penetration-test result is claimed. Hosted availability was checked at the test time above; future availability and idle wake-up latency are not guaranteed by this report. Tests assume the seeded isolated warehouse and can create disposable inactive users/movement history; they are not intended for a production database. The ten-test pass is evidence for these scenarios only. GitHub Actions provides an additional fresh Linux environment run; its workflow result is linked from the repository's Actions tab.
