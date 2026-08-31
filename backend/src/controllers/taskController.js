const Task = require('../models/Task');
const Project = require('../models/Project');
const Notification = require('../models/Notification');
const Employee = require('../models/Employee');
const asyncHandler = require('../utils/asyncHandler');
const { logAction } = require('../middleware/auditLogger');

const getTasks = asyncHandler(async (req, res) => {
  const filter = { organization: req.tenantId };
  if (req.query.project) filter.project = req.query.project;
  if (req.query.status) filter.status = req.query.status;

  // Employees (non-admins) only see tasks assigned to their own Employee record
  if (req.user.role === 'employee') {
    const employee = await Employee.findOne({ organization: req.tenantId, user: req.user._id });
    if (employee) filter.assignedTo = employee._id;
  }

  const tasks = await Task.find(filter)
    .populate('assignedTo', 'name email')
    .populate('project', 'name')
    .sort({ createdAt: -1 });
  res.json(tasks);
});

const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, organization: req.tenantId })
    .populate('assignedTo', 'name email')
    .populate('project', 'name');
  if (!task) return res.status(404).json({ message: 'Task not found' });
  res.json(task);
});

const createTask = asyncHandler(async (req, res) => {
  const { project, title, description, assignedTo, status, priority, dueDate } = req.body;
  if (!project || !title) return res.status(400).json({ message: 'project and title are required' });

  const projectDoc = await Project.findOne({ _id: project, organization: req.tenantId });
  if (!projectDoc) return res.status(404).json({ message: 'Project not found in your organization' });

  const task = await Task.create({
    organization: req.tenantId,
    project,
    title,
    description,
    assignedTo,
    status,
    priority,
    dueDate,
    createdBy: req.user._id,
  });

  if (assignedTo) {
    const employee = await Employee.findOne({ _id: assignedTo, organization: req.tenantId });
    if (employee?.user) {
      await Notification.create({
        organization: req.tenantId,
        user: employee.user,
        title: 'New task assigned to you',
        message: `You were assigned "${title}" on project "${projectDoc.name}"`,
        type: 'info',
        link: `/tasks/${task._id}`,
      });
    }
  }

  await logAction({ req, action: 'CREATE_TASK', entityType: 'Task', entityId: task._id, details: { title } });

  res.status(201).json(task);
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, organization: req.tenantId });
  if (!task) return res.status(404).json({ message: 'Task not found' });

  // Employees may only update status on tasks assigned to them; admins can edit everything.
  if (req.user.role === 'employee') {
    const employee = await Employee.findOne({ organization: req.tenantId, user: req.user._id });
    if (!employee || String(task.assignedTo) !== String(employee._id)) {
      return res.status(403).json({ message: 'You can only update tasks assigned to you' });
    }
    if (req.body.status !== undefined) task.status = req.body.status;
  } else {
    const fields = ['title', 'description', 'assignedTo', 'status', 'priority', 'dueDate', 'project'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) task[f] = req.body[f];
    });
  }

  await task.save();

  await logAction({ req, action: 'UPDATE_TASK', entityType: 'Task', entityId: task._id, details: req.body });

  res.json(task);
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, organization: req.tenantId });
  if (!task) return res.status(404).json({ message: 'Task not found' });

  await logAction({ req, action: 'DELETE_TASK', entityType: 'Task', entityId: task._id, details: { title: task.title } });

  res.json({ message: 'Task removed' });
});

module.exports = { getTasks, getTaskById, createTask, updateTask, deleteTask };
