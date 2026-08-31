import React, { createContext, useContext, useState, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });
  const [organization, setOrganization] = useState(() => {
    const stored = localStorage.getItem('organization');
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(false);

  const persistSession = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    localStorage.setItem('organization', JSON.stringify(data.organization));
    setUser(data.user);
    setOrganization(data.organization);
  };

  const login = useCallback(async ({ email, password, organizationSlug }) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password, organizationSlug });
      persistSession(data);
      return data;
    } finally {
      setLoading(false);
    }
  }, []);

  const registerOrganization = useCallback(async (payload) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register-organization', payload);
      persistSession(data);
      return data;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('organization');
    setUser(null);
    setOrganization(null);
  }, []);

  const isAuthenticated = !!user && !!localStorage.getItem('token');
  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{ user, organization, loading, login, registerOrganization, logout, isAuthenticated, isAdmin, setOrganization }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
