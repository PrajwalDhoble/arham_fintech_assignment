const express = require('express');
const SyncState = require('../models/SyncState');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/status', requireAuth, async (req, res) => {
  const states = await SyncState.find().lean();
  res.json({ data: states, serverTime: Date.now() });
});

// Manual re-sync trigger, restricted to management (a plain employee refreshing
// their screen should never be able to hammer BSE - the periodic background
// job already handles that on everyone's behalf).
router.post('/trigger', requireAuth, requireRole('MANAGEMENT'), async (req, res) => {
  const io = req.app.get('io');
  const { triggerAll } = require('../services/syncOrchestrator');
  // Fire and don't block the response - a full pull can take up to 10 minutes.
  triggerAll(io).catch((err) => console.error('[sync:manual-trigger] error', err));
  res.json({ triggered: true });
});

module.exports = router;
