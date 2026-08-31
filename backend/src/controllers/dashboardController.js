const Task = require('../models/Task');
const AuditLog = require('../models/AuditLog');
const asyncHandler = require('../utils/asyncHandler');
const { getTenantAnalytics } = require('../services/analyticsService');

// @route GET /api/dashboard
const getDashboardStats = asyncHandler(async (req, res) => {
  const orgFilter = { organization: req.tenantId };

  const [analytics, recentActivity, taskStatusCounts] = await Promise.all([
    getTenantAnalytics(req.tenantId),
    AuditLog.find(orgFilter).sort({ createdAt: -1 }).limit(10),
    Task.aggregate([
      { $match: { organization: req.organization._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const tasksByStatus = { todo: 0, in_progress: 0, review: 0, done: 0 };
  taskStatusCounts.forEach((t) => {
    tasksByStatus[t._id] = t.count;
  });

  const response = {
    organization: { name: req.organization.name, plan: req.organization.plan },
    counts: analytics.counts,
    tasksByStatus,
    recentActivity,
    // Advanced Business Analytics: overall completion % + overdue tasks.
    // Available to every authenticated user (mirrors the original counts).
    taskStats: analytics.taskStats,
  };

  // Project risk detection + employee workload management are admin-only,
  // per the "Advanced Business Analytics" and "Employee Workload
  // Management" requirements — regular employees keep seeing the same
  // dashboard they always have.
  if (req.user.role === 'admin') {
    response.projectRisks = analytics.projectRisks;
    response.riskSummary = analytics.riskSummary;
    response.employeeWorkload = analytics.employeeWorkload;
    response.overloadedEmployees = analytics.overloadedEmployees;
  }

  res.json(response);
});

module.exports = { getDashboardStats };
