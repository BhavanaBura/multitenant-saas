const asyncHandler = require('../utils/asyncHandler');
const { getTenantAnalytics } = require('../services/analyticsService');
const { generateInsights } = require('../services/geminiService');

// @route GET /api/dashboard/ai-insights
// @access Admin only
//
// Builds a compact analytics summary for the CURRENT tenant only
// (req.tenantId comes from the authenticated JWT, never from the client)
// and asks Gemini — or a local fallback if unavailable — to turn it into
// a short business summary and a few actionable recommendations.
//
// Only aggregate counts and employee/project names needed for readability
// are sent; no emails, passwords, or other sensitive fields.
const getAiInsights = asyncHandler(async (req, res) => {
  const analytics = await getTenantAnalytics(req.tenantId);

  const compactAnalytics = {
    counts: analytics.counts,
    taskStats: analytics.taskStats,
    riskSummary: analytics.riskSummary,
    highRiskProjects: analytics.projectRisks
      .filter((p) => p.riskLevel === 'high')
      .map((p) => ({ name: p.name, overdueTasks: p.overdueTasks, progress: p.progress })),
    overloadedEmployees: analytics.overloadedEmployees.map((e) => ({
      name: e.name,
      activeTasks: e.activeTasks,
      overdueTasks: e.overdueTasks,
    })),
  };

  const insights = await generateInsights(compactAnalytics, req.organization.name);

  res.json(insights);
});

module.exports = { getAiInsights };
