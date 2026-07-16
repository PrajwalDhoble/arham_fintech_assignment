# Mock BSE API (Part A)

Simulates two upstreams described in the brief:

1. **BSE Exchange API** — `/api/clients`, `/api/trades`
   - Paginated (`page`, `pageSize`)
   - Supports incremental pulls via `since=<epoch ms>` (only returns records
     whose `updatedAt >= since`) - trades additionally filterable by
     `clientId`, `from`, `to`
   - Per-page delay is derived from `TOTAL_PULL_MS` so a **full** pull takes
     roughly that long in aggregate, but any **single page** never exceeds
     `MAX_PAGE_DELAY_MS` (default 28s, safely under the 30s timeout in the brief)
   - ~`FAILURE_RATE` (default 20%) of page requests return `503
     BSE_UPSTREAM_FAILURE` to simulate a mid-pull failure

2. **Internal application API** — `/api/internal/employees`,
   `/api/internal/mappings`
   - No delay, no simulated failures (~20 employees, full mapping table)

## Setup

```bash
cd mock-bse-api
npm install
cp .env.example .env
npm run dev
```

Runs on `http://localhost:4001` by default.

## Tuning the simulation live

```bash
curl http://localhost:4001/api/admin/config
curl -X PATCH http://localhost:4001/api/admin/config \
  -H "Content-Type: application/json" \
  -d '{"totalPullMs": 600000, "failureRate": 0.2}'
```

Set `totalPullMs` to `600000` (10 minutes) before your final demo/recording to
prove the portal (Part B) still meets the "<1s screen load" requirement while
this is running in the background.

## Example calls

```bash
curl "http://localhost:4001/api/clients?page=1&pageSize=50"
curl "http://localhost:4001/api/trades?page=1&pageSize=100&clientId=CLI00001"
curl "http://localhost:4001/api/internal/employees"
curl "http://localhost:4001/api/internal/mappings"
```
