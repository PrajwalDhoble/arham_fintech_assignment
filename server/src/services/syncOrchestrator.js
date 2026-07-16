const { syncClients } = require('./clientSyncService');
const { syncTrades } = require('./tradeSyncService');
const { syncInternal } = require('./internalSyncService');
const { clientsSyncIntervalMs, tradesSyncIntervalMs, internalSyncIntervalMs } = require('../config/env');

let timers = [];

function startOrchestrator(io) {
  // Kick off an initial sync immediately on boot (don't wait a full interval),
  // then keep polling. Each sync call is single-flight-guarded internally, so
  // a slow 10-minute full pull simply causes subsequent scheduled ticks to be
  // no-ops until it finishes - it never queues up duplicate work.
  const run = (fn, label) => {
    fn(io).catch((err) => console.error(`[sync:${label}] unexpected error`, err));
  };

  run(syncInternal, 'internal');
  run(syncClients, 'clients');
  run(syncTrades, 'trades');

  timers.push(setInterval(() => run(syncInternal, 'internal'), internalSyncIntervalMs));
  timers.push(setInterval(() => run(syncClients, 'clients'), clientsSyncIntervalMs));
  timers.push(setInterval(() => run(syncTrades, 'trades'), tradesSyncIntervalMs));

  console.log('[orchestrator] background sync scheduled', {
    internalSyncIntervalMs,
    clientsSyncIntervalMs,
    tradesSyncIntervalMs,
  });
}

function stopOrchestrator() {
  timers.forEach(clearInterval);
  timers = [];
}

async function triggerAll(io) {
  const [internal, clients, trades] = await Promise.all([
    syncInternal(io),
    syncClients(io),
    syncTrades(io),
  ]);
  return { internal, clients, trades };
}

module.exports = { startOrchestrator, stopOrchestrator, triggerAll };
