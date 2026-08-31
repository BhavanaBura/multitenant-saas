import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const PLANS = [
  { id: 'free', name: 'Free', price: '$0', limits: { maxEmployees: 5, maxProjects: 3, maxCustomers: 10 } },
  { id: 'pro', name: 'Pro', price: '$49/mo', limits: { maxEmployees: 50, maxProjects: 50, maxCustomers: 500 } },
  { id: 'enterprise', name: 'Enterprise', price: 'Contact us', limits: { maxEmployees: '∞', maxProjects: '∞', maxCustomers: '∞' } },
];

const Subscription = () => {
  const { organization, setOrganization } = useAuth();
  const [data, setData] = useState(null);
  const [updating, setUpdating] = useState(false);

  const load = () => {
    api.get('/subscription').then(({ data }) => setData(data));
  };

  useEffect(load, []);

  const changePlan = async (plan) => {
    setUpdating(true);
    try {
      const { data: res } = await api.put('/subscription', { plan });
      const updatedOrg = { ...organization, plan: res.plan };
      localStorage.setItem('organization', JSON.stringify(updatedOrg));
      setOrganization(updatedOrg);
      load();
    } finally {
      setUpdating(false);
    }
  };

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Subscription</h1>
        <p className="text-gray-500 text-sm mt-1">Manage your plan and usage limits</p>
      </div>

      {data && (
        <div className="card p-5 mb-6">
          <h2 className="font-semibold text-gray-900 mb-4">Current usage — {data.plan} plan</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              ['Employees', data.usage.employees, data.limits.maxEmployees],
              ['Projects', data.usage.projects, data.limits.maxProjects],
              ['Customers', data.usage.customers, data.limits.maxCustomers],
            ].map(([label, used, limit]) => {
              const limitDisplay = limit === null || limit === undefined || !isFinite(limit) ? '∞' : limit;
              const pct = isFinite(limit) && limit > 0 ? Math.min((used / limit) * 100, 100) : 20;
              return (
                <div key={label}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{label}</span>
                    <span className="font-medium text-gray-900">
                      {used} / {limitDisplay}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-brand-600 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PLANS.map((plan) => (
          <div
            key={plan.id}
            className={`card p-6 ${data?.plan === plan.id ? 'ring-2 ring-brand-600' : ''}`}
          >
            <h3 className="font-semibold text-gray-900 text-lg">{plan.name}</h3>
            <p className="text-2xl font-bold text-gray-900 mt-1">{plan.price}</p>
            <ul className="text-sm text-gray-600 mt-4 space-y-1">
              <li>Up to {plan.limits.maxEmployees} employees</li>
              <li>Up to {plan.limits.maxProjects} projects</li>
              <li>Up to {plan.limits.maxCustomers} customers</li>
            </ul>
            <button
              disabled={updating || data?.plan === plan.id}
              onClick={() => changePlan(plan.id)}
              className={`mt-5 w-full ${data?.plan === plan.id ? 'btn-secondary' : 'btn-primary'}`}
            >
              {data?.plan === plan.id ? 'Current plan' : 'Switch to this plan'}
            </button>
          </div>
        ))}
      </div>
    </Layout>
  );
};

export default Subscription;
