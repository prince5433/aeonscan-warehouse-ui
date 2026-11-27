# AI assistance and verification

This project was developed with OpenAI Codex assistance. The candidate requested planning first, then authorized implementation, testing, documentation and public GitHub repositories. The candidate preferred Node.js tooling where the assignment left a choice; the required Django REST Framework API was preserved. Hosting was initially deferred, then completed through the candidate's Render dashboard with step-by-step assistance.

## Actual workflow

- Read the supplied `Design_Round.md` and separated its mandatory stack/workflows/deliverables from discretionary design decisions.
- Used Codex to implement the React/TypeScript interface, Django models/API/permissions, migrations, idempotent data seeding, Node.js development helper, Playwright suite and documentation.
- Consulted official Django transaction, DRF authentication, Vite configuration and Playwright reporter documentation. Consulted hosting documentation for planning only; no hosting result is implied.
- Used local shell tooling for dependency installation, production builds, actual API/browser tests and GitHub CLI repository publication.
- After implementation and verification, the candidate requested splitting the published snapshots into logical commits with consistent message prefixes. The history was regrouped and pushed in parts, with the original commits preserved in local backup branches and bundles. These grouped commits do not represent separate implementation sessions or separate test runs.
- The candidate created the free PostgreSQL, Django web service and static UI through Render. Codex prepared a gitignored private environment file, verified the public API and detected missing hosted CORS/SPA routing settings. The candidate applied the CORS and rewrite changes. Codex then ran the existing Playwright suite against the actual HTTPS UI/API with the private hosted credentials, without starting local servers; outcomes are recorded in `TEST_RESULTS.md`.
- The form requested 30-day availability, so the candidate created a Neon Free PostgreSQL project and Codex migrated a read-only snapshot of the existing Render data. Private backups, record-digest comparisons, TLS checks and all three demo password/role checks verified the copy. Login sessions were intentionally excluded. After the candidate updated Render's `DATABASE_URL`, Codex confirmed a newly issued hosted login session existed in Neon, then reran the hosted Playwright suite. Public docs and final submission hashes were updated; secrets and migration backups remain gitignored.

## Concrete verification and corrections

- Ran Django system checks and migrations against a new SQLite database.
- Executed backend tests including two concurrent attempts to occupy one slot. The first run exposed the different lock behaviour of Django's shared in-memory SQLite test database. Changed the test database to a disposable file-backed SQLite database, then reran the suite; this preserves the actual contention scenario rather than removing the assertion.
- Verified that stock and operation/history updates share a transaction, and that a stale unload confirmation includes a pallet ID rather than only a slot code.
- Added session revocation checks for password resets and removed account access; passwords and raw bearer tokens are not returned by user-list endpoints.
- Executed TypeScript compilation and Vite's production build. Actual Playwright results and any further observed corrections are recorded in `TEST_RESULTS.md`.
- The first full browser run found a password input whose accessible label accidentally included its help text. Separated the help text and connected it using `aria-describedby`. A subsequent run identified a real desktop layout issue: Sign out was below the viewport in the fixed sidebar on a 720px-tall screen. Added sidebar scrolling and a compact short-screen layout. Also bundled fonts locally, used DOM readiness for reload, and selected the role dropdown through its accessible combobox role. Reran the integration suite after these corrections.
- Kept generated local credentials/database files out of Git and disabled browser traces because they can capture login request bodies. Hosted passwords are not embedded in source, tests, docs or logs.

## Ownership and remaining uncertainty

No other person's completed assessment or application template was used. Third-party library attribution is in the README. The candidate must understand and be able to explain the submitted source, assumptions, security trade-offs and test limitations without AI assistance.

Hosted availability is verified only at recorded test times. Free-tier idle wake-up latency, future availability and quota exhaustion are not controlled by the application. Neon removes the original database's fixed expiry but does not provide an uptime guarantee on its Free plan. Automated tests cover selected workflows and are not a substitute for understanding the code or a comprehensive security review. No unexecuted test is described as passing.
