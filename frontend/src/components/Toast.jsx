import { createContext, useContext, useState, useCallback } from 'react';
import { Icon } from './ui';

const ToastCtx = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, type = 'ok', duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), duration);
  }, []);

  const remove = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="toast-wrap" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            <span className="toast-ico">
              {t.type === 'ok'   && <Icon name="check"  size={15} />}
              {t.type === 'error'&& <Icon name="close"  size={15} />}
              {t.type === 'warn' && <Icon name="bell"   size={15} />}
            </span>
            <span className="toast-msg">{t.message}</span>
            <button className="toast-x" onClick={() => remove(t.id)}>
              <Icon name="close" size={13} />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
