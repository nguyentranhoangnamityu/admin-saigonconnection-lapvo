import {
  useState,
  useEffect,
  createContext,
  useContext,
  useCallback,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import { cn } from "../lib/utils";
import { CheckCircle, AlertCircle, X } from "lucide-react";
import brandLogo from "../assets/logo.svg";

export function Button({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "inline-flex h-9 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-red to-brand-maroon px-5 text-sm font-bold text-white shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0",
        className,
      )}
      {...props}
    />
  );
}

export function GhostButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "inline-flex h-9 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-sm font-bold text-slate-700 shadow-sm transition-all duration-300 hover:bg-slate-50 hover:text-brand-red hover:border-brand-red disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-red focus:ring-2 focus:ring-brand-red/10",
        props.className,
      )}
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        "h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none transition focus:border-brand-red focus:ring-2 focus:ring-brand-red/10",
        props.className,
      )}
    />
  );
}

export function Field({
  label,
  children,
  error,
}: {
  label: string;
  children: ReactNode;
  error?: string;
}) {
  return (
    <label className="space-y-1.5 text-sm font-bold text-slate-700">
      <span>{label}</span>
      {children}
      {error ? <span className="block text-xs font-semibold text-red-600">{error}</span> : null}
    </label>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("rounded-xl border border-slate-200 bg-white shadow-[0_4px_20px_rgba(0,0,0,0.02)]", className)}>{children}</section>;
}

export function StateBox({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-32 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm font-medium text-slate-500 shadow-[0_4px_20px_rgba(0,0,0,0.01)]">
      {children}
    </div>
  );
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "green" | "amber" | "red" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700 border border-slate-200",
    green: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    amber: "bg-amber-50 text-amber-800 border border-amber-200",
    red: "bg-rose-50 text-rose-700 border border-rose-200",
  };
  return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider", tones[tone])}>{children}</span>;
}

export type ToastType = "success" | "error";
export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ConfirmOptions {
  title?: string;
  message: string;
  onConfirm: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
}

interface FeedbackContextType {
  showToast: (message: string, type?: ToastType) => void;
  confirm: (options: ConfirmOptions) => void;
}

const FeedbackContext = createContext<FeedbackContextType | null>(null);

export function useFeedback() {
  const context = useContext(FeedbackContext);
  if (!context) {
    throw new Error("useFeedback must be used within a FeedbackProvider");
  }
  return context;
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmOptions, setConfirmOptions] = useState<ConfirmOptions | null>(null);

  const showToast = useCallback((message: string, type: ToastType = "success") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    setConfirmOptions(options);
  }, []);

  const handleConfirmClose = useCallback(() => {
    setConfirmOptions(null);
  }, []);

  return (
    <FeedbackContext.Provider value={{ showToast, confirm }}>
      {children}
      
      {/* Toast Container */}
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-3 pointer-events-none max-w-sm w-full px-4 sm:px-0">
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto w-full">
            <ToastItem toast={toast} onClose={() => removeToast(toast.id)} />
          </div>
        ))}
      </div>

      {/* Confirm Dialog */}
      {confirmOptions && (
        <ConfirmDialog
          options={confirmOptions}
          onClose={handleConfirmClose}
        />
      )}
    </FeedbackContext.Provider>
  );
}

function ToastItem({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      className={cn(
        "flex w-full items-start gap-3 rounded-xl border p-4 shadow-xl transition-all duration-300 animate-slide-in",
        toast.type === "success"
          ? "border-emerald-200 bg-emerald-50/95 text-emerald-800 backdrop-blur-sm"
          : "border-rose-200 bg-rose-50/95 text-rose-800 backdrop-blur-sm"
      )}
    >
      {toast.type === "success" ? (
        <CheckCircle className="mt-0.5 h-5 w-5 text-emerald-600 shrink-0" />
      ) : (
        <AlertCircle className="mt-0.5 h-5 w-5 text-rose-600 shrink-0" />
      )}
      <div className="flex-1 text-sm font-semibold leading-tight">{toast.message}</div>
      <button onClick={onClose} className="rounded-md p-0.5 hover:bg-slate-200/50">
        <X className="h-4 w-4 text-slate-500 hover:text-slate-800" />
      </button>
    </div>
  );
}

function ConfirmDialog({
  options,
  onClose,
}: {
  options: ConfirmOptions;
  onClose: () => void;
}) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm animate-fade-in">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-scale-up z-10">
        <div className="flex items-start gap-3 mb-4">
          <div className="rounded-full bg-rose-50 p-2 text-rose-600">
            <AlertCircle className="h-6 w-6 shrink-0" />
          </div>
          <div>
            <h3 className="text-base font-black uppercase tracking-wider text-slate-800">
              {options.title || "Xác nhận hành động"}
            </h3>
            <p className="mt-2 text-sm font-semibold text-slate-500 leading-relaxed font-sans">
              {options.message}
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <GhostButton onClick={onClose}>
            {options.cancelLabel || "Hủy"}
          </GhostButton>
          <button
            onClick={() => {
              options.onConfirm();
              onClose();
            }}
            className="inline-flex h-9 items-center justify-center rounded-full bg-gradient-to-r from-rose-600 to-brand-red px-5 text-sm font-bold text-white shadow-md transition-all duration-300 hover:bg-rose-700 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
          >
            {options.confirmLabel || "Xác nhận"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function FullScreenLoading({ show }: { show: boolean }) {
  useEffect(() => {
    if (!show) return;
    const blockKeys = (e: KeyboardEvent) => e.preventDefault();
    window.addEventListener("keydown", blockKeys, true);
    return () => window.removeEventListener("keydown", blockKeys, true);
  }, [show]);

  if (!show) return null;
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-busy="true"
      aria-label="Đang tải dữ liệu"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-950/60 backdrop-blur-md transition-all duration-300 animate-fade-in"
    >
      <div className="flex flex-col items-center p-8 text-center">
        <div className="relative flex h-24 w-24 items-center justify-center">
          <div className="absolute inset-0 rounded-full border-4 border-slate-700/30 border-t-brand-red animate-spin shadow-lg" />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white p-2 shadow-xl animate-pulse">
            <img src={brandLogo} alt="Saigon Connection Lấp Vò" className="h-10 w-auto object-contain" />
          </div>
        </div>
        <span className="mt-6 text-sm font-black uppercase tracking-widest text-white drop-shadow-md">
          Đang tải dữ liệu...
        </span>
        <span className="mt-1 text-[10px] font-bold text-slate-300 uppercase tracking-widest">
          Vui lòng không thao tác
        </span>
      </div>
    </div>
  );
}
