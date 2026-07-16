const mongoose = require('mongoose');

const EmployeeSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    email: String,
    role: { type: String, enum: ['RM', 'MANAGEMENT'], required: true },
    designation: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Employee', EmployeeSchema);
