import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../types/contract';

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)]"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';
        const isWarning = toast.type === 'warning';

        const Icon = isSuccess
          ? CheckCircle2
          : isError || isWarning
            ? AlertCircle
            : Info;

        const containerStyle = isSuccess
          ? 'bg-gray-900 text-white border-gray-800'
          : isError
            ? 'bg-red-700 text-white border-red-800'
            : isWarning
              ? 'bg-amber-50 text-amber-900 border-amber-300'
              : 'bg-white text-gray-900 border-gray-200';

        const iconColor = isSuccess
          ? 'text-[#FFD100]'
          : isError
            ? 'text-red-200'
            : isWarning
              ? 'text-amber-600'
              : 'text-gray-600';

        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${containerStyle}`}
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} aria-hidden="true" />
            <p className="flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="opacity-70 hover:opacity-100 transition-opacity cursor-pointer shrink-0 p-0.5"
              aria-label="ปิดการแจ้งเตือน"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
