const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true }, // = employeeId
    passwordHash: { type: String, required: true },
    employeeId: { type: String, required: true },
    role: { type: String, enum: ['RM', 'MANAGEMENT'], required: true },
    name: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', UserSchema);
