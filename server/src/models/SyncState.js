const mongoose = require('mongoose');

const SyncStateSchema = new mongoose.Schema({
  // 'clients' | 'trades' | 'internal'
  resource: { type: String, required: true, unique: true },

  // 'idle' | 'running' | 'error'
  status: { type: String, default: 'idle' },

  // Cursor used to resume an in-progress FULL pull if the process restarts
  // mid-way (page number within the current pull attempt).
  inProgressPage: { type: Number, default: 0 },

  // Watermark used for incremental (`since=`) pulls once a full pull has
  // completed at least once. Set to the max bseUpdatedAt seen so far.
  highWaterMark: { type: Number, default: 0 },

  hasCompletedInitialFullPull: { type: Boolean, default: false },

  lastRunStartedAt: Number,
  lastSuccessAt: Number,
  lastError: String,
  lastRunRecordsUpserted: { type: Number, default: 0 },
  lastRunPagesFailed: { type: Number, default: 0 },
});

module.exports = mongoose.model('SyncState', SyncStateSchema);
