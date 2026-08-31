import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import EmptyState from '../components/EmptyState';
import Badge from '../components/Badge';
import api from '../services/api';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/notifications')
      .then(({ data }) => setNotifications(data.notifications))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const markRead = async (id) => {
    await api.put(`/notifications/${id}/read`);
    load();
  };

  const markAllRead = async () => {
    await api.put('/notifications/read-all');
    load();
  };

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-500 text-sm mt-1">Updates relevant to you</p>
        </div>
        <button className="btn-secondary" onClick={markAllRead}>
          Mark all as read
        </button>
      </div>

      <div className="card divide-y divide-gray-100">
        {loading ? (
          <p className="p-6 text-gray-500">Loading…</p>
        ) : notifications.length === 0 ? (
          <EmptyState title="You're all caught up" subtitle="No notifications yet." />
        ) : (
          notifications.map((n) => (
            <div key={n._id} className={`p-5 flex items-start justify-between gap-4 ${!n.read ? 'bg-brand-50/40' : ''}`}>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium text-gray-900">{n.title}</p>
                  <Badge value={n.type} />
                </div>
                <p className="text-sm text-gray-600 mt-1">{n.message}</p>
                <p className="text-xs text-gray-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
              </div>
              {!n.read && (
                <button onClick={() => markRead(n._id)} className="text-brand-600 text-xs font-medium whitespace-nowrap">
                  Mark read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </Layout>
  );
};

export default Notifications;
