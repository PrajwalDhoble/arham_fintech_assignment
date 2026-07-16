const express = require('express');
const router = express.Router();
const { runtimeConfig } = require('../middleware/simulateNetwork');

router.get('/config', (req, res) => {
  res.json(runtimeConfig);
});

// PATCH /api/admin/config { totalPullMs, failureRate, maxPageDelayMs }
router.patch('/config', (req, res) => {
  const { totalPullMs, failureRate, maxPageDelayMs } = req.body || {};
  if (totalPullMs !== undefined) runtimeConfig.totalPullMs = Number(totalPullMs);
  if (failureRate !== undefined) runtimeConfig.failureRate = Number(failureRate);
  if (maxPageDelayMs !== undefined) runtimeConfig.maxPageDelayMs = Number(maxPageDelayMs);
  res.json(runtimeConfig);
});

module.exports = router;
