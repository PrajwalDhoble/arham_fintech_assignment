# Internal Portal - Frontend (Part B UI)

React + Vite. Talks only to `server/` (never to the mock BSE API directly),
so screens are fast/consistent regardless of BSE's health.

## Setup

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Runs on `http://localhost:5173`.

## Notes

- `SyncStatusBadge` shows a small live indicator (green = live/synced,
  amber = a background sync is currently running, red = last sync errored -
  in all cases the table below it is still showing the last good data
  instantly, per the brief's hard requirement).
- Every page subscribes to the relevant Socket.IO event(s) (`clients:sync`,
  `trades:sync`, `employees:sync`) and silently refetches when new data has
  landed - no manual refresh needed, no polling loop.
- UI is intentionally plain (no CSS framework) since the brief explicitly
  says UI polish isn't evaluated - the priority was correctness of the data
  flow.
