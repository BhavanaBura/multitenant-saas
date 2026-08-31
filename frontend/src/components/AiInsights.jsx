import React, { useState } from 'react';
import api from '../services/api';

// Admin-only "AI Insights" panel. On demand, asks the backend to turn
// this tenant's own analytics (risk, workload, completion %) into a
// short summary + a few recommendations. No chat, no history — just a
// single generate action, kept intentionally simple.
const AiInsights = () => {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const generate = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/dashboard/ai-insights');
      setInsights(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate insights');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-semibold text-gray-900">✨ AI Business Insights</h2>
          <p className="text-xs text-gray-500 mt-0.5">A short summary and a few suggestions, based on your data only.</p>
        </div>
        <button className="btn-primary" onClick={generate} disabled={loading}>
          {loading ? 'Generating…' : insights ? 'Regenerate' : 'Generate insights'}
        </button>
      </div>

      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}

      {!insights && !loading && !error && (
        <p className="text-sm text-gray-400">Click "Generate insights" to get an AI summary of your organization.</p>
      )}

      {loading && <p className="text-sm text-gray-400">Analyzing your projects, tasks and team workload…</p>}

      {insights && (
        <div className="space-y-4">
          <p className="text-sm text-gray-700 leading-relaxed">{insights.summary}</p>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Recommendations</p>
            <ul className="space-y-2">
              {insights.recommendations.map((rec, idx) => (
                <li key={idx} className="text-sm text-gray-700 flex gap-2">
                  <span className="text-brand-600">•</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default AiInsights;
