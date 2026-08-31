const mongoose = require('mongoose');

const PLAN_LIMITS = {
  free: { maxEmployees: 5, maxProjects: 3, maxCustomers: 10 },
  pro: { maxEmployees: 50, maxProjects: 50, maxCustomers: 500 },
  enterprise: { maxEmployees: Infinity, maxProjects: Infinity, maxCustomers: Infinity },
};

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    plan: { type: String, enum: ['free', 'pro', 'enterprise'], default: 'free' },
    isActive: { type: Boolean, default: true },
    limits: {
      maxEmployees: { type: Number, default: 5 },
      maxProjects: { type: Number, default: 3 },
      maxCustomers: { type: Number, default: 10 },
    },
  },
  { timestamps: true }
);

organizationSchema.methods.applyPlanLimits = function () {
  const limits = PLAN_LIMITS[this.plan] || PLAN_LIMITS.free;
  this.limits = {
    maxEmployees: limits.maxEmployees,
    maxProjects: limits.maxProjects,
    maxCustomers: limits.maxCustomers,
  };
};

organizationSchema.statics.PLAN_LIMITS = PLAN_LIMITS;

module.exports = mongoose.model('Organization', organizationSchema);
