const SyncState = require('../models/SyncState');
const { fetchPageWithRetry } = require('./bseApiClient');
const { bsePageSize } = require('../config/env');

/**
 * Runs one sync attempt for a BSE resource (clients or trades).
 *
 * Design notes (see ARCHITECTURE.md for the full reasoning):
 *  - Single-flight: if a sync for this resource is already `running`, we skip
 *    (unless the previous run looks stuck/crashed, in which case we take over).
 *    This is what keeps "overlapping refresh" attempts from racing each other.
 *  - Resumable: while the FIRST full pull is in progress, we persist the page
 *    cursor after every successful page. If the process restarts mid-pull, the
 *    next run resumes from that page instead of starting over.
 *  - Incremental after that: once a full pull has completed once, subsequent
 *    runs only ask BSE for records with `updatedAt >= highWaterMark`, which is
 *    small and fast - this is how we can afford to poll every ~30s even
 *    though a *full* pull takes up to 10 minutes.
 *  - Idempotent: every write is an upsert keyed on the BSE record's natural
 *    id (clientId / tradeId), so a retried page (or a page reprocessed after
 *    a crash) can never create a duplicate.
 *  - Failure containment: if a page exhausts its retries, we stop this run
 *    (without losing the cursor already saved) and let the next scheduled
 *    run try again - a slow/down BSE never throws an error at portal users,
 *    it just means the data goes a bit stale until BSE recovers.
 *
 * @param {object} opts
 * @param {string} opts.resource - 'clients' | 'trades'
 * @param {string} opts.apiPath - path on the mock BSE API, e.g. '/api/clients'
 * @param {object} opts.extraParams - extra query params to send (e.g. filters)
 * @param {import('mongoose').Model} opts.Model - mongoose model to upsert into
 * @param {(raw: object) => {filter: object, update: object}} opts.toUpsertOp
 * @param {(raw: object) => number} opts.getUpdatedAt
 * @param {import('socket.io').Server} opts.io
 * @param {number} opts.staleLockMs - consider a 'running' lock stale after this long
 */
async function runResourceSync({ resource, apiPath, extraParams = {}, Model, toUpsertOp, getUpdatedAt, io, staleLockMs = 20 * 60 * 1000 }) {
  let state = await SyncState.findOne({ resource });
  if (!state) state = await SyncState.create({ resource });

  const now = Date.now();
  if (state.status === 'running' && state.lastRunStartedAt && now - state.lastRunStartedAt < staleLockMs) {
    return { skipped: true, reason: 'already-running' };
  }

  state.status = 'running';
  state.lastRunStartedAt = now;
  state.lastError = null;
  await state.save();

  let recordsUpserted = 0;
  let pagesFailed = 0;
  let page = state.hasCompletedInitialFullPull ? 1 : Math.max(1, state.inProgressPage + 1);
  const since = state.hasCompletedInitialFullPull ? state.highWaterMark : undefined;
  let runningHighWaterMark = state.highWaterMark;

  try {
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const params = { page, pageSize: bsePageSize, ...extraParams };
      if (since) params.since = since;

      let pageData;
      try {
        pageData = await fetchPageWithRetry(apiPath, params);
      } catch (err) {
        pagesFailed += 1;
        state.lastError = `Page ${page} failed after retries: ${err.message}`;
        break; // stop this run; cursor for the LAST successful page is already saved
      }

      const records = pageData.data || [];
      if (records.length) {
        const ops = records.map((raw) => {
          const { filter, update } = toUpsertOp(raw);
          runningHighWaterMark = Math.max(runningHighWaterMark, getUpdatedAt(raw) || 0);
          return { updateOne: { filter, update: { $set: update }, upsert: true } };
        });
        const result = await Model.bulkWrite(ops, { ordered: false });
        recordsUpserted += (result.upsertedCount || 0) + (result.modifiedCount || 0);
      }

      // Persist progress after EVERY successful page so a crash never loses
      // more than the current in-flight page.
      if (!state.hasCompletedInitialFullPull) {
        state.inProgressPage = page;
      }
      state.highWaterMark = runningHighWaterMark;
      await state.save();

      if (!pageData.hasMore) {
        if (!state.hasCompletedInitialFullPull) {
          state.hasCompletedInitialFullPull = true;
          state.inProgressPage = 0;
        }
        break;
      }
      page += 1;
    }
  } finally {
    state.status = pagesFailed > 0 && recordsUpserted === 0 && page === (state.hasCompletedInitialFullPull ? 1 : state.inProgressPage + 1)
      ? 'error'
      : 'idle';
    state.lastRunRecordsUpserted = recordsUpserted;
    state.lastRunPagesFailed = pagesFailed;
    if (recordsUpserted > 0 || pagesFailed === 0) state.lastSuccessAt = Date.now();
    await state.save();
  }

  if (recordsUpserted > 0 && io) {
    io.emit(`${resource}:sync`, {
      resource,
      recordsUpserted,
      at: Date.now(),
      fullPullComplete: state.hasCompletedInitialFullPull,
    });
  }

  return { recordsUpserted, pagesFailed, state };
}

module.exports = { runResourceSync };
