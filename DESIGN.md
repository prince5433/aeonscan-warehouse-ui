# Design and engineering decisions

## Interpretation

There is one warehouse, one shuttle and 24 storage locations. A1 is a transfer point, not a stored pallet position. Loading creates a pallet in a selected free slot immediately; unloading frees its slot immediately and ends its membership in current stock. Removed pallets and movement records remain available for audit. Quantity counts individual units and must be an integer from 1 to 1,000,000.

The specified React + TypeScript / Django REST Framework stack is retained. Node.js handles frontend tooling and local orchestration. Hosted operation is prepared for PostgreSQL; SQLite remains fully supported for evaluation. There is no Node replacement for the required Django API.

## Architecture and relationships

```mermaid
flowchart LR
  UI[React UI] -->|HTTPS JSON + bearer session| API[Django REST Framework]
  API --> DB[(SQLite local / PostgreSQL hosted)]
  UI -->|2 second active polling| API
```

- `User`: Django account plus one role (admin, auditor or technician), active flag and hashed password.
- `LoginSession`: SHA-256 hash of a random 48-byte bearer token, user and 8-hour expiry. Multiple sessions per user are supported.
- `Warehouse`: singleton metadata row; stock/admin mutations lock it on PostgreSQL.
- `Location`: 24 unique two-character storage codes, created by seed. A1 exists only in the returned map representation.
- `Pallet`: immutable load details, unique current location, load time and optional unload time. Location becomes null when stock leaves.
- `Operation`: load/unload event, pallet, source/destination storage location, actor and timestamp. Historical pallets are retained.
- `DailyOccupancy`: unique IST date, final count and synthetic marker.
- `Shuttle`: persisted identifier, status and constrained battery percentage.

The API has explicit endpoints for authentication, floor, stock operations, audit dashboard, shuttle and user management. The frontend separates API/types, role-aware routes and feature components. TanStack Query handles server state and periodic refresh. UI state stores selected location, search input and in-progress dialogs, rather than duplicating warehouse stock.

## Stock invariants and failure handling

1. A slot holds at most one active pallet, enforced by a one-to-one database relationship.
2. Pallet number and barcode are trimmed, case-sensitive and unique among active stock. They may be reused after unloading. Required string lengths are bounded.
3. A1 cannot be selected as storage. Unknown/out-of-range locations are rejected.
4. Load/unload, operation record and today's occupancy update commit in one transaction.
5. On PostgreSQL, the singleton row lock serializes stock operations. On SQLite, `BEGIN IMMEDIATE` acquires the write reservation before reads; a busy timeout handles ordinary contention. A remaining database-lock conflict returns 409 with a retry message. Database uniqueness constraints are a final safeguard.
6. Unload requires the pallet ID that the operator reviewed. A location being emptied and refilled in another session must not cause an old confirmation to unload the replacement pallet.
7. Full warehouse, occupied destination, duplicate active identifiers and already empty locations yield clear validation/conflict responses. No overwrite/automatic eviction occurs.
8. Buttons are disabled during submissions. A request timeout is not proof that the server rolled back; polling reveals authoritative stock. Automatic mutation retries are deliberately avoided.

Operations finish immediately. Shuttle status/battery are informational; loading is not blocked by simulated battery/status rules not present in the assignment. Pallet relocation, partial quantity removal and product editing are deferred.

## Permissions and account lifecycle

Backend permission classes are the authority. Every authenticated role can inspect the floor, pallet details and shuttle. Admins/technicians mutate stock; admins/auditors read the dashboard; only admins manage users. Navigation and controls reflect these same permissions. Hidden UI controls are not relied upon for access control.

Admins can create accounts, assign any of the three roles, reset passwords and deactivate/reactivate accounts. Deactivation replaces destructive user deletion so audit authorship survives. Role changes take effect on the next authenticated request because authentication reads the user from the database. Password resets and deactivation revoke every session belonging to that user. A single session logout revokes only that session. The last active admin cannot be deactivated or demoted; the check and update run under a serialization lock.

Login errors are generic. Login is throttled to 60 attempts/minute per source IP using Django's local-memory cache. This is a small-demo safeguard; distributed throttling and per-account progressive lockout are deferred. Passwords use Django's password hashing/validators, require at least 12 characters, cap at 128 and reject whitespace. Demo seed credentials must additionally be different for each role and come from environment variables.

## Authentication choice

