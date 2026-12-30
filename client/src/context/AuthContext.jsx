import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, readError, SESSION_ENDED, tokenStore } from '@/api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(tokenStore.get() ? 'loading' : 'ready');
  const [error, setError] = useState('');

  const loadUser = useCallback(async () => {
    if (!tokenStore.get()) return;
    setStatus('loading');
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setStatus('ready');
    } catch (cause) {
      setError(readError(cause).message);
      // A rejected login clears the token; an outage keeps it so the owner can retry.
      setStatus(tokenStore.get() ? 'failed' : 'ready');
    }
  }, []);

  useEffect(() => { loadUser(); }, [loadUser]);

  useEffect(() => {
    const endSession = () => setUser(null);
    window.addEventListener(SESSION_ENDED, endSession);
    return () => window.removeEventListener(SESSION_ENDED, endSession);
  }, []);

  const value = useMemo(() => {
    const start = (path) => async (form) => {
      const { data } = await api.post(path, form);
      tokenStore.set(data.token);
      setUser(data.user);
      setStatus('ready');
    };
    return {
      user,
      status,
      error,
      retry: loadUser,
      login: start('/auth/login'),
      register: start('/auth/register'),
      updateBusiness: (business) => setUser((current) => ({ ...current, business })),
      logout: () => { tokenStore.clear(); setUser(null); setStatus('ready'); },
    };
  }, [user, status, error, loadUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
