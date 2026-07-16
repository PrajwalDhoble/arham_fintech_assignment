const express = require('express');
const Trade = require('../models/Trade');
const SyncState = require('../models/SyncState');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(500, Math.max(1, parseInt(req.query.pageSize, 10) || 50));
  const { clientId, from, to, symbol } = req.query;

  const filter = {};
  if (clientId) filter.clientId = clientId;
  if (symbol) filter.symbol = symbol;
  if (from || to) {
    filter.tradeDate = {};
    if (from) filter.tradeDate.$gte = Number(from);
    if (to) filter.tradeDate.$lte = Number(to);
  }

  const [data, totalRecords, syncState] = await Promise.all([
    Trade.find(filter).sort({ tradeDate: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
    Trade.countDocuments(filter),
    SyncState.findOne({ resource: 'trades' }).lean(),
  ]);

  res.json({
    data,
    page,
    pageSize,
    totalRecords,
    totalPages: Math.max(1, Math.ceil(totalRecords / pageSize)),
    meta: {
      lastSyncedAt: syncState?.lastSuccessAt || null,
      bseFullPullComplete: syncState?.hasCompletedInitialFullPull || false,
      bseStatus: syncState?.status || 'unknown',
    },
  });
});

module.exports = router;
