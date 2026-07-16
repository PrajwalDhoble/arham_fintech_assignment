const axios = require('axios');
const { bseApiUrl, pageMaxRetries, pageRetryBaseMs } = require('../config/env');

const http = axios.create({
  baseURL: bseApiUrl,
  timeout: 29000, // just under the 30s network timeout described in the brief
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fetches a single page with retry + exponential backoff + jitter.
 * Treats both HTTP errors (simulated 503 mid-pull failure) and network-level
 * timeouts/aborts the same way: retry, don't crash the whole sync run.
 *
 * Throws only after exhausting all retries, so callers can decide whether to
 * abandon this sync attempt (and pick it up again on the next scheduled run).
 */
async function fetchPageWithRetry(path, params) {
  let attempt = 0;
  let lastErr;
  while (attempt <= pageMaxRetries) {
    try {
      const res = await http.get(path, { params });
      return res.data;
    } catch (err) {
      lastErr = err;
      attempt += 1;
      if (attempt > pageMaxRetries) break;
      const backoff = pageRetryBaseMs * 2 ** (attempt - 1);
      const jitter = Math.random() * pageRetryBaseMs;
      await sleep(backoff + jitter);
    }
  }
  throw lastErr;
}

async function fetchInternal(path) {
  // Internal app endpoints are fast/reliable - still guarded by a short
  // timeout + single retry in case the network hiccups.
  try {
    const res = await http.get(path, { timeout: 10000 });
    return res.data;
  } catch (err) {
    const res = await http.get(path, { timeout: 10000 });
    return res.data;
  }
}

module.exports = { fetchPageWithRetry, fetchInternal };
