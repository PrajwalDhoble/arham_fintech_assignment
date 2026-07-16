const Trade = require('../models/Trade');
const { runResourceSync } = require('./syncEngine');

async function syncTrades(io) {
  return runResourceSync({
    resource: 'trades',
    apiPath: '/api/trades',
    Model: Trade,
    getUpdatedAt: (raw) => raw.updatedAt,
    toUpsertOp: (raw) => ({
      filter: { tradeId: raw.tradeId },
      update: {
        tradeId: raw.tradeId,
        clientId: raw.clientId,
        symbol: raw.symbol,
        side: raw.side,
        quantity: raw.quantity,
        price: raw.price,
        value: raw.value,
        brokerage: raw.brokerage,
        exchange: raw.exchange,
        tradeDate: raw.tradeDate,
        bseUpdatedAt: raw.updatedAt,
      },
    }),
    io,
  });
}

module.exports = { syncTrades };
