const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Organization = require('../models/Organization');

// Verifies the JWT, loads the user + their organization, and attaches
// them to req. This is the single source of truth for tenant scoping:
// every downstream query should filter by req.tenantId, never by a
// value taken from the request body/params/query.
const protect = async (req, res, next) => {
  try {
    let token;
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select('-password');
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Not authorized, user not found or inactive' });
    }

    const organization = await Organization.findById(user.organization);
    if (!organization || !organization.isActive) {
      return res.status(403).json({ message: 'Organization is inactive or not found' });
    }

    req.user = user;
    req.organization = organization;
    // Canonical tenant id every controller/query should scope by
    req.tenantId = user.organization;

    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Not authorized, invalid or expired token' });
    }
    next(err);
  }
};

// Role-based authorization. Usage: authorize('admin')
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authorized' });
  }
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: `Role '${req.user.role}' is not permitted to perform this action` });
  }
  next();
};

module.exports = { protect, authorize };
