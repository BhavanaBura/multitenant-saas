import React from 'react';

const COLOR_MAP = {
  // status colors reused across projects / tasks / customers
  active: 'bg-green-100 text-green-700',
  planned: 'bg-blue-100 text-blue-700',
  on_hold: 'bg-yellow-100 text-yellow-700',
  completed: 'bg-gray-200 text-gray-700',
  todo: 'bg-gray-100 text-gray-700',
  in_progress: 'bg-blue-100 text-blue-700',
  review: 'bg-purple-100 text-purple-700',
  done: 'bg-green-100 text-green-700',
  lead: 'bg-yellow-100 text-yellow-700',
  inactive: 'bg-gray-200 text-gray-600',
  low: 'bg-gray-100 text-gray-600',
  medium: 'bg-blue-100 text-blue-700',
  high: 'bg-orange-100 text-orange-700',
  urgent: 'bg-red-100 text-red-700',
  admin: 'bg-brand-100 text-brand-700',
  employee: 'bg-gray-100 text-gray-700',
};

const Badge = ({ value, label }) => {
  const classes = COLOR_MAP[value] || 'bg-gray-100 text-gray-700';
  return <span className={`badge ${classes}`}>{label || value?.replace('_', ' ')}</span>;
};

export default Badge;
