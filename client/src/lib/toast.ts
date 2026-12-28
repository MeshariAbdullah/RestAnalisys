type ToastType = "success" | "error" | "info";

export interface ToastEvent {
  id: number;
  type: ToastType;
  message: string;
}

type Listener = (event: ToastEvent) => void;

let nextId = 0;
const listeners: Set<Listener> = new Set();

function emit(type: ToastType, message: string) {
  const event: ToastEvent = { id: ++nextId, type, message };
  listeners.forEach((fn) => fn(event));
}

export const toast = {
  success: (message: string) => emit("success", message),
  error: (message: string) => emit("error", message),
  info: (message: string) => emit("info", message),
};

export function onToast(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
