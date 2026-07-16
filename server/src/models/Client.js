const mongoose = require('mongoose');

const ClientSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    pan: String,
    email: String,
    phone: String,
    city: { type: String, index: true },
    kycStatus: { type: String, enum: ['VERIFIED', 'PENDING', 'REJECTED'], index: true },
    // When BSE last reported this record as updated (drives incremental `since` pulls)
    bseUpdatedAt: { type: Number, required: true, index: true },
    bseCreatedAt: Number,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Client', ClientSchema);
