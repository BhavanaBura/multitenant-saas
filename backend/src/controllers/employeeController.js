const bcrypt = require('bcryptjs');
const Employee = require('../models/Employee');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { logAction } = require('../middleware/auditLogger');

// @route GET /api/employees
const getEmployees = asyncHandler(async (req, res) => {
  const employees = await Employee.find({ organization: req.tenantId }).sort({ createdAt: -1 });
  res.json(employees);
});

// @route GET /api/employees/:id
const getEmployeeById = asyncHandler(async (req, res) => {
  const employee = await Employee.findOne({ _id: req.params.id, organization: req.tenantId });
  if (!employee) return res.status(404).json({ message: 'Employee not found' });
  res.json(employee);
});

// @route POST /api/employees  (admin only)
const createEmployee = asyncHandler(async (req, res) => {
  const { name, email, role, department, title, password, createLogin } = req.body;

  if (!name || !email) {
    return res.status(400).json({ message: 'name and email are required' });
  }

  let userId;
  if (createLogin) {
    if (!password) {
      return res.status(400).json({ message: 'password is required to create a login for this employee' });
    }
    const user = await User.create({
      organization: req.tenantId,
      name,
      email,
      password,
      role: role === 'admin' ? 'admin' : 'employee',
    });
    userId = user._id;
  }

  const employee = await Employee.create({
    organization: req.tenantId,
    user: userId,
    name,
    email,
    role: role === 'admin' ? 'admin' : 'employee',
    department,
    title,
  });

  await logAction({ req, action: 'CREATE_EMPLOYEE', entityType: 'Employee', entityId: employee._id, details: { name, email } });

  res.status(201).json(employee);
});

// @route PUT /api/employees/:id  (admin only)
const updateEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.findOne({ _id: req.params.id, organization: req.tenantId });
  if (!employee) return res.status(404).json({ message: 'Employee not found' });

  const { name, role, department, title, status, email } = req.body;
  if (name !== undefined) employee.name = name;
  if (email !== undefined) employee.email = email;
  if (role !== undefined) employee.role = role;
  if (department !== undefined) employee.department = department;
  if (title !== undefined) employee.title = title;
  if (status !== undefined) employee.status = status;

  await employee.save();

  await logAction({ req, action: 'UPDATE_EMPLOYEE', entityType: 'Employee', entityId: employee._id, details: req.body });

  res.json(employee);
});

// @route DELETE /api/employees/:id  (admin only)
const deleteEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.findOneAndDelete({ _id: req.params.id, organization: req.tenantId });
  if (!employee) return res.status(404).json({ message: 'Employee not found' });

  if (employee.user) {
    await User.findByIdAndUpdate(employee.user, { isActive: false });
  }

  await logAction({ req, action: 'DELETE_EMPLOYEE', entityType: 'Employee', entityId: employee._id, details: { name: employee.name } });

  res.json({ message: 'Employee removed' });
});

module.exports = { getEmployees, getEmployeeById, createEmployee, updateEmployee, deleteEmployee };
