import { createContext, useCallback, useContext, useState } from "react";

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = (id) => setToasts((list) => list.filter((t) => t.id !== id));
  const toast = useCallback((message, tone = "success") => {
    const id = Math.random();
    setToasts((list) => [...list.slice(-3), { id, message, tone }]);
    setTimeout(() => dismiss(id), tone === "error" ? 8000 : 4000);
  }, []);
  return (
    <ToastContext value={toast}>
      {children}
      <div aria-live="polite" data-react-aria-top-layer="true" className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+1rem)] z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <button key={t.id} type="button" onClick={() => dismiss(t.id)} className={`pointer-events-auto max-w-md rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${t.tone === "error" ? "border-red-700 bg-red-700 text-white" : "border-on-primary bg-primary text-on-primary"}`}>
            {t.message}
          </button>
        ))}
      </div>
    </ToastContext>
  );
}
