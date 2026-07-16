const express = require('express');
const Employee = require('../models/Employee');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  const data = await Employee.find().sort({ employeeId: 1 }).lean();
  res.json({ data, totalRecords: data.length });
});

module.exports = router;
