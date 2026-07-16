const express = require('express');
const router = express.Router();

module.exports = function (store) {
  // GET /api/clients?page=1&pageSize=50&since=<ms epoch>
  router.get('/', async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(200, Math.max(1, parseInt(req.query.pageSize, 10) || 50));
    const since = req.query.since ? Number(req.query.since) : null;

    let dataset = store.clients;
    if (since) dataset = dataset.filter((c) => c.updatedAt >= since);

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
