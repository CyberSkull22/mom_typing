import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToastStore, type ToastKind } from './toastStore';

const KIND_STYLES: Record<ToastKind, string> = {
  success: 'bg-emerald-600 text-white',
  error: 'bg-red-600 text-white',
  info: 'bg-indigo-600 text-white',
};

const KIND_ICONS: Record<ToastKind, string> = {
  success: '✓',
  error: '✕',
  info: 'ℹ',
};

export function ToastViewport() {
  const { toasts, dismiss } = useToastStore();

  // Escape key dismisses the topmost toast
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && toasts.length > 0) {
        dismiss(toasts[toasts.length - 1].id);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [toasts, dismiss]);

  return (
    <div
      className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 items-end pointer-events-none"
      aria-live="polite"
      role="status"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 50 }}
            className={`pointer-events-auto flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl ${KIND_STYLES[t.kind]} max-w-sm`}
          >
            <span className="text-lg font-bold">{KIND_ICONS[t.kind]}</span>
            <span className="text-sm">{t.message}</span>
            <button
              onClick={() => dismiss(t.id)}
              className="ml-2 text-white/70 hover:text-white transition"
              aria-label="Fermer la notification"
            >
              ✕
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// Shim de compatibilité : `useToast` / `useToastStore` vivent désormais dans `toastStore.ts`,
// mais des fichiers actuellement illisibles (cf. rapport d'audit) les importent encore d'ici.
// À supprimer quand ces fichiers auront été restaurés et leurs imports migrés.
// eslint-disable-next-line react-refresh/only-export-components
export { useToast, useToastStore } from './toastStore';
