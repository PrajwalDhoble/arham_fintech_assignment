const SyncState = require('../models/SyncState');
const Employee = require('../models/Employee');
const Mapping = require('../models/Mapping');
const { fetchInternal } = require('./bseApiClient');

async function syncInternal(io) {
  let state = await SyncState.findOne({ resource: 'internal' });
  if (!state) state = await SyncState.create({ resource: 'internal' });

  const now = Date.now();
  if (state.status === 'running' && state.lastRunStartedAt && now - state.lastRunStartedAt < 60000) {
    return { skipped: true };
  }

  state.status = 'running';
  state.lastRunStartedAt = now;
  await state.save();

  let upserted = 0;
  try {
    const [empRes, mapRes] = await Promise.all([
      fetchInternal('/api/internal/employees'),
      fetchInternal('/api/internal/mappings'),
    ]);

    const empOps = (empRes.data || []).map((e) => ({
      updateOne: {
        filter: { employeeId: e.employeeId },
        update: { $set: { employeeId: e.employeeId, name: e.name, email: e.email, role: e.role, designation: e.designation } },
        upsert: true,
      },
    }));
    const mapOps = (mapRes.data || []).map((m) => ({
      updateOne: {
        filter: { employeeId: m.employeeId, clientId: m.clientId },
        update: { $set: { employeeId: m.employeeId, clientId: m.clientId } },
        upsert: true,
      },
    }));

    if (empOps.length) {
      const r = await Employee.bulkWrite(empOps, { ordered: false });
      upserted += (r.upsertedCount || 0) + (r.modifiedCount || 0);
    }
    if (mapOps.length) {
      const r = await Mapping.bulkWrite(mapOps, { ordered: false });
      upserted += (r.upsertedCount || 0) + (r.modifiedCount || 0);
    }

    state.status = 'idle';
    state.lastSuccessAt = Date.now();
    state.lastRunRecordsUpserted = upserted;
    state.lastError = null;
  } catch (err) {
    state.status = 'error';
    state.lastError = err.message;
  }
  await state.save();

  if (upserted > 0 && io) {
    io.emit('employees:sync', { resource: 'internal', recordsUpserted: upserted, at: Date.now() });
  }

  return { recordsUpserted: upserted };
}

module.exports = { syncInternal };
