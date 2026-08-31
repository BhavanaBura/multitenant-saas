const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    name: { type: String, required: true, trim: true },
    company: { type: String, default: '' },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, default: '' },
    status: { type: String, enum: ['lead', 'active', 'inactive'], default: 'lead' },
    notes: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Customer', customerSchema);
