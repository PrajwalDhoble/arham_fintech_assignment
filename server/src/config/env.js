require('dotenv').config();

module.exports = {
  port: Number(process.env.PORT || 4000),
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/arham_portal',
  bseApiUrl: process.env.BSE_API_URL || 'http://localhost:4001',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-do-not-use-in-prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  seedUserPassword: process.env.SEED_USER_PASSWORD || 'password123',
  clientsSyncIntervalMs: Number(process.env.CLIENTS_SYNC_INTERVAL_MS || 30000),
  tradesSyncIntervalMs: Number(process.env.TRADES_SYNC_INTERVAL_MS || 30000),
  internalSyncIntervalMs: Number(process.env.INTERNAL_SYNC_INTERVAL_MS || 15000),
  bsePageSize: Number(process.env.BSE_PAGE_SIZE || 100),
  pageMaxRetries: Number(process.env.PAGE_MAX_RETRIES || 6),
  pageRetryBaseMs: Number(process.env.PAGE_RETRY_BASE_MS || 500),
  incentiveRate: Number(process.env.INCENTIVE_RATE || 0.2),
};
