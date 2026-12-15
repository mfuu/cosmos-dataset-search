import * as React from 'react';
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from '@/components/ui/Toast';
import { ToastContext, type ToastItem, type ToastOptions } from '@/context/toast';
import { cn } from '@/utils/cn';

let nextToastId = 0;

export function AppToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const dismiss = React.useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = React.useCallback((options: ToastOptions) => {
    const id = ++nextToastId;
    setToasts((current) => [
      ...current.slice(-2),
      {
        id,
        title: options.title,
        description: options.description,
        variant: options.variant ?? 'info',
        duration: options.duration ?? 3500,
      },
    ]);
  }, []);

  const contextValue = React.useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <ToastProvider swipeDirection="right">
        <ToastViewport className="fixed bottom-5 right-5 z-[999] flex w-80 flex-col gap-3 outline-none" />
        {toasts.map((item) => (
          <Toast
            key={item.id}
            duration={item.duration}
            onOpenChange={(open) => !open && dismiss(item.id)}
            className={cn(
              'grid gap-1 rounded-lg border border-line bg-panel p-4 text-sm shadow-xl transition-all',
              'data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)]',
              'data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)] data-[swipe=end]:opacity-0',
              item.variant === 'success' && 'border-l-4 border-l-positive',
              item.variant === 'error' && 'border-l-4 border-l-danger-accent',
            )}
          >
            {item.title && <ToastTitle className="font-semibold text-ink">{item.title}</ToastTitle>}
            {item.description && (
              <ToastDescription className="text-ink-dim">{item.description}</ToastDescription>
            )}
            <ToastClose />
          </Toast>
        ))}
      </ToastProvider>
    </ToastContext.Provider>
  );
}
