"use client";

import { useLabStore } from "../store/useLabStore";

export default function ToastContainer() {
  const toasts = useLabStore((s) => s.toasts);
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
