# Arham Fintech — Internal Operations Portal

Take-home submission for the Software Engineer (Internal Operations Portal)
assignment. MERN stack (MongoDB, Express, React, Node) + Socket.IO.

- **Part A** — `mock-bse-api/` — simulates the real BSE feed (slow, paginated,
  ~20% mid-pull failures) plus the fast/reliable internal-app feed
  (employees, mappings).
- **Part B** — `server/` + `client/` — the portal itself. The backend
  continuously syncs from Part A in the background into MongoDB; the API and
  UI only ever read from MongoDB, so every screen is fast and resilient to
  BSE being slow or down.

See **`ARCHITECTURE.md`** for the one-page design doc (diagram + reasoning
against every hard requirement) and **`SCALE_NOTE.md`** for the 100×-volume
discussion.

## Quick start (3 terminals)

### 0. MongoDB
```bash
docker compose up -d          # or point MONGO_URI at any Mongo instance
```

### 1. Part A — Mock BSE API
```bash
cd mock-bse-api
npm install
cp .env.example .env
npm run dev                   # http://localhost:4001
```

### 2. Part B — Backend
```bash
cd server
npm install
cp .env.example .env
npm run dev                   # http://localhost:4000
```
Wait ~10-15s for the first sync to land employees, then in a separate shell:
```bash
npm run seed:users            # prints demo login credentials
```

### 3. Part B — Frontend
```bash
cd client
npm install
cp .env.example .env
npm run dev                   # http://localhost:5173
```

Log in with any Employee ID printed by `seed:users` (e.g. `EMP001` for
management, `EMP004` for a Relationship Manager) and the password from
`server/.env`'s `SEED_USER_PASSWORD` (default `password123`).

## Verifying the hard requirements yourself

- **Sub-1s loads / resilience to BSE being down**: stop `mock-bse-api`
  entirely, reload any portal screen — it still loads instantly from
  MongoDB, with the sync badge turning amber/red.
- **Live updates without refresh**: keep a screen open, let the background
  sync land new/changed data (or `POST /api/sync/trigger` as a management
  user) — the table updates on its own.
- **10-minute full pull / 30s timeout / 20% failures**: in `mock-bse-api`,
  `PATCH /api/admin/config` with `{"totalPullMs": 600000}`, watch
  `GET /api/sync/status` on the backend — pages keep landing safely under the
  timeout, failed pages get retried, and portal screens are unaffected
  throughout.

## Repo layout
```
mock-bse-api/   Part A - mock BSE + internal-app simulator
server/         Part B - Express + MongoDB + Socket.IO backend
client/         Part B - React (Vite) frontend
ARCHITECTURE.md One-page architecture doc (diagram + reasoning)
SCALE_NOTE.md   Running this at 100x data volume
docker-compose.yml  Local MongoDB for development
```

## Deliverables checklist (per the brief)
- [x] Single repo containing both Part A and Part B
- [x] README with setup instructions for each part (this file + per-folder READMEs)
- [x] One-page architecture document (`ARCHITECTURE.md`)
- [x] Note on running at 100x data volume (`SCALE_NOTE.md`)
- [ ] Video demo walkthrough — record after you've run this locally
- [ ] Hosted links (mock API + dashboard) — fill in below once deployed

**Mock BSE API URL:** _add after deploying_
**Internal Dashboard URL:** _add after deploying_
