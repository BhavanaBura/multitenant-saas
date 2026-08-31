import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkBase = 'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors';
const linkClasses = ({ isActive }) =>
  `${linkBase} ${isActive ? 'bg-brand-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`;

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/employees', label: 'Employees', icon: '👥' },
  { to: '/projects', label: 'Projects', icon: '📁' },
  { to: '/tasks', label: 'Tasks', icon: '✅' },
  { to: '/customers', label: 'Customers', icon: '🤝' },
  { to: '/notifications', label: 'Notifications', icon: '🔔' },
  { to: '/audit-logs', label: 'Audit Logs', icon: '📜', adminOnly: true },
  { to: '/subscription', label: 'Subscription', icon: '💳', adminOnly: true },
];

const Sidebar = ({ open, onClose }) => {
  const { isAdmin, organization } = useAuth();

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed lg:static z-40 inset-y-0 left-0 w-64 bg-white border-r border-gray-200 flex flex-col transform transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center gap-2 px-5 border-b border-gray-200">
          <div className="h-8 w-8 rounded-lg bg-brand-600 text-white flex items-center justify-center font-bold">O</div>
          <div>
            <p className="font-semibold text-gray-900 leading-none">OpsHub</p>
            <p className="text-xs text-gray-500">{organization?.name}</p>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin).map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClasses} onClick={onClose}>
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-200 text-xs text-gray-400">
          Plan: <span className="font-medium capitalize text-gray-600">{organization?.plan}</span>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
