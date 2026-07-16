const express = require('express');
const Mapping = require('../models/Mapping');
const Client = require('../models/Client');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/mappings/my-clients - clients mapped to the logged-in employee.
// Management users can pass ?employeeId=EMP004 to inspect someone else's book.
router.get('/my-clients', requireAuth, async (req, res) => {
  const targetEmployeeId = req.user.role === 'MANAGEMENT' && req.query.employeeId
    ? req.query.employeeId
    : req.user.employeeId;

  const mappings = await Mapping.find({ employeeId: targetEmployeeId }).lean();
  const clientIds = mappings.map((m) => m.clientId);
  const clients = clientIds.length
    ? await Client.find({ clientId: { $in: clientIds } }).sort({ clientId: 1 }).lean()
    : [];

  res.json({ data: clients, totalRecords: clients.length, employeeId: targetEmployeeId });
});

module.exports = router;
