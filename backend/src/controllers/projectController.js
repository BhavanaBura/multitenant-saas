const Project = require('../models/Project');
const Task = require('../models/Task');
const asyncHandler = require('../utils/asyncHandler');
const { logAction } = require('../middleware/auditLogger');
const { calculateProjectRisk } = require('../services/analyticsService');

const getProjects = asyncHandler(async (req, res) => {
  const projects = await Project.find({ organization: req.tenantId })
    .populate('customer', 'name company')
    .populate('members', 'name email title')
    .sort({ createdAt: -1 });

  // Attach a simple LOW/MEDIUM/HIGH risk level to each project so the
  // Projects list can show risk at a glance (Project & Task Risk Detection).
  const tasks = await Task.find({ organization: req.tenantId }).select('project status dueDate');
  const tasksByProject = {};
  tasks.forEach((t) => {
    const key = String(t.project);
    if (!tasksByProject[key]) tasksByProject[key] = [];
    tasksByProject[key].push(t);
  });

  const projectsWithRisk = projects.map((p) => {
    const risk = calculateProjectRisk(p, tasksByProject[String(p._id)] || []);
    const obj = p.toObject();
    obj.riskLevel = risk.level;
    obj.progress = risk.progress;
    return obj;
  });

  res.json(projectsWithRisk);
});

const getProjectById = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, organization: req.tenantId })
    .populate('customer', 'name company')
    .populate('members', 'name email title');
  if (!project) return res.status(404).json({ message: 'Project not found' });

  const tasks = await Task.find({ project: project._id, organization: req.tenantId }).populate('assignedTo', 'name email');

  // Project & Task Risk Detection: simple LOW/MEDIUM/HIGH risk for this project.
  const risk = calculateProjectRisk(project, tasks);

  res.json({ project, tasks, risk });
});

const createProject = asyncHandler(async (req, res) => {
  const { name, description, customer, status, startDate, dueDate, budget, members } = req.body;
  if (!name) return res.status(400).json({ message: 'name is required' });

  const project = await Project.create({
    organization: req.tenantId,
    name,
    description,
    customer,
    status,
    startDate,
    dueDate,
    budget,
    members,
    createdBy: req.user._id,
  });

  await logAction({ req, action: 'CREATE_PROJECT', entityType: 'Project', entityId: project._id, details: { name } });

  res.status(201).json(project);
});

const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, organization: req.tenantId });
  if (!project) return res.status(404).json({ message: 'Project not found' });

  const fields = ['name', 'description', 'customer', 'status', 'startDate', 'dueDate', 'budget', 'members'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) project[f] = req.body[f];
  });

  await project.save();

  await logAction({ req, action: 'UPDATE_PROJECT', entityType: 'Project', entityId: project._id, details: req.body });

  res.json(project);
});

const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findOneAndDelete({ _id: req.params.id, organization: req.tenantId });
  if (!project) return res.status(404).json({ message: 'Project not found' });

  await Task.deleteMany({ project: project._id, organization: req.tenantId });

  await logAction({ req, action: 'DELETE_PROJECT', entityType: 'Project', entityId: project._id, details: { name: project.name } });

  res.json({ message: 'Project and its tasks removed' });
});

module.exports = { getProjects, getProjectById, createProject, updateProject, deleteProject };
