# Running at 100× Data Volume

Current seed: ~300 clients / ~5,000 trades / 20 employees.
At 100×: ~30,000 clients / ~500,000 trades / ~2,000 employees (a firm this
size is plausible too).

## What breaks first, and the fix

**1. Full-pull duration and page count**
At 500,000 trades and a page size of 100, a full pull is 5,000 pages. Even
at a generous 10-minute full-pull budget, that's ~120ms/page — comfortably
fine. The real fix, though, is that **we already don't rely on repeated full
pulls** — after the first one, every sync is incremental (`since=`), so
volume mostly affects the *first* pull only. For the first pull at this
scale, I'd raise `BSE_PAGE_SIZE` (e.g. 500–1000) to cut page-count/round-trip
overhead, and optionally run the initial backfill as a one-time, longer-lived
job outside the regular 30s-tick orchestrator.

**2. `bulkWrite` batch size**
MongoDB caps a single `bulkWrite` at 100,000 operations and ~48MB per
message; at page sizes we control (≤1,000), this isn't a concern, but if page
size were pushed much higher it would need chunking.

**3. Mongo query/index pressure**
Client/trade list screens are already indexed on the fields we filter/sort by
(`clientId`, `tradeDate`, `city`, `kycStatus`, compound `{clientId, tradeDate}`).
At 100×, I'd add:
- A **read replica** for the portal's REST reads, keeping the primary free for
  the sync engine's writes.
- Pagination via **indexed cursor** (`_id`/`tradeDate` range) instead of
  `skip()/limit()` for deep pages — `skip()` degrades linearly with offset.

**4. Sync engine parallelism**
Right now clients and trades sync sequentially, page by page, per resource.
At 100× I'd parallelize **within** a resource by partitioning the pull space
— e.g. run N concurrent page-fetchers each pulling a distinct client-ID or
date-range shard from BSE — as long as the mock/real BSE API can tolerate
concurrent pulls without amplifying its failure rate. `SyncState` would need
one lock+cursor per shard instead of one per resource.

**5. Socket.IO fan-out**
Broadcasting a sync event to every connected client is fine at dozens of
users; at hundreds/thousands of concurrent portal users across multiple
backend instances, I'd move to the **Socket.IO Redis adapter** so events
broadcast correctly across horizontally-scaled server instances, and consider
scoping events to rooms (e.g. only notify clients currently viewing the
affected screen/RM's book) rather than a blanket broadcast.

**6. Incentive aggregation**
`computeAllIncentives()` currently aggregates over all trades on every
request. At 500K+ trades this is still fine for MongoDB's aggregation
pipeline (indexed group-by), but if it starts showing up in profiling, I'd
maintain a **materialized per-employee incentive rollup** — updated
incrementally in the same upsert transaction that writes new trades — rather
than recomputing from scratch per request.

**7. Horizontal scaling of the backend**
The REST API is already stateless (JWT auth, no server-side sessions), so it
scales horizontally behind a load balancer trivially. The one thing that must
stay singular (or coordinated) is the sync orchestrator itself — at 100× I'd
run it as a **separate worker process/service** from the API tier (not inside
every API replica), so scaling API instances doesn't multiply BSE pull
attempts.
