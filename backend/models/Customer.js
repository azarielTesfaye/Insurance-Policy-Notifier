const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  serialNumber: { type: Number },
  customerName: { type: String, required: true },
  policyDate: { type: Date, required: true },
  policyNo: { type: String, required: true, unique: true },
  premium: { type: Number, required: true },
  email: { type: String },
  phone: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Customer', customerSchema);