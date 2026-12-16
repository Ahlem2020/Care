import { useEffect } from 'react';

// Keep the last view stable during refresh and ignore late responses.
export function useAvailability(load, receive, fail) {
  useEffect(() => {
    let live = true;
    let pending = false;
    async function refresh() {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const data = await load();
        if (live) receive(data);
      } catch {
        if (live) fail();
      } finally { pending = false; }
    }
    refresh();
    const timer = setInterval(refresh, 15000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    window.addEventListener('availabilitychange', refresh);
    return () => {
      live = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('availabilitychange', refresh);
    };
  }, [load, receive, fail]);
}
