import React, { createContext, useState, useEffect, useMemo, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { setAuthToken, registerLogoutCallback } from '../api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    try {
      await AsyncStorage.multiRemove(['token', 'user']);
      setAuthToken(null);
      setToken(null);
      setUser(null);
    } catch (e) {
      console.warn('Logout error', e);
    }
  }, []);

  useEffect(() => {
    registerLogoutCallback(logout);
    const restoreSession = async () => {
      try {
        const [[, storedToken], [, storedUser]] = await AsyncStorage.multiGet(['token', 'user']);
        if (storedToken && storedUser) {
          const parsedUser = JSON.parse(storedUser);
          setAuthToken(storedToken);
          setToken(storedToken);
          setUser(parsedUser);
        }
      } catch (e) {
        console.warn('Failed to restore session', e);
      } finally {
        setLoading(false);
      }
    };
    restoreSession();
  }, [logout]);

  const login = useCallback(async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token: receivedToken, user: receivedUser } = res.data;
    setAuthToken(receivedToken);
    setToken(receivedToken);
    setUser(receivedUser);
    await AsyncStorage.multiSet([
      ['token', receivedToken],
      ['user', JSON.stringify(receivedUser)],
    ]);
    return receivedUser;
  }, []);

  const register = useCallback(async (name, email, password, phone) => {
    const res = await api.post('/auth/register', { name, email, password, phone });
    const { token: receivedToken, user: receivedUser } = res.data;
    setAuthToken(receivedToken);
    setToken(receivedToken);
    setUser(receivedUser);
    await AsyncStorage.multiSet([
      ['token', receivedToken],
      ['user', JSON.stringify(receivedUser)],
    ]);
    return receivedUser;
  }, []);

  const updateUserInContext = useCallback(async (updatedFields) => {
    setUser((prev) => {
      const merged = { ...prev, ...updatedFields };
      AsyncStorage.setItem('user', JSON.stringify(merged)).catch(() => {});
      return merged;
    });
  }, []);

  // Performance rule: memoize auth context value to prevent wasteful consumer re-renders
  const contextValue = useMemo(
    () => ({
      user,
      token,
      loading,
      login,
      register,
      logout,
      updateUserInContext,
    }),
    [user, token, loading, login, register, logout, updateUserInContext]
  );

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
};
