# Architecture — Arham Fintech Internal Operations Portal

## Diagram

```
                         ┌──────────────────────────────┐
                         │   PART A — Mock BSE API       │
                         │   (mock-bse-api, :4001)       │
                         │                                │
                         │  /api/clients   (paginated,    │
                         │  /api/trades     slow, ~20%    │
                         │                  mid-pull       │
                         │                  failures)      │
                         │                                │
                         │  /api/internal/employees        │
                         │  /api/internal/mappings         │
                         │        (instant, reliable)      │
                         └───────────────┬────────────────┘
                                         │ HTTP, small pages,
                                         │ ≤29s per request,
                                         │ retried on failure
                                         ▼
        ┌────────────────────────────────────────────────────────┐
        │        PART B BACKEND  (server, :4000)                  │
        │                                                          │
        │   ┌─────────────────┐        ┌──────────────────────┐   │
        │   │ Sync Orchestrator│───────▶│  Sync Engine          │  │
        │   │ (setInterval,     │       │  - resumable cursor   │  │
        │   │  single-flight    │       │  - retry+backoff/page │  │
        │   │  per resource)    │       │  - idempotent upsert  │  │
        │   └─────────────────┘        │  - incremental after   │  │
        │            │                  │    1st full pull       │  │
        │            ▼                  └──────────┬────────────┘  │
        │   ┌───────────────────────────────────────▼───────────┐ │
        │   │              MongoDB (source of truth for reads)   │ │
        │   │  Client · Trade · Employee · Mapping · SyncState   │ │
        │   └───────────────────────┬─────────────────────────┬─┘ │
        │                           │                          │   │
        │                    REST API (reads)          Socket.IO  │
        │                    always <1s, DB-only        emits on  │
        │                    never calls BSE             upsert   │
        └────────────────────────────┬──────────────────┬─────────┘
                                     │                  │
                                     ▼                  ▼
                         ┌──────────────────────────────────┐
                         │  PART B FRONTEND (client, :5173)   │
                         │  Clients / Trades / My Clients /   │
                         │  Employees / Incentives             │
                         │  - fetches REST on mount            │
                         │  - listens on socket, refetches      │
                         │    silently on *:sync events         │
                         └──────────────────────────────────┘
```

## Reasoning, mapped to the hard requirements

**1. "Every screen loads in under 1 second, even if BSE is down."**
The frontend and the REST API never talk to BSE synchronously. Every screen
is served entirely from MongoDB, which is local and fast regardless of BSE's
state. Fetching from BSE is a completely separate, backend-only, asynchronous
process (the Sync Orchestrator) that writes into MongoDB in the background.
If BSE is down, the orchestrator's sync attempts simply fail and get retried
later — users keep seeing the last successfully synced data, with a small
status badge (`SyncStatusBadge`) indicating staleness rather than an error
page.

**2. "When fresh data arrives from BSE, open screens update without a
refresh."**
After every successful batch upsert, the sync engine emits a Socket.IO event
(`clients:sync`, `trades:sync`, `employees:sync`) with a summary. Open
browser tabs listen for these events and silently refetch just the relevant
screen's REST endpoint. We push a *signal*, not the payload itself — this
keeps the socket layer simple and avoids ever having stale/partial data
pushed directly into the UI.

**3. "A full BSE pull takes 5–10 min; requests time out at 30s; ~20% of
pulls fail midway."**
We never issue one long-running request. `syncEngine.js` pulls clients/trades
**page by page** (configurable page size), and the mock API derives a
per-page delay from the configured full-pull duration, capped well under 30s
— so no single request can ever hit the network timeout. Each page fetch
(`bseApiClient.js`) is wrapped in retry + exponential backoff (up to 6
attempts) to absorb the ~20% simulated mid-pull failure rate. If a page still
fails after all retries, that sync *run* stops cleanly (not the process) —
the cursor already saved for prior pages is untouched, and the next
scheduled run resumes from there.

**4. "Correctness when refreshes overlap or pulls fail midway."**
- *Overlap*: `SyncState` (one document per resource) acts as a single-flight
  lock — if a sync for `clients` is already `running`, a new scheduled tick
  is a no-op. A stale-lock timeout (20 min) protects against a crashed
  process leaving a permanent lock.
- *Resumability*: during the **first** full pull, we persist the page cursor
  (`inProgressPage`) after every successful page. A crash mid-pull resumes
  from the next page on restart rather than re-pulling everything.
- *Idempotency*: every write is a MongoDB `updateOne(..., { upsert: true })`
  keyed on the record's natural id (`clientId` / `tradeId`). Retrying a page,
  or reprocessing a page after a crash, can never create a duplicate — it
  just re-applies the same values.
- *Efficiency after the first pull*: once a resource has completed one full
  pull, subsequent runs pass `since=<highWaterMark>` and only pull records
  BSE has actually changed — this is what makes it feasible to poll every
  ~30s even though a full pull can take 10 minutes.

**5. "Users should never see corrupted, duplicated, or contradictory data."**
Because reads only ever hit MongoDB (never BSE directly), and every write
into MongoDB is an idempotent, natural-key upsert, the data a user sees is
always some fully-committed, self-consistent snapshot — never a half-written
page or a duplicate row from a retry.

## Why MongoDB (and not, say, an in-memory cache)?
- Natural fit for upsert-by-key semantics (`updateOne(filter, update,
  {upsert:true})` in a single call, `bulkWrite` for batches).
- Survives backend restarts — the whole point of "resumable pulls" would be
  undermined by an in-memory store.
- `SyncState` living in the same database as the data it's tracking makes
  "cursor + data" updates easy to reason about, without needing a separate
  coordination store.

## Why Socket.IO (and not client-side polling)?
Polling every screen every few seconds would mean N clients × M screens
worth of redundant REST calls, and it caps freshness at the poll interval.
A push model means updates are near-instant and the server controls exactly
when to notify, which is also strictly less load on MongoDB.
