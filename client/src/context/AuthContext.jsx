import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAIConfig } from './AIConfigContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { saveConfig } = useAIConfig();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initAuth() {
      const token = api.getToken();
      if (token) {
        try {
          const res = await api.getMe();
          if (res.success && res.user) {
            setUser(res.user);
            setLoading(false);
            return;
          }
        } catch (err) {
          console.warn('Existing token invalid, re-authenticating...');
        }
      }
      
      // Auto demo login for instant exploration
      try {
        const res = await api.demoLogin();
        if (res.success && res.user) {
          setUser(res.user);
        }
      } catch (e) {
        console.error('Failed to auto-demo login:', e);
      } finally {
        setLoading(false);
      }
    }

    initAuth();
  }, []);

  const login = async (email, password) => {
    const res = await api.login(email, password);
    if (res.success) {
      setUser(res.user);
    }
    return res;
  };

  const register = async (name, email, password, target_title) => {
    const res = await api.register(name, email, password, target_title);
    if (res.success) {
      setUser(res.user);
    }
    return res;
  };

  const demoLogin = async () => {
    setLoading(true);
    try {
      const res = await api.demoLogin();
      if (res.success) {
        setUser(res.user);
      }
      return res;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    api.setToken(null);
    saveConfig({ mode: 'platform', apiKey: '' });
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, isAuthenticated: !!user, login, register, demoLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
