import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastNotification } from '../types/image';

interface NotificationStackProps {
  notifications: ToastNotification[];
  onDismiss: (id: string) => void;
}

export function NotificationStack({ notifications, onDismiss }: NotificationStackProps) {
  if (notifications.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {notifications.map((item) => {
        const isSuccess = item.type === 'success';
        const isError = item.type === 'error';

        const containerStyle = isSuccess
          ? 'border-emerald-200 bg-white text-slate-900'
          : isError
            ? 'border-rose-200 bg-white text-slate-900'
            : 'border-slate-200 bg-white text-slate-900';

        return (
          <div
            key={item.id}
            role="status"
            className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all ${containerStyle}`}
          >
            <div className="mt-0.5 shrink-0">
              {isSuccess && <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />}
              {isError && <AlertCircle className="h-5 w-5 text-rose-600" aria-hidden="true" />}
              {!isSuccess && !isError && (
                <Info className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{item.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{item.message}</p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
