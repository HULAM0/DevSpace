"use client";
import { createContext, useCallback, useContext, useState } from "react";
import Icon from "@/components/Icon";

const ToastContext = createContext({ showToast: () => {} });

const DURATION_MS = 5000;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, closing: true } : t)));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 300);
  }, []);

  const showToast = useCallback(
    (message, type = "success", title) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const heading = title || (type === "error" ? "Something went wrong" : type === "info" ? "Notification" : "Success");
      setToasts((prev) => [...prev.slice(-2), { id, message, type, title: heading, closing: false }]);
      setTimeout(() => dismiss(id), DURATION_MS);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast-card ${t.type} ${t.closing ? "closing" : ""}`}>
            <div className="toast-body">
              <span className={`kpi-icon ${t.type === "error" ? "red" : t.type === "info" ? "blue" : "green"}`} style={{ width: 34, height: 34, borderRadius: 10 }}>
                <Icon name={t.type === "error" ? "alert" : t.type === "info" ? "bell" : "checkCircle"} size={17} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>{t.title}</div>
                <div className="muted" style={{ fontSize: 12.5, marginTop: 1 }}>{t.message}</div>
              </div>
              <button type="button" className="btn-ghost btn-icon btn-sm" onClick={() => dismiss(t.id)} aria-label="Dismiss">
                <Icon name="x" size={14} />
              </button>
            </div>
            {/* Real shrinking progress line (no countdown numbers) */}
            <div className="toast-progress">
              <span style={{ animationDuration: `${DURATION_MS}ms` }} />
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
