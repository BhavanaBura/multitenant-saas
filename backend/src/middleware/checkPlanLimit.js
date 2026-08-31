const Organization = require('../models/Organization');

// Generic factory for enforcing subscription/usage limits before create
// operations. `Model` is the mongoose model being created, `limitField`
// is the key inside organization.limits, e.g. 'maxEmployees'.
const checkPlanLimit = (Model, limitField, resourceName) =>
  async (req, res, next) => {
    try {
      const organization = req.organization || (await Organization.findById(req.tenantId));
      const limit = organization.limits?.[limitField];

      if (limit === undefined || limit === null || limit === Infinity) {
        return next();
      }

      const currentCount = await Model.countDocuments({ organization: req.tenantId });

      if (currentCount >= limit) {
        return res.status(403).json({
          message: `Plan limit reached: your '${organization.plan}' plan allows a maximum of ${limit} ${resourceName}. Upgrade your subscription to add more.`,
          limit,
          current: currentCount,
        });
      }

      next();
    } catch (err) {
      next(err);
    }
  };

module.exports = checkPlanLimit;
