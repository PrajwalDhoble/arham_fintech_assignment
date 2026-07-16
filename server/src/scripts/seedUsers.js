// Run AFTER the server has been up at least once (so /api/internal/employees
// has been synced into Mongo). Creates one login user per Employee with
// username = employeeId and the shared demo password from .env.
//
//   npm run seed:users
//
// Prints the full list of demo credentials at the end.

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { connectDb } = require('../config/db');
const Employee = require('../models/Employee');
const User = require('../models/User');
const { seedUserPassword } = require('../config/env');

async function waitForEmployees(maxWaitMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    const count = await Employee.countDocuments();
    if (count > 0) return count;
    console.log('[seed:users] waiting for employees to sync from BSE mock internal API...');
    await new Promise((r) => setTimeout(r, 2000));
  }
  return Employee.countDocuments();
}

async function main() {
  await connectDb();
  const count = await waitForEmployees();
  if (!count) {
    console.error('[seed:users] no employees found. Is the server running and has it synced yet?');
    process.exit(1);
  }

  const employees = await Employee.find().lean();
  const passwordHash = await bcrypt.hash(seedUserPassword, 10);

  const created = [];
  for (const e of employees) {
    const username = e.employeeId.toUpperCase();
    const existing = await User.findOne({ username });
    if (existing) continue;
    await User.create({ username, passwordHash, employeeId: e.employeeId, role: e.role, name: e.name });
    created.push({ username, role: e.role, name: e.name });
  }

  console.log(`[seed:users] created ${created.length} user(s). Password for all demo users: "${seedUserPassword}"`);
  console.table(created);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
