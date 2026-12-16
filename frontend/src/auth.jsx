import { createContext, useContext, useEffect, useState } from 'react';
import { api, setAccess, tryRefresh } from './api';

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
    (async () => {
      try {
        if (await tryRefresh()) setUser(await api.me());
      } catch (_e) { /* no session */ }
      setLoading(false);
    })();
  }, []);

  const login = async (email, password) => {
    const res = await api.login(email, password);
    setAccess(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const updateAvatar = async portrait => setUser(await api.updateAvatar(portrait));

  const logout = async () => {
    try { await api.logout(); } catch (_e) { /* ignore */ }
    setAccess(null);
    setUser(null);
    location.href = '/login';
  };

  return <AuthCtx.Provider value={{ user, loading, login, logout, updateAvatar }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
