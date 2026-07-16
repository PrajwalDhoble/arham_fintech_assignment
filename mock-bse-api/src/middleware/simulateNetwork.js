// Runtime-mutable config so it can be tuned live via /api/admin/config
// without restarting the process (handy for demos).
const runtimeConfig = {
  totalPullMs: Number(process.env.TOTAL_PULL_MS || 5000),
  failureRate: Number(process.env.FAILURE_RATE || 0.2),
  maxPageDelayMs: Number(process.env.MAX_PAGE_DELAY_MS || 28000),
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Computes a per-page delay so that pulling `totalRecords` at `pageSize`
 * takes roughly `totalPullMs` wall-clock time in aggregate, while never
 * letting a single page exceed `maxPageDelayMs` (keeping every individual
 * request safely under the 30s network timeout described in the brief).
 */
function computePageDelay(totalRecords, pageSize) {
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  const perPage = runtimeConfig.totalPullMs / totalPages;
  return Math.min(perPage, runtimeConfig.maxPageDelayMs);
}

/**
 * Express middleware factory: simulates "slow BSE page fetch that sometimes
 * fails partway through". Attaches `res.locals.simulateDelayFor(totalRecords, pageSize)`
 * which callers invoke once they know the page size being served.
 */
function bseFlakiness() {
  return async (req, res, next) => {
    res.locals.simulateBse = async (totalRecords, pageSize) => {
      const delay = computePageDelay(totalRecords, pageSize);
      await sleep(delay);
      if (Math.random() < runtimeConfig.failureRate) {
        const err = new Error('Simulated BSE mid-pull failure');
        err.isSimulatedFailure = true;
        throw err;
      }
      return delay;
    };
    next();
  };
}

module.exports = { bseFlakiness, runtimeConfig };
