import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import api from '../services/api';

const STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done'];

const Tasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const load = () => {
    setLoading(true);
    api
      .get('/tasks', { params: statusFilter ? { status: statusFilter } : {} })
      .then(({ data }) => setTasks(data))
      .finally(() => setLoading(false));
  };

  useEffect(load, [statusFilter]);

  const updateStatus = async (id, status) => {
    await api.put(`/tasks/${id}`, { status });
    load();
  };

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
          <p className="text-gray-500 text-sm mt-1">All tasks visible to you across projects</p>
        </div>
        <select className="input w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="p-6 text-gray-500">Loading…</p>
        ) : tasks.length === 0 ? (
          <EmptyState title="No tasks found" subtitle="Tasks assigned to you will show up here." />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="px-5 py-3 font-medium">Task</th>
                <th className="px-5 py-3 font-medium hidden sm:table-cell">Project</th>
                <th className="px-5 py-3 font-medium hidden md:table-cell">Assignee</th>
                <th className="px-5 py-3 font-medium">Priority</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tasks.map((t) => (
                <tr key={t._id}>
                  <td className="px-5 py-3 font-medium text-gray-900">{t.title}</td>
                  <td className="px-5 py-3 hidden sm:table-cell text-gray-600">{t.project?.name}</td>
                  <td className="px-5 py-3 hidden md:table-cell text-gray-600">{t.assignedTo?.name || 'Unassigned'}</td>
                  <td className="px-5 py-3">
                    <Badge value={t.priority} />
                  </td>
                  <td className="px-5 py-3">
                    <select
                      className="input !py-1 !text-xs w-auto"
                      value={t.status}
                      onChange={(e) => updateStatus(t._id, e.target.value)}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Layout>
  );
};

export default Tasks;
