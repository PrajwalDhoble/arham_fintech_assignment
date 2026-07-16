const mongoose = require('mongoose');

const TradeSchema = new mongoose.Schema(
  {
    tradeId: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, required: true, index: true },
    symbol: { type: String, index: true },
    side: { type: String, enum: ['BUY', 'SELL'] },
    quantity: Number,
    price: Number,
    value: Number,
    brokerage: { type: Number, default: 0 },
    exchange: { type: String, default: 'BSE' },
    tradeDate: { type: Number, required: true, index: true },
    bseUpdatedAt: { type: Number, required: true, index: true },
  },
  { timestamps: true }
);

TradeSchema.index({ clientId: 1, tradeDate: -1 });

module.exports = mongoose.model('Trade', TradeSchema);
