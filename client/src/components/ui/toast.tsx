import React, { useEffect, useState, useCallback } from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";
import { onToast, type ToastEvent } from "@/lib/toast";

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
} as const;

const STYLES = {
  success: "border-green-800 bg-green-950/90 text-green-200",
  error: "border-red-800 bg-red-950/90 text-red-200",
  info: "border-blue-800 bg-blue-950/90 text-blue-200",
} as const;

const ICON_STYLES = {
  success: "text-green-400",
  error: "text-red-400",
  info: "text-blue-400",
} as const;

export default function Toaster() {
  const [toasts, setToasts] = useState<ToastEvent[]>([]);

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    return onToast((event) => {
      setToasts((prev) => [...prev, event]);
      setTimeout(() => remove(event.id), 4000);
    });
  }, [remove]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => {
        const Icon = ICONS[t.type];
        return (
          <div
            key={t.id}
            className={`flex items-start gap-3 rounded-lg border px-4 py-3 shadow-lg backdrop-blur-sm animate-in slide-in-from-right-5 fade-in duration-200 ${STYLES[t.type]}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${ICON_STYLES[t.type]}`} />
            <p className="text-sm flex-1">{t.message}</p>
            <button
              onClick={() => remove(t.id)}
              className="shrink-0 opacity-60 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
