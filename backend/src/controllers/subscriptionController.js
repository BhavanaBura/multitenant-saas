const Organization = require('../models/Organization');
const Employee = require('../models/Employee');
const Project = require('../models/Project');
const Customer = require('../models/Customer');
const asyncHandler = require('../utils/asyncHandler');
const { logAction } = require('../middleware/auditLogger');

// @route GET /api/subscription
const getSubscription = asyncHandler(async (req, res) => {
  const [employeeCount, projectCount, customerCount] = await Promise.all([
    Employee.countDocuments({ organization: req.tenantId }),
    Project.countDocuments({ organization: req.tenantId }),
    Customer.countDocuments({ organization: req.tenantId }),
  ]);

  res.json({
    plan: req.organization.plan,
    limits: req.organization.limits,
    usage: {
      employees: employeeCount,
      projects: projectCount,
      customers: customerCount,
    },
  });
});

// @route PUT /api/subscription  (admin only) - simulate upgrading/downgrading a plan
const updateSubscription = asyncHandler(async (req, res) => {
  const { plan } = req.body;
  if (!['free', 'pro', 'enterprise'].includes(plan)) {
    return res.status(400).json({ message: 'plan must be one of free, pro, enterprise' });
  }

  const organization = await Organization.findById(req.tenantId);
  organization.plan = plan;
  organization.applyPlanLimits();
  await organization.save();

  await logAction({ req, action: 'UPDATE_SUBSCRIPTION', entityType: 'Organization', entityId: organization._id, details: { plan } });

  res.json({ plan: organization.plan, limits: organization.limits });
});

module.exports = { getSubscription, updateSubscription };
