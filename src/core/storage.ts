import type { Profile, Save, Settings } from './types';

const KEY = 'lucioles.save.v1';

export const defaultSettings = (): Settings => ({
  minutes: 10,
  sound: true,
  voice: true,
  fingers: 'guide',
  kb: 'full',
  bigText: false,
  spacing: true,
  upper: false,
  showSpeed: false,
  reduceMotion: false,
});

export function newProfile(name: string): Profile {
  return {
    id: `p${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
    name: name.trim().slice(0, 24) || 'Moi',
    stage: 0,
    keys: {},
    sessions: [],
    stars: 0,
    handCpm: null,
    settings: defaultSettings(),
    createdAt: new Date().toISOString(),
  };
}

const empty = (): Save => ({ version: 1, profiles: [], current: null });

/** Valide et normalise une sauvegarde (chargée du stockage local ou importée d'un fichier). */
export function parseSave(raw: unknown): Save {
  if (!raw || typeof raw !== 'object') return empty();
  const r = raw as Partial<Save>;
  if (r.version !== 1 || !Array.isArray(r.profiles)) return empty();
  const profiles = r.profiles
    .filter((p): p is Profile => !!p && typeof p.id === 'string' && typeof p.name === 'string')
    .map((p) => ({
      ...newProfile(p.name),
      ...p,
      keys: p.keys && typeof p.keys === 'object' ? p.keys : {},
      sessions: Array.isArray(p.sessions) ? p.sessions : [],
      settings: { ...defaultSettings(), ...(p.settings ?? {}) },
    }));
  const current = profiles.some((p) => p.id === r.current) ? (r.current ?? null) : null;
  return { version: 1, profiles, current };
}

export function loadSave(): Save {
  try {
    const txt = localStorage.getItem(KEY);
    return txt ? parseSave(JSON.parse(txt)) : empty();
  } catch {
    return empty();
  }
}

export function writeSave(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Stockage indisponible (navigation privée…) : le jeu reste jouable, sans sauvegarde.
  }
}
