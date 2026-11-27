# AeonScan · Warehouse Intelligence

A working warehouse application for the IIT Bombay full-stack assessment. Inspect a 5×5 floor, move pallets through A1, review capacity, and manage role-based access.

![Warehouse map with live occupancy and pallet inspection](docs/screenshots/warehouse-desktop.png)

- **UI repository:** https://github.com/prince5433/aeonscan-warehouse-ui
- **API repository and setup:** [aeonscan-warehouse-api](https://github.com/prince5433/aeonscan-warehouse-api)
- **Design:** [DESIGN.md](DESIGN.md)
- **AI workflow:** [AI_USAGE.md](AI_USAGE.md)
- **Executed checks:** [TEST_RESULTS.md](TEST_RESULTS.md)
- **Submission checklist:** [SUBMISSION.md](SUBMISSION.md)

- **Hosted UI:** https://aeonscan-warehouse-ui.onrender.com
- **Hosted API:** https://aeonscan-warehouse-api.onrender.com
- **Browser login:** https://aeonscan-warehouse-ui.onrender.com/login
- **API health:** https://aeonscan-warehouse-api.onrender.com/health/

Hosted usernames: `demo_admin`, `demo_auditor`, `demo_technician`. Their three distinct hosted passwords are supplied privately in the submission form, not in this repository. Local generated credentials are separate.

## Stack and runtimes

React 19 + TypeScript, Vite, TanStack Query, React Router, Recharts and Lucide icons. Styling is custom responsive CSS. The API uses Python 3.12, Django 5.2 LTS and Django REST Framework. Node.js is used for UI development, build/test tooling and the cross-platform local orchestration helper.

Verified runtime: **Node 20.20.2**, **npm 10.8.2**, **Python 3.12.10**. Node 20.19+ is required by the selected Vite version. Locked npm and Python dependency versions are committed.

## Quick local start (Node.js helper)

Clone both applications side by side, naming their directories `warehouse-ui` and `warehouse-api`:

```sh
git clone https://github.com/prince5433/aeonscan-warehouse-api.git warehouse-api
git clone https://github.com/prince5433/aeonscan-warehouse-ui.git warehouse-ui
cd warehouse-ui
npm install
npm run dev:setup
npm run dev:all
```

The helper creates a Python virtual environment if needed, installs backend dependencies into a newly created environment, migrates SQLite and runs the idempotent seed. If reusing an existing environment, install/update the API's `requirements.txt` yourself. It starts the UI at **http://127.0.0.1:5173** and API at **http://127.0.0.1:8000**. Ctrl+C stops its servers.

Generated disposable local credentials are stored only in the gitignored `.local/demo-credentials.json`. Open that private file to log in; its passwords are not printed to logs. The three default local usernames are `demo_admin`, `demo_auditor`, `demo_technician`. These are also the required hosted usernames, but **local passwords are not hosted passwords**. A different API checkout can be selected using `API_DIR`.

The helper can load an uncommitted UI `.env` file. Existing shell variables override generated local credentials. The application/API itself does not require the helper for evaluation.

## Evaluator / separate-server setup

Prepare and start the backend using its [README](https://github.com/prince5433/aeonscan-warehouse-api/blob/main/README.md). Set the evaluator's six supplied `EVAL_*` credential variables for both seed and tests. The API's `evaluation.json` runs `python manage.py seed_demo` after migrations.

From this UI repository root:

```sh
npm install
# Set API_BASE_URL, HOST and PORT in your shell as required.
npm start
```

In another shell, with both servers already running:

```sh
npx playwright install chromium
# Set API_BASE_URL, UI_BASE_URL and all six EVAL_* values in this shell.
npm test
```

`npm test` is noninteractive and does not start any servers. It uses Chromium and writes a complete Playwright JSON report. The test suite includes UI journeys and direct API checks against the same running backend; it does not mock successful warehouse operations.

For a self-contained local verification with a fresh isolated database and automatically selected ports:

```sh
npx playwright install chromium
npm run verify
```

On Linux CI use `npx playwright install --with-deps chromium`. `verify` runs Django tests, TypeScript checks, the production build, starts both services, runs Playwright and stops its own services. Its temporary SQLite database is removed afterwards. Its generated local credentials remain private in `.local`.

With local services running, `npm run screenshots` captures the desktop/mobile UI into `docs/screenshots/` using supplied environment credentials or the generated local admin credentials. [Dashboard](docs/screenshots/dashboard.png), [mobile map](docs/screenshots/warehouse-mobile.png), [login](docs/screenshots/login.png) and [shuttle](docs/screenshots/shuttle.png) screenshots are included.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `API_BASE_URL` | API origin, e.g. `http://127.0.0.1:8000`; highest-priority UI API setting |
| `VITE_API_BASE_URL`, `REACT_APP_API_BASE_URL` | Alternative API configuration; first present wins after `API_BASE_URL` |
| `HOST`, `PORT` | Vite development bind host and port; defaults `127.0.0.1`, `5173` |
| `UI_BASE_URL`, `BASE_URL` | Playwright target origin; `UI_BASE_URL` takes precedence |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | Full JSON report filename; default `test-results/results.json` |
| `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD` | Local admin seed/test credentials |
| `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD` | Local auditor seed/test credentials |
| `EVAL_TECHNICIAN_USERNAME`, `EVAL_TECHNICIAN_PASSWORD` | Local technician seed/test credentials |
| `API_DIR` | Optional backend directory for the Node helper |
| `API_PORT` | Backend port for `dev:all`; default `8000` |
| `SQLITE_PATH` | Local API database path; respected by setup/start helpers |

UI API URLs are substituted at Vite startup/build time. Rebuild the static UI after changing its hosted API origin. Use origins without a trailing `/api`, because the client adds that prefix. `.env.example` contains placeholders only.

## Features and roles

| Capability | Admin | Auditor | Technician |
| --- | --- | --- | --- |
| Warehouse map and pallet details | Yes | Yes | Yes |
| Shuttle status | Yes | Yes | Yes |
| Load/unload | Yes | No | Yes |
| Capacity dashboard, inventory search, recent movements | Yes | Yes | No |
| Create users, change roles, reset passwords, deactivate access | Yes | No | No |

Map cells include labels and text as well as free/occupied colours. A1 is a separate transient transfer point. Active sessions poll every two seconds; mutations invalidate cached queries immediately. Mobile layouts keep the entire floor visible.

## Build / hosting

```sh
npm run build
```

Publish `dist/` to an HTTPS static host with an SPA fallback to `index.html`. Set `API_BASE_URL` to the hosted Django origin **before building**. Deploy Django separately on a Python-capable host with persistent PostgreSQL; configure its CORS allowlist with the exact UI origin. A Render blueprint is supplied in the API repository as optional deployment preparation. Do not use an ephemeral hosted SQLite file.

The UI is deployed as a free Render Static Site. Its build reads `API_BASE_URL=https://aeonscan-warehouse-api.onrender.com`; its `/*` → `/index.html` rule uses **Rewrite** so direct client routes and refresh work. The API CORS allowlist includes `https://aeonscan-warehouse-ui.onrender.com`. Django runs on Render in Oregon and connects over TLS to **Neon PostgreSQL 18 in AWS Oregon**. Both providers use free plans; no hosting payment, payment card or custom domain is required by this setup. Hosted verification is recorded in `TEST_RESULTS.md`.

## Known limits

Free Render web services sleep after 15 minutes of inactivity and may take about a minute to wake. The UI shows an API connection error if a request times out; retry after the service wakes. Render workspace quotas are shared with other services. [Neon Free](https://neon.com/pricing) has no fixed time limit and provides 1 GB storage and 100 CU-hours per project/month; compute scales to zero after five minutes idle and quotas can suspend service. Keep the demo available for **at least 30 days after the actual submission**; for a 28 November 2026 submission, maintain it through at least 28 December 2026. Monitor free-tier usage without buying an upgrade. Hosted tests run against active services; idle wake-up timing was not benchmarked.

The original Render database was migrated to Neon before submission, preserving stock, account password hashes and audit/history records. Its scheduled expiry does not affect the active Neon database. Old login sessions were intentionally not copied; sign in again with the same hosted credentials if an old browser tab was open during the switch. Both public application URLs remain unchanged.

Historical seed rows are illustrative and are not a reconstruction of seeded pallet movements. No hardware integration, animation, shuttle status editing, inventory editing/relocation, email password reset or public signup is implemented. Authentication uses 8-hour opaque bearer sessions stored in tab session storage; see [DESIGN.md](DESIGN.md) for trade-offs. The test suite is designed for an isolated seeded evaluation environment, not a live warehouse with concurrent unrelated operators. Its disposable user accounts are deactivated after testing; movement history is retained.

## Attribution

Implementation was created for this assessment with AI assistance. No completed assessment or application template was copied. React, Vite, Django, Django REST Framework, TanStack Query, React Router, Recharts, Lucide and Playwright are third-party libraries under their respective licenses. DM Sans and Manrope are bundled locally through Fontsource (SIL Open Font License); the app makes no Google Fonts requests and has system font fallbacks.
