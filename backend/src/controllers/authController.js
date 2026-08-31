const User = require('../models/User');
const Organization = require('../models/Organization');
const Employee = require('../models/Employee');
const generateToken = require('../utils/generateToken');
const asyncHandler = require('../utils/asyncHandler');
const { logAction } = require('../middleware/auditLogger');

// @desc  Register a brand new organization + its first admin user
// @route POST /api/auth/register-organization
// @access Public
const registerOrganization = asyncHandler(async (req, res) => {
  const { organizationName, adminName, adminEmail, password } = req.body;

  if (!organizationName || !adminName || !adminEmail || !password) {
    return res.status(400).json({ message: 'organizationName, adminName, adminEmail and password are all required' });
  }

  const slug = organizationName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const existingOrg = await Organization.findOne({ slug });
  if (existingOrg) {
    return res.status(409).json({ message: 'An organization with a similar name already exists' });
  }

  const organization = await Organization.create({ name: organizationName, slug, plan: 'free' });
  organization.applyPlanLimits();
  await organization.save();

  const user = await User.create({
    organization: organization._id,
    name: adminName,
    email: adminEmail,
    password,
    role: 'admin',
  });

  await Employee.create({
    organization: organization._id,
    user: user._id,
    name: adminName,
    email: adminEmail,
    role: 'admin',
    title: 'Administrator',
    department: 'Management',
  });

  const token = generateToken(user);

  res.status(201).json({
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
    organization: { id: organization._id, name: organization.name, slug: organization.slug, plan: organization.plan },
  });
});

// @desc  Login
// @route POST /api/auth/login
// @access Public
const login = asyncHandler(async (req, res) => {
  const { email, password, organizationSlug } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  // Because emails are only unique per-organization, a login must be
  // scoped to an organization. If the slug isn't supplied we fall back
  // to searching across orgs by email and require a unique match.
  let query = { email: email.toLowerCase() };
  if (organizationSlug) {
    const organization = await Organization.findOne({ slug: organizationSlug.toLowerCase() });
    if (!organization) {
      return res.status(401).json({ message: 'Invalid organization, email or password' });
    }
    query.organization = organization._id;
  }

  const users = await User.find(query).select('+password');

  if (users.length === 0) {
    return res.status(401).json({ message: 'Invalid organization, email or password' });
  }
  if (users.length > 1) {
    return res.status(400).json({ message: 'Multiple accounts found with this email. Please specify organizationSlug.' });
  }

  const user = users[0];

  if (!user.isActive) {
    return res.status(403).json({ message: 'This account has been deactivated' });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid organization, email or password' });
  }

  const organization = await Organization.findById(user.organization);
  if (!organization || !organization.isActive) {
    return res.status(403).json({ message: 'Organization is inactive' });
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = generateToken(user);

  await logAction({
    req: { tenantId: user.organization, user, ip: req.ip },
    action: 'LOGIN',
    entityType: 'User',
    entityId: user._id,
  });

  res.json({
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
    organization: { id: organization._id, name: organization.name, slug: organization.slug, plan: organization.plan },
  });
});

// @desc  Get currently authenticated user + organization
// @route GET /api/auth/me
// @access Private
const getMe = asyncHandler(async (req, res) => {
  res.json({
    user: { id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role },
    organization: {
      id: req.organization._id,
      name: req.organization.name,
      slug: req.organization.slug,
      plan: req.organization.plan,
      limits: req.organization.limits,
    },
  });
});

module.exports = { registerOrganization, login, getMe };
