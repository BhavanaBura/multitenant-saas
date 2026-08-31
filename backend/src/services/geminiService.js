// Small wrapper around Google's Gemini API used to turn a tenant's
// analytics summary into a short business summary + a few recommendations.
//
// Kept intentionally simple: one prompt, one JSON response, no chat
// history, no agent/tooling. If GEMINI_API_KEY is not configured, or the
// call fails for any reason (offline, rate limit, bad response, etc.),
// we fall back to a rule-based summary built from the same data so the
// feature never breaks the dashboard.

const GEMINI_MODEL = 'gemini-1.5-flash';

const buildPrompt = (analytics, orgName) => `You are a helpful business analyst assistant.
Below is a JSON summary of ONE company's current projects, tasks and team workload.
Using ONLY this data, write:
1) A short business summary (2-4 plain-English sentences).
2) 2-3 short, concrete, actionable recommendations for the admin.

Company: ${orgName}
Data: ${JSON.stringify(analytics)}

Respond with ONLY valid JSON in this exact shape, no extra text or markdown:
{"summary": "...", "recommendations": ["...", "..."]}`;

/**
 * Rule-based fallback so the "AI Insights" panel still works without an
 * API key (e.g. local dev, tests, or if Gemini is unreachable).
 */
const buildFallback = (analytics, orgName) => {
  const { counts, taskStats, riskSummary, overloadedEmployees } = analytics;

  const summaryParts = [
    `${orgName} currently has ${counts.projects} project${counts.projects === 1 ? '' : 's'} ` +
      `(${counts.activeProjects} active) and ${taskStats.total} task${taskStats.total === 1 ? '' : 's'}, ` +
      `${taskStats.completionPercentage}% completed.`,
  ];
  if (riskSummary.high > 0) {
    summaryParts.push(`${riskSummary.high} project${riskSummary.high === 1 ? ' is' : 's are'} currently at HIGH risk.`);
  }
  if (taskStats.overdue > 0) {
    summaryParts.push(`${taskStats.overdue} task${taskStats.overdue === 1 ? ' is' : 's are'} overdue.`);
  }

  const recommendations = [];
  if (riskSummary.high > 0) {
    recommendations.push('Review high-risk projects first — consider adjusting deadlines or adding help.');
  }
  if (overloadedEmployees.length > 0) {
    const names = overloadedEmployees.map((e) => e.name).join(', ');
    recommendations.push(`Rebalance work for overloaded team members: ${names}.`);
  }
  if (taskStats.overdue > 0) {
    recommendations.push('Follow up on overdue tasks so projects can get back on schedule.');
  }
  if (recommendations.length === 0) {
    recommendations.push('Operations look healthy right now — keep monitoring risk and workload weekly.');
  }

  return { summary: summaryParts.join(' '), recommendations: recommendations.slice(0, 3), source: 'fallback' };
};

const generateInsights = async (analytics, orgName) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return buildFallback(analytics, orgName);
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildPrompt(analytics, orgName) }] }],
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API responded with status ${response.status}`);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleaned);

    if (!parsed.summary || !Array.isArray(parsed.recommendations)) {
      throw new Error('Unexpected response shape from Gemini');
    }

    return {
      summary: parsed.summary,
      recommendations: parsed.recommendations.slice(0, 3),
      source: 'gemini',
    };
  } catch (err) {
    // Never let an AI/network failure break the dashboard — fall back.
    console.error('Gemini insight generation failed, using fallback:', err.message);
    return buildFallback(analytics, orgName);
  }
};

module.exports = { generateInsights, buildFallback };
