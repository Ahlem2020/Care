import { createContext, useContext, useEffect, useState } from 'react';
import { api, getAccess, setTokens, clearTokens } from './api';

export const dashboardPath = {
  admin: '/admin',
  doctor: '/medecin',
  patient: '/espace-patient',
  doctor_pending: '/candidature',
};

export const roleLabels = {
  admin: 'Administrateur',
  doctor: 'Médecin',
  patient: 'Patient',
  doctor_pending: 'Médecin en attente',
};

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getAccess()) { setLoading(false); return; }
    api.me()
      .then(setUser)
      .catch(() => clearTokens())
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await api.login(email, password);
    setTokens(res.access_token, res.refresh_token);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    try { await api.logout(); } catch (_e) { /* ignore */ }
    clearTokens();
    setUser(null);
    location.href = '/login';
  };

  return <AuthCtx.Provider value={{ user, loading, login, logout }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
