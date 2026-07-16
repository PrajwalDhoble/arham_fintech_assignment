const Trade = require('../models/Trade');
const Mapping = require('../models/Mapping');
const Employee = require('../models/Employee');
const { incentiveRate } = require('../config/env');

/**
 * Aggregates brokerage-per-client, joins to the employee that client is
 * mapped to, and rolls up into a per-employee incentive figure.
 * Returns one row per employee that currently has at least one mapped
 * client (RMs with zero mapped clients / zero trades still get a row via
 * the outer employee list, with zeroed figures).
 */
async function computeAllIncentives() {
  const perClient = await Trade.aggregate([
    { $group: { _id: '$clientId', totalBrokerage: { $sum: '$brokerage' }, tradeCount: { $sum: 1 } } },
  ]);

  const mappings = await Mapping.find().lean();
  const clientToEmployee = new Map(mappings.map((m) => [m.clientId, m.employeeId]));

  const byEmployee = new Map(); // employeeId -> { totalBrokerage, tradeCount, clientCount }
  for (const row of perClient) {
    const employeeId = clientToEmployee.get(row._id);
    if (!employeeId) continue; // unmapped client - no RM earns on it
    const acc = byEmployee.get(employeeId) || { totalBrokerage: 0, tradeCount: 0, clientCount: 0 };
    acc.totalBrokerage += row.totalBrokerage;
    acc.tradeCount += row.tradeCount;
    acc.clientCount += 1;
    byEmployee.set(employeeId, acc);
  }

  const employees = await Employee.find({ role: 'RM' }).lean();
  return employees.map((e) => {
    const acc = byEmployee.get(e.employeeId) || { totalBrokerage: 0, tradeCount: 0, clientCount: 0 };
    return {
      employeeId: e.employeeId,
      name: e.name,
      designation: e.designation,
      clientCount: acc.clientCount,
      tradeCount: acc.tradeCount,
      totalBrokerage: Math.round(acc.totalBrokerage * 100) / 100,
      incentiveRate,
      incentiveAmount: Math.round(acc.totalBrokerage * incentiveRate * 100) / 100,
    };
  }).sort((a, b) => b.incentiveAmount - a.incentiveAmount);
}

async function computeIncentiveForEmployee(employeeId) {
  const clientIds = (await Mapping.find({ employeeId }).lean()).map((m) => m.clientId);
  if (!clientIds.length) {
    return { employeeId, clientCount: 0, tradeCount: 0, totalBrokerage: 0, incentiveRate, incentiveAmount: 0, breakdown: [] };
  }

  const perClient = await Trade.aggregate([
    { $match: { clientId: { $in: clientIds } } },
    { $group: { _id: '$clientId', totalBrokerage: { $sum: '$brokerage' }, tradeCount: { $sum: 1 } } },
  ]);

  const clients = await require('../models/Client').find({ clientId: { $in: clientIds } }).lean();
  const nameByClientId = new Map(clients.map((c) => [c.clientId, c.name]));

  const totalBrokerage = perClient.reduce((s, r) => s + r.totalBrokerage, 0);
  const tradeCount = perClient.reduce((s, r) => s + r.tradeCount, 0);

  return {
    employeeId,
    clientCount: clientIds.length,
    tradeCount,
    totalBrokerage: Math.round(totalBrokerage * 100) / 100,
    incentiveRate,
    incentiveAmount: Math.round(totalBrokerage * incentiveRate * 100) / 100,
    breakdown: perClient
      .map((r) => ({
        clientId: r._id,
        clientName: nameByClientId.get(r._id) || r._id,
        tradeCount: r.tradeCount,
        totalBrokerage: Math.round(r.totalBrokerage * 100) / 100,
        incentiveAmount: Math.round(r.totalBrokerage * incentiveRate * 100) / 100,
      }))
      .sort((a, b) => b.incentiveAmount - a.incentiveAmount),
  };
}

module.exports = { computeAllIncentives, computeIncentiveForEmployee };
