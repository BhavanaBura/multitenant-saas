import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const emptyForm = { name: '', description: '', customer: '', status: 'planned', dueDate: '', budget: '' };

const Projects = () => {
  const { isAdmin } = useAuth();
  const [projects, setProjects] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([api.get('/projects'), api.get('/customers')])
      .then(([p, c]) => {
        setProjects(p.data);
        setCustomers(c.data);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/projects', { ...form, budget: Number(form.budget) || 0 });
      setModalOpen(false);
      setForm(emptyForm);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create project');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this project and all its tasks?')) return;
    await api.delete(`/projects/${id}`);
    load();
  };

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
          <p className="text-gray-500 text-sm mt-1">All projects for your organization</p>
        </div>
        {isAdmin && (
          <button className="btn-primary" onClick={() => setModalOpen(true)}>
            + New project
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : projects.length === 0 ? (
        <div className="card">
          <EmptyState title="No projects yet" subtitle="Create your first project to start tracking work." />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <Link to={`/projects/${p._id}`} key={p._id} className="card p-5 hover:shadow-md transition-shadow block">
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold text-gray-900">{p.name}</h3>
                <div className="flex items-center gap-1.5">
                  <Badge value={p.status} />
                  {p.riskLevel && <Badge value={p.riskLevel} label={`${p.riskLevel.toUpperCase()} RISK`} />}
                </div>
              </div>
              <p className="text-sm text-gray-500 line-clamp-2 mb-3">{p.description || 'No description'}</p>
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>{p.customer?.name || 'No customer'}</span>
                <span>{p.dueDate ? new Date(p.dueDate).toLocaleDateString() : 'No due date'}</span>
              </div>
              {isAdmin && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    handleDelete(p._id);
                  }}
                  className="mt-3 text-red-500 hover:text-red-700 text-xs font-medium"
                >
                  Delete
                </button>
              )}
            </Link>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New project"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button className="btn-primary" form="project-form" type="submit">
              Create project
            </button>
          </>
        }
      >
        <form id="project-form" onSubmit={handleCreate} className="space-y-4">
          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
          <div>
            <label className="label">Name</label>
            <input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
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
            <label className="label">Customer</label>
            <select className="input" value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })}>
              <option value="">— None —</option>
              {customers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="planned">Planned</option>
                <option value="active">Active</option>
                <option value="on_hold">On hold</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="label">Budget ($)</label>
              <input
                type="number"
                className="input"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
              />
            </div>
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
        </form>
      </Modal>
    </Layout>
  );
};

export default Projects;
