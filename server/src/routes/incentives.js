const express = require('express');
const { computeAllIncentives, computeIncentiveForEmployee } = require('../services/incentiveService');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  if (req.user.role === 'MANAGEMENT') {
    const data = await computeAllIncentives();
    return res.json({ scope: 'ALL', data });
  }
  const data = await computeIncentiveForEmployee(req.user.employeeId);
  res.json({ scope: 'SELF', data });
});

// Management drill-down into a specific RM's incentive breakdown
router.get('/:employeeId', requireAuth, async (req, res) => {
  if (req.user.role !== 'MANAGEMENT' && req.user.employeeId !== req.params.employeeId) {
    return res.status(403).json({ error: 'FORBIDDEN' });
  }
  const data = await computeIncentiveForEmployee(req.params.employeeId);
  res.json({ scope: 'SELF', data });
});

module.exports = router;
