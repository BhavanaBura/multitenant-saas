const Employee = require('../models/Employee');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Customer = require('../models/Customer');

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Calculates a simple LOW / MEDIUM / HIGH risk level for a single project.
 *
 * This is a small points-based system, on purpose, so it stays easy to
 * read and tweak:
 *   +3  a lot of overdue tasks (3 or more)
 *   +2  some overdue tasks (1-2)
 *   +3  the project's own due date has already passed
 *   +2  the project's due date is within the next 3 days
 *   +1  the project's due date is within the next 7 days
 *   +1  progress is under 40% while the deadline is within 2 weeks
 *
 * score >= 4  -> high
 * score >= 2  -> medium
 * otherwise   -> low
 *
 * A completed project is always treated as low risk.
 */
const calculateProjectRisk = (project, tasks = []) => {
  if (project.status === 'completed') {
    return { level: 'low', score: 0, reasons: ['Project is completed'], progress: 100, overdueCount: 0 };
  }

  const now = Date.now();
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === 'done').length;
  const progress = total > 0 ? Math.round((done / total) * 100) : 0;
  const overdueTasks = tasks.filter(
    (t) => t.dueDate && new Date(t.dueDate).getTime() < now && t.status !== 'done'
  );

  let score = 0;
  const reasons = [];

  if (overdueTasks.length >= 3) {
    score += 3;
    reasons.push(`${overdueTasks.length} overdue tasks`);
  } else if (overdueTasks.length >= 1) {
    score += 2;
    reasons.push(`${overdueTasks.length} overdue task${overdueTasks.length > 1 ? 's' : ''}`);
  }

  let daysLeft = null;
  if (project.dueDate) {
    daysLeft = Math.ceil((new Date(project.dueDate).getTime() - now) / DAY_MS);
    if (daysLeft < 0) {
      score += 3;
      reasons.push('Project deadline has passed');
    } else if (daysLeft <= 3) {
      score += 2;
      reasons.push('Deadline is within 3 days');
    } else if (daysLeft <= 7) {
      score += 1;
      reasons.push('Deadline is within a week');
    }

    if (progress < 40 && daysLeft >= 0 && daysLeft <= 14) {
      score += 1;
      reasons.push('Progress is behind schedule');
    }
  }

  let level = 'low';
  if (score >= 4) level = 'high';
  else if (score >= 2) level = 'medium';

  if (reasons.length === 0) reasons.push('On track');

  return { level, score, reasons, progress, overdueCount: overdueTasks.length };
};

/**
 * Simple workload classifier for an employee, based on how many tasks
 * are currently active (not done) and how many of those are overdue.
 */
const getWorkloadLevel = (activeTaskCount, overdueTaskCount) => {
  if (overdueTaskCount >= 3 || activeTaskCount >= 8) return 'high';
  if (overdueTaskCount >= 1 || activeTaskCount >= 4) return 'medium';
  return 'low';
};

/**
 * Builds the full analytics bundle for a single tenant (organization).
 *
 * Every query is filtered by `organizationId`, which must always come
 * from the authenticated request (req.tenantId), never from client
 * input. This is what guarantees tenant isolation for analytics.
 */
const getTenantAnalytics = async (organizationId) => {
  const orgFilter = { organization: organizationId };
  const now = Date.now();

  const [employees, projects, tasks, customerCount] = await Promise.all([
    Employee.find(orgFilter).lean(),
    Project.find(orgFilter).lean(),
    Task.find(orgFilter).lean(),
    Customer.countDocuments(orgFilter),
  ]);

  // Group tasks by project id for quick lookup.
  const tasksByProject = {};
  tasks.forEach((t) => {
    const key = String(t.project);
    if (!tasksByProject[key]) tasksByProject[key] = [];
    tasksByProject[key].push(t);
  });

  // ---- Per-project risk + progress ----
  const projectRisks = projects.map((p) => {
    const projectTasks = tasksByProject[String(p._id)] || [];
    const risk = calculateProjectRisk(p, projectTasks);
    return {
      _id: p._id,
      name: p.name,
      status: p.status,
      dueDate: p.dueDate,
      totalTasks: projectTasks.length,
      completedTasks: projectTasks.filter((t) => t.status === 'done').length,
      progress: risk.progress,
      overdueTasks: risk.overdueCount,
      riskLevel: risk.level,
      riskReasons: risk.reasons,
    };
  });

  const riskSummary = { high: 0, medium: 0, low: 0 };
  projectRisks.forEach((p) => {
    riskSummary[p.riskLevel] += 1;
  });

  // ---- Overall task stats ----
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'done').length;
  const overdueTasksAll = tasks.filter(
    (t) => t.dueDate && new Date(t.dueDate).getTime() < now && t.status !== 'done'
  );
  const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // ---- Employee workload ----
  const tasksByEmployee = {};
  tasks.forEach((t) => {
    if (!t.assignedTo) return;
    const key = String(t.assignedTo);
    if (!tasksByEmployee[key]) tasksByEmployee[key] = [];
    tasksByEmployee[key].push(t);
  });

  const employeeWorkload = employees.map((e) => {
    const empTasks = tasksByEmployee[String(e._id)] || [];
    const activeTasks = empTasks.filter((t) => t.status !== 'done');
    const overdue = activeTasks.filter((t) => t.dueDate && new Date(t.dueDate).getTime() < now);
    const workloadLevel = getWorkloadLevel(activeTasks.length, overdue.length);
    return {
      _id: e._id,
      name: e.name,
      department: e.department,
      activeTasks: activeTasks.length,
      overdueTasks: overdue.length,
      workloadLevel,
    };
  });

  const overloadedEmployees = employeeWorkload.filter((e) => e.workloadLevel === 'high');

  return {
    counts: {
      employees: employees.length,
      projects: projects.length,
      activeProjects: projects.filter((p) => p.status === 'active').length,
      customers: customerCount,
    },
    taskStats: {
      total: totalTasks,
      completed: completedTasks,
      overdue: overdueTasksAll.length,
      completionPercentage,
    },
    projectRisks,
    riskSummary,
    employeeWorkload,
    overloadedEmployees,
  };
};

module.exports = { calculateProjectRisk, getWorkloadLevel, getTenantAnalytics };
