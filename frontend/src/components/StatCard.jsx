import React from 'react';

const StatCard = ({ label, value, icon, accent = 'bg-brand-50 text-brand-700' }) => (
  <div className="card p-5 flex items-center gap-4">
    <div className={`h-11 w-11 rounded-lg flex items-center justify-center text-xl ${accent}`}>{icon}</div>
    <div>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-semibold text-gray-900">{value}</p>
    </div>
  </div>
);

export default StatCard;
