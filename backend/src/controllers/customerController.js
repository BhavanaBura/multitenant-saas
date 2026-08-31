const Customer = require('../models/Customer');
const asyncHandler = require('../utils/asyncHandler');
const { logAction } = require('../middleware/auditLogger');

const getCustomers = asyncHandler(async (req, res) => {
  const customers = await Customer.find({ organization: req.tenantId }).sort({ createdAt: -1 });
  res.json(customers);
});

const getCustomerById = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({ _id: req.params.id, organization: req.tenantId });
  if (!customer) return res.status(404).json({ message: 'Customer not found' });
  res.json(customer);
});

const createCustomer = asyncHandler(async (req, res) => {
  const { name, company, email, phone, status, notes } = req.body;
  if (!name) return res.status(400).json({ message: 'name is required' });

  const customer = await Customer.create({
    organization: req.tenantId,
    name,
    company,
    email,
    phone,
    status,
    notes,
    createdBy: req.user._id,
  });

  await logAction({ req, action: 'CREATE_CUSTOMER', entityType: 'Customer', entityId: customer._id, details: { name } });

  res.status(201).json(customer);
});

const updateCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({ _id: req.params.id, organization: req.tenantId });
  if (!customer) return res.status(404).json({ message: 'Customer not found' });

  const fields = ['name', 'company', 'email', 'phone', 'status', 'notes'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) customer[f] = req.body[f];
  });

  await customer.save();

  await logAction({ req, action: 'UPDATE_CUSTOMER', entityType: 'Customer', entityId: customer._id, details: req.body });

  res.json(customer);
});

const deleteCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findOneAndDelete({ _id: req.params.id, organization: req.tenantId });
  if (!customer) return res.status(404).json({ message: 'Customer not found' });

  await logAction({ req, action: 'DELETE_CUSTOMER', entityType: 'Customer', entityId: customer._id, details: { name: customer.name } });

  res.json({ message: 'Customer removed' });
});

module.exports = { getCustomers, getCustomerById, createCustomer, updateCustomer, deleteCustomer };
