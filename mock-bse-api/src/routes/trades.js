const express = require('express');
const router = express.Router();

module.exports = function (store) {
  // GET /api/trades?page=1&pageSize=100&since=<ms>&clientId=CLI00001&from=<ms>&to=<ms>
  router.get('/', async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(500, Math.max(1, parseInt(req.query.pageSize, 10) || 100));
    const since = req.query.since ? Number(req.query.since) : null;
    const clientId = req.query.clientId || null;
    const from = req.query.from ? Number(req.query.from) : null;
    const to = req.query.to ? Number(req.query.to) : null;

    let dataset = store.trades;
    if (since) dataset = dataset.filter((t) => t.updatedAt >= since);
    if (clientId) dataset = dataset.filter((t) => t.clientId === clientId);
    if (from) dataset = dataset.filter((t) => t.tradeDate >= from);
    if (to) dataset = dataset.filter((t) => t.tradeDate <= to);

    const totalRecords = dataset.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));

    try {
      await res.locals.simulateBse(totalRecords, pageSize);
    } catch (err) {
      return res.status(503).json({
        error: 'BSE_UPSTREAM_FAILURE',
        message: 'Simulated mid-pull failure. This page was not delivered - retry it.',
      });
    }

    const start = (page - 1) * pageSize;
    const data = dataset.slice(start, start + pageSize);

    res.json({
      data,
      page,
      pageSize,
      totalRecords,
      totalPages,
      hasMore: page < totalPages,
      serverTime: Date.now(),
    });
  });

  return router;
};
