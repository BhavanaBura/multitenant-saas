import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Acme Corp — Admin', email: 'admin@acme.test', slug: 'acme-corp' },
  { label: 'Acme Corp — Employee', email: 'ethan@acme.test', slug: 'acme-corp' },
  { label: 'Globex Inc — Admin', email: 'admin@globex.test', slug: 'globex-inc' },
  { label: 'Globex Inc — Employee', email: 'marcus@globex.test', slug: 'globex-inc' },
];

const Login = () => {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', organizationSlug: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
  };

  const fillDemo = (acct) => {
    setForm({ email: acct.email, password: 'Password123!', organizationSlug: acct.slug });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="h-12 w-12 rounded-xl bg-brand-600 text-white flex items-center justify-center font-bold text-xl mx-auto mb-3">
            O
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Sign in to OpsHub</h1>
          <p className="text-gray-500 text-sm mt-1">Multi-tenant business operations platform</p>
        </div>

        <div className="card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                required
                className="input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@company.com"
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                type="password"
                required
                className="input"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
              />
            </div>
            <div>
              <label className="label">Organization slug (optional)</label>
              <input
                type="text"
                className="input"
                value={form.organizationSlug}
                onChange={(e) => setForm({ ...form, organizationSlug: e.target.value })}
                placeholder="e.g. acme-corp"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-gray-200">
            <p className="text-xs font-medium text-gray-500 mb-2">Quick demo logins (tenant isolation demo)</p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acct) => (
                <button key={acct.email} type="button" onClick={() => fillDemo(acct)} className="btn-secondary !text-xs !py-1.5">
                  {acct.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">Password for all demo accounts: Password123!</p>
          </div>
        </div>

        <p className="text-center text-sm text-gray-500 mt-4">
          New organization?{' '}
          <Link to="/register" className="text-brand-600 font-medium">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
