const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { jwtSecret, jwtExpiresIn } = require('../config/env');

const router = express.Router();

router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'BAD_REQUEST', message: 'username and password are required' });
  }

  const user = await User.findOne({ username: username.trim().toUpperCase() });
  if (!user) return res.status(401).json({ error: 'INVALID_CREDENTIALS' });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: 'INVALID_CREDENTIALS' });

  const token = jwt.sign(
    { sub: user._id.toString(), employeeId: user.employeeId, role: user.role, name: user.name },
    jwtSecret,
    { expiresIn: jwtExpiresIn }
  );

  res.json({
    token,
    user: { employeeId: user.employeeId, role: user.role, name: user.name },
  });
});

router.get('/me', require('../middleware/auth').requireAuth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
