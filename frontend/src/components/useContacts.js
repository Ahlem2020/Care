import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { useToast } from './Toast';

export const ContactsContext = createContext(null);

export function useContacts(user) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);
  const toast = useToast();
  const generation = useRef(0);
  const latest = useRef(null);
  const refresh = useCallback(async () => {
    const token = ++generation.current;
    try {
      const data = await api.contacts();
      if (generation.current !== token) return;
      if (latest.current !== null && data.some(d => d.unread && d.last > latest.current && !d.mine)) {
        toast('Nouvelle notification dans vos échanges.', 'warn');
      }
      latest.current = data[0]?.last || 0;
      setRows(data);
      setError(false);
    } catch {
      if (generation.current === token) setError(true);
    }
  }, [toast]);
  useEffect(() => {
    if (!['doctor', 'patient'].includes(user?.role)) {
      setRows(null);
      setError(false);
      return;
    }
    latest.current = null;
    setRows(null);
    const poll = () => { if (!document.hidden) refresh(); };
    poll();
    const timer = setInterval(poll, 10000);
    document.addEventListener('visibilitychange', poll);
    return () => {
      generation.current++;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', poll);
    };
  }, [user?.id, user?.role, refresh]);
  return { rows, error, refresh, count: rows?.reduce((sum, d) => sum + d.unread, 0) || 0 };
}
