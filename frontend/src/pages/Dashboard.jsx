import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import AiInsights from '../components/AiInsights';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard')
      .then(({ data }) => setStats(data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard'));
  }, []);

  if (error) {
    return (
      <Layout>
        <p className="text-red-600">{error}</p>
      </Layout>
    );
  }

  if (!stats) {
    return (
      <Layout>
        <p className="text-gray-500">Loading dashboard…</p>
      </Layout>
    );
  }

  const taskEntries = Object.entries(stats.tasksByStatus);
  const maxTasks = Math.max(...taskEntries.map(([, v]) => v), 1);

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
        <p className="text-gray-500 text-sm mt-1">
          Here's what's happening at {stats.organization.name} today.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Employees" value={stats.counts.employees} icon="👥" />
        <StatCard label="Projects" value={stats.counts.projects} icon="📁" />
        <StatCard label="Active Projects" value={stats.counts.activeProjects} icon="🚀" accent="bg-green-50 text-green-700" />
        <StatCard label="Customers" value={stats.counts.customers} icon="🤝" accent="bg-purple-50 text-purple-700" />
      </div>

      {/* Advanced Business Analytics: task completion + overdue tasks */}
      {stats.taskStats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            label="Task completion"
            value={`${stats.taskStats.completionPercentage}%`}
            icon="📈"
            accent="bg-brand-50 text-brand-700"
          />
          <StatCard
            label="Overdue tasks"
            value={stats.taskStats.overdue}
            icon="⏰"
            accent={stats.taskStats.overdue > 0 ? 'bg-red-50 text-red-700' : 'bg-gray-50 text-gray-600'}
          />
          {isAdmin && stats.riskSummary && (
            <StatCard
              label="High-risk projects"
              value={stats.riskSummary.high}
              icon="⚠️"
              accent={stats.riskSummary.high > 0 ? 'bg-orange-50 text-orange-700' : 'bg-gray-50 text-gray-600'}
            />
          )}
          {isAdmin && stats.overloadedEmployees && (
            <StatCard
              label="Overloaded employees"
              value={stats.overloadedEmployees.length}
              icon="🧑‍💻"
              accent={stats.overloadedEmployees.length > 0 ? 'bg-red-50 text-red-700' : 'bg-gray-50 text-gray-600'}
            />
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Tasks by status</h2>
          <div className="space-y-3">
            {taskEntries.map(([status, count]) => (
              <div key={status}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="capitalize text-gray-600">{status.replace('_', ' ')}</span>
                  <span className="font-medium text-gray-900">{count}</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-600 rounded-full" style={{ width: `${(count / maxTasks) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Recent activity</h2>
          {stats.recentActivity.length === 0 ? (
            <p className="text-sm text-gray-400">No recent activity yet.</p>
          ) : (
            <ul className="space-y-3">
              {stats.recentActivity.map((log) => (
                <li key={log._id} className="text-sm">
                  <span className="font-medium text-gray-900">{log.actorName || 'System'}</span>{' '}
                  <span className="text-gray-500">{log.action.replace(/_/g, ' ').toLowerCase()}</span>
                  <span className="block text-xs text-gray-400">{new Date(log.createdAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {isAdmin && (
        <>
          {/* Project & Task Risk Detection */}
          {stats.projectRisks && (
            <div className="card p-5 mb-6">
              <h2 className="font-semibold text-gray-900 mb-4">Project risk overview</h2>
              {stats.projectRisks.length === 0 ? (
                <p className="text-sm text-gray-400">No projects yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-gray-500">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Project</th>
                        <th className="py-2 pr-4 font-medium">Progress</th>
                        <th className="py-2 pr-4 font-medium">Overdue tasks</th>
                        <th className="py-2 pr-4 font-medium">Risk</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {stats.projectRisks.map((p) => (
                        <tr key={p._id}>
                          <td className="py-2 pr-4 font-medium text-gray-900">
                            <Link to={`/projects/${p._id}`} className="hover:text-brand-600">
                              {p.name}
                            </Link>
                          </td>
                          <td className="py-2 pr-4 w-40">
                            <div className="flex items-center gap-2">
                              <div className="h-2 flex-1 bg-gray-100 rounded-full overflow-hidden">
                                <div className="h-full bg-brand-600 rounded-full" style={{ width: `${p.progress}%` }} />
                              </div>
                              <span className="text-xs text-gray-500 w-9 text-right">{p.progress}%</span>
                            </div>
                          </td>
                          <td className="py-2 pr-4 text-gray-600">{p.overdueTasks}</td>
                          <td className="py-2 pr-4">
                            <Badge value={p.riskLevel} label={p.riskLevel.toUpperCase()} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Employee Workload Management */}
          {stats.employeeWorkload && (
            <div className="card p-5 mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-gray-900">Employee workload</h2>
                {stats.overloadedEmployees.length > 0 && (
                  <span className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-full px-3 py-1">
                    ⚠️ {stats.overloadedEmployees.length} employee{stats.overloadedEmployees.length > 1 ? 's are' : ' is'} overloaded
                  </span>
                )}
              </div>
              {stats.employeeWorkload.length === 0 ? (
                <p className="text-sm text-gray-400">No employees yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-gray-500">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Employee</th>
                        <th className="py-2 pr-4 font-medium">Active tasks</th>
                        <th className="py-2 pr-4 font-medium">Overdue tasks</th>
                        <th className="py-2 pr-4 font-medium">Workload</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {stats.employeeWorkload.map((e) => (
                        <tr key={e._id} className={e.workloadLevel === 'high' ? 'bg-red-50/40' : ''}>
                          <td className="py-2 pr-4 font-medium text-gray-900">{e.name}</td>
                          <td className="py-2 pr-4 text-gray-600">{e.activeTasks}</td>
                          <td className="py-2 pr-4 text-gray-600">{e.overdueTasks}</td>
                          <td className="py-2 pr-4">
                            <Badge value={e.workloadLevel} label={e.workloadLevel.toUpperCase()} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* AI Business Insights */}
          <AiInsights />
        </>
      )}
    </Layout>
  );
};

export default Dashboard;
