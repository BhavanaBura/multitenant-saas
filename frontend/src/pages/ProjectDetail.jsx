import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Layout from '../components/Layout';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const emptyTaskForm = { title: '', description: '', assignedTo: '', status: 'todo', priority: 'medium', dueDate: '' };

const ProjectDetail = () => {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyTaskForm);
  const [error, setError] = useState('');

  const load = () => {
    Promise.all([api.get(`/projects/${id}`), api.get('/employees')]).then(([p, e]) => {
      setData(p.data);
      setEmployees(e.data);
    });
  };

  useEffect(load, [id]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/tasks', { ...form, project: id });
      setModalOpen(false);
      setForm(emptyTaskForm);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create task');
    }
  };

  const updateTaskStatus = async (taskId, status) => {
    await api.put(`/tasks/${taskId}`, { status });
    load();
  };

  if (!data) {
    return (
      <Layout>
        <p className="text-gray-500">Loading…</p>
      </Layout>
    );
  }

  const { project, tasks, risk } = data;

  return (
    <Layout>
      <Link to="/projects" className="text-sm text-brand-600 mb-3 inline-block">
        &larr; Back to projects
      </Link>

      <div className="card p-6 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
            <p className="text-gray-500 mt-1">{project.description}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge value={project.status} />
            {risk && <Badge value={risk.level} label={`${risk.level.toUpperCase()} RISK`} />}
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 text-sm">
          <div>
            <p className="text-gray-400">Customer</p>
            <p className="font-medium text-gray-900">{project.customer?.name || '—'}</p>
          </div>
          <div>
            <p className="text-gray-400">Budget</p>
            <p className="font-medium text-gray-900">${project.budget?.toLocaleString() || 0}</p>
          </div>
          <div>
            <p className="text-gray-400">Due date</p>
            <p className="font-medium text-gray-900">{project.dueDate ? new Date(project.dueDate).toLocaleDateString() : '—'}</p>
          </div>
          <div>
            <p className="text-gray-400">Members</p>
            <p className="font-medium text-gray-900">{project.members?.length || 0}</p>
          </div>
        </div>

        {risk && (
          <div className="mt-5 pt-5 border-t border-gray-100">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-500">Progress</span>
              <span className="font-medium text-gray-900">{risk.progress}%</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-3">
              <div className="h-full bg-brand-600 rounded-full" style={{ width: `${risk.progress}%` }} />
            </div>
            <p className="text-xs text-gray-500">
              Risk factors: {risk.reasons.join(', ')}
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Tasks</h2>
        <button className="btn-primary" onClick={() => setModalOpen(true)}>
          + New task
        </button>
      </div>

      <div className="card overflow-hidden">
        {tasks.length === 0 ? (
          <p className="p-6 text-gray-500 text-sm">No tasks yet for this project.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="px-5 py-3 font-medium">Task</th>
                <th className="px-5 py-3 font-medium hidden sm:table-cell">Assignee</th>
                <th className="px-5 py-3 font-medium">Priority</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tasks.map((t) => (
                <tr key={t._id}>
                  <td className="px-5 py-3 font-medium text-gray-900">{t.title}</td>
                  <td className="px-5 py-3 hidden sm:table-cell text-gray-600">{t.assignedTo?.name || 'Unassigned'}</td>
                  <td className="px-5 py-3">
                    <Badge value={t.priority} />
                  </td>
                  <td className="px-5 py-3">
                    <select
                      className="input !py-1 !text-xs w-auto"
                      value={t.status}
                      onChange={(e) => updateTaskStatus(t._id, e.target.value)}
                    >
                      <option value="todo">To do</option>
                      <option value="in_progress">In progress</option>
                      <option value="review">Review</option>
                      <option value="done">Done</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New task"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button className="btn-primary" form="task-form" type="submit">
              Create task
            </button>
          </>
        }
      >
        <form id="task-form" onSubmit={handleCreateTask} className="space-y-4">
          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
          <div>
            <label className="label">Title</label>
            <input required className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              className="input"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Assign to</label>
            <select className="input" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}>
              <option value="">— Unassigned —</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Priority</label>
              <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="label">Due date</label>
              <input
                type="date"
                className="input"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
            </div>
          </div>
        </form>
      </Modal>
    </Layout>
  );
};

export default ProjectDetail;
