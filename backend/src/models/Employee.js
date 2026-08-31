const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    // Optional link to a login-capable User account for this employee
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    role: { type: String, enum: ['admin', 'employee'], default: 'employee' },
    department: { type: String, default: 'General' },
    title: { type: String, default: 'Team Member' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);

employeeSchema.index({ organization: 1, email: 1 }, { unique: true });

module.exports = mongoose.model('Employee', employeeSchema);
