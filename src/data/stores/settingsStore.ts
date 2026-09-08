import { create } from 'zustand';
import type { AppSettings } from '../../core/types';
import { DEFAULT_APP_SETTINGS } from '../../core/types';

const STORAGE_KEY = 'momtyping:appSettings';

function loadFromStorage(): AppSettings {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_APP_SETTINGS };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APP_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return { ...DEFAULT_APP_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

function persist(settings: AppSettings): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // storage quota exceeded — silent
  }
}

interface AppSettingsStore {
  settings: AppSettings;
  update: (patch: Partial<AppSettings>) => void;
  reset: () => void;
}

export const useAppSettingsStore = create<AppSettingsStore>((set) => ({
  settings: loadFromStorage(),

  update: (patch) =>
    set((state) => {
      const next = { ...state.settings, ...patch };
      persist(next);
      applyTheme(next.theme);
      return { settings: next };
    }),

  reset: () => {
    persist(DEFAULT_APP_SETTINGS);
    applyTheme(DEFAULT_APP_SETTINGS.theme);
    set({ settings: { ...DEFAULT_APP_SETTINGS } });
  },
}));

// ─── Theme helpers ────────────────────────────────────────

export function applyTheme(theme: AppSettings['theme']): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const resolved =
    theme === 'auto'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme;
  root.dataset.theme = resolved;
  root.classList.toggle('theme-dark', resolved === 'dark');
  root.classList.toggle('theme-light', resolved === 'light');
}

// Apply theme at module load (before React mounts)
if (typeof window !== 'undefined') {
  applyTheme(loadFromStorage().theme);
}