Opaque bearer tokens avoid cross-site cookie restrictions for a separately hosted static UI and Django API. Tokens are generated with Python's cryptographic `secrets` module, and only hashes are stored in the database. The browser stores the raw token in `sessionStorage`, giving tab-lifetime persistence; closing a tab drops its client copy. There is no public signup, refresh token or password recovery email service.

This approach trades simpler cross-origin deployment for JavaScript-readable tokens: an XSS flaw could expose a token. The app does not inject user HTML, React escapes text, and sessions expire after eight hours. A production deployment would consider same-origin HttpOnly cookie sessions and a stronger CSP. CORS permits only configured origins, but does not replace authentication. HTTPS is mandatory on hosting. The local development secret is refused when debug is false unless a real secret is supplied.

## Live map and mobile interaction

The full floor is returned in one small response and polled every two seconds while active. Successful mutations immediately invalidate queries. Returning focus triggers refresh. Under ordinary local/network conditions this provides the requested five-second visibility; suspended/background tabs, offline devices and cold starts cannot guarantee that bound. On connection failure the last map remains visible with a warning and stock actions disabled. Recovered polling clears the warning.

Green/red cells also have `Free`/`Occupied` text and icons. A1 has its own colour and transfer label. Selecting a slot shows current details; unload opens a confirmation for a specific pallet snapshot. Native modal dialogs trap focus and support Escape. A compact top navigation replaces the desktop sidebar on phones. Wide data tables scroll within their own container.

## Seven-day occupancy definition

Days are calendar days in **Asia/Kolkata (IST)**, not rolling 24-hour buckets. Each completed stock mutation upserts the day's resulting occupied count in the same transaction. After a day ends, its final mutation count is that day's end-of-day occupancy. No cron is needed: days with no movements carry forward the most recent prior value; if no prior record exists, the baseline is zero. Free capacity is always `24 - occupied`. Today always reads live stock.

Fresh seed creates six reproducible synthetic counts relative to the seed date: `7, 9, 8, 12, 11, 9`. The current warehouse initially has ten synthetic pallets; today's chart point comes from those actual current records. Synthetic past counts illustrate the chart and are **not reconstructed movements of the seeded pallets**. Seed never overwrites an existing day. If an actual movement happens on a synthetic day, the actual daily count replaces that sample and clears its synthetic flag. API points disclose `source` (`synthetic`, `recorded`, `carried_forward`, `live`), and the UI explains the distinction.

The inventory table supports inspection by product, pallet number, barcode and location. The dashboard also shows the latest 30 actual load/unload events. Seeded starting pallets intentionally do not pretend to have operator-authored movement records.

## Repeatability, testing and scope

Migrations are committed. Setup consumes the evaluator's exact credential variables, is idempotent and does not clear existing non-demo data. The UI respects environment-selected ports and API URLs. Playwright uses Chromium, has a full JSON reporter, reads all credentials from environment and never starts competing servers. The optional Node `verify` wrapper owns an isolated temporary database and servers for developer verification.

Tests target meaningful integration outcomes: role restrictions at both UI/API, persisted stock changes, duplicate/invalid input rejection, cross-session refresh, user reset/deactivation, mobile sizing and recovery from network errors. Backend tests also exercise concurrent loads and stale unload protection. Passing tests do not establish comprehensive security, production load capacity or hosted availability. See `TEST_RESULTS.md` for actual execution and known gaps.

Infrastructure is intentionally small. The free Render Static Site serves Vite; a separate free Render Python service runs Django/Gunicorn, and Neon PostgreSQL 18 in AWS Oregon stores hosted state over TLS. The direct Neon endpoint supports startup migrations. Django's CORS allowlist contains the exact hosted UI origin. Static routing rewrites `/*` to `/index.html`. Local evaluation remains SQLite. Hosted credentials are private environment values, separate from locally generated credentials.

To meet the form's 30-day availability window, the expiring Render database was moved to Neon Free, which has no fixed expiry. A read-only consistent source snapshot preserved users, password hashes, stock and audit/history records; canonical serialized records matched after import. Login sessions were excluded deliberately. After the candidate changed Render's private `DATABASE_URL`, a new API login session was found by its hash in Neon, confirming the live cutover. No public URL changed. Backups and migration helpers are gitignored because they contain private account data. Final hosted verification is in `TEST_RESULTS.md`.

Free API sleep, shared Render quotas, Neon scale-to-zero and Neon monthly compute/storage/transfer quotas remain deployment limits. Idle cold-start latency was not benchmarked. Maintain the services for at least 30 days after actual submission, monitor usage and do not purchase an uptime upgrade. No paid hosting, hardware simulation, elaborate infrastructure, email integration or unrelated product features are introduced.
