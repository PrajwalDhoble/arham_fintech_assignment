# Internal Portal - Backend (Part B API)

Serves the Clients / Trades / My Clients / Employees / Incentives screens
**only from MongoDB**. It never makes a portal user wait on the BSE mock API -
see `../ARCHITECTURE.md` for the full reasoning.

A background orchestrator continuously pulls from the mock BSE API (Part A)
in small, timeout-safe pages, retries failures, and upserts into MongoDB.
When new data lands, it pushes a Socket.IO event so open browser tabs update
live.

## Setup

Requires MongoDB running locally (or a connection string to Atlas / any
Mongo instance).

```bash
cd server
npm install
cp .env.example .env
# edit .env if your Mongo/BSE URLs differ from the defaults
npm run dev
```

Runs on `http://localhost:4000`. On boot it immediately:
1. Syncs employees + mappings from the internal app endpoint (instant)
2. Starts pulling clients + trades from the BSE mock API page by page

Once employees have synced at least once (a few seconds), create demo login
users:

```bash
npm run seed:users
```

This prints a table of `username / role / name` - password for all of them is
whatever `SEED_USER_PASSWORD` is set to in `.env` (default `password123`).
Usernames are the employee IDs, e.g. `EMP001` (management), `EMP004` (RM).

## API surface

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/login` | `{ username, password }` -> `{ token, user }` |
| GET | `/api/clients` | paginated, filters: `city`, `kycStatus`, `search` |
| GET | `/api/trades` | paginated, filters: `clientId`, `from`, `to`, `symbol` |
| GET | `/api/employees` | full employee list |
| GET | `/api/mappings/my-clients` | clients mapped to the logged-in user (or `?employeeId=` for management) |
| GET | `/api/incentives` | own incentive (RM) or all (management) |
| GET | `/api/incentives/:employeeId` | management drill-down |
| GET | `/api/sync/status` | per-resource sync state (for the "last synced" badge) |
| POST | `/api/sync/trigger` | management-only manual re-sync |

All routes except `/api/auth/login` and `/health` require
`Authorization: Bearer <token>`.

## Socket.IO events

Connect to the same origin as the API. Events emitted:
- `clients:sync` — `{ resource, recordsUpserted, at, fullPullComplete }`
- `trades:sync` — same shape
- `employees:sync` — same shape (also covers mapping changes)

The frontend listens for these and refetches the relevant screen's data - it
never polls.
