import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const { i18n } = useTranslation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    const token = localStorage.getItem('seerah_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      if (data.user?.preferredLanguage && !localStorage.getItem('seerah_lang_manual')) {
        i18n.changeLanguage(data.user.preferredLanguage);
      }
    } catch {
      localStorage.removeItem('seerah_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [i18n]);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    localStorage.setItem('seerah_token', data.token);
    setUser(data.user);
    if (data.user?.preferredLanguage) {
      i18n.changeLanguage(data.user.preferredLanguage);
    }
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('seerah_token', data.token);
    setUser(data.user);
    if (data.user?.preferredLanguage) {
      i18n.changeLanguage(data.user.preferredLanguage);
    }
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('seerah_token');
    setUser(null);
  };

  const updateUserState = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshUser: fetchMe, updateUserState }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
