const express = require('express');
const Client = require('../models/Client');
const SyncState = require('../models/SyncState');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(200, Math.max(1, parseInt(req.query.pageSize, 10) || 25));
  const { city, kycStatus, search } = req.query;

  const filter = {};
  if (city) filter.city = city;
  if (kycStatus) filter.kycStatus = kycStatus;
  if (search) {
    filter.$or = [
      { name: new RegExp(search, 'i') },
      { clientId: new RegExp(search, 'i') },
      { email: new RegExp(search, 'i') },
    ];
  }

  const [data, totalRecords, syncState] = await Promise.all([
    Client.find(filter).sort({ clientId: 1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
    Client.countDocuments(filter),
    SyncState.findOne({ resource: 'clients' }).lean(),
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
