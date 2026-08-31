import React from 'react';

const EmptyState = ({ title, subtitle, action }) => (
  <div className="text-center py-14">
    <p className="text-gray-900 font-medium">{title}</p>
    {subtitle && <p className="text-gray-500 text-sm mt-1">{subtitle}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export default EmptyState;
