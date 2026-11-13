/** Statistiques d'une touche (ou de la pseudo-touche « ⇧ » pour la majuscule). */
export interface KeyStat {
  /** La touche a déjà été présentée à l'enfant. */
  seen: boolean;
  /** Derniers résultats « du premier coup » (1) ou non (0), du plus ancien au plus récent. */
  recent: number[];
  /** Derniers délais de frappe en ms (frappes réussies du premier coup uniquement). */
  lat: number[];
  hits: number;
  misses: number;
}

export type Level = 0 | 1 | 2 | 3;

export interface SessionLog {
  date: string;
  durationSec: number;
  targets: number;
  firstTry: number;
  /** Caractères par minute, pauses exclues. */
  cpm: number;
  /** Régularité du rythme, 0–100, ou null si trop peu de données. */
  regularity: number | null;
  stage: number;
}

export interface Settings {
  minutes: 5 | 10 | 15;
  sound: boolean;
  voice: boolean;
  /** « guide » : un doigt conseillé par touche. « libre » : seul l'emplacement compte. */
  fingers: 'guide' | 'libre';
  /** Clavier à l'écran avec ou sans lettres. */
  kb: 'full' | 'blank';
  bigText: boolean;
  spacing: boolean;
  upper: boolean;
  showSpeed: boolean;
  reduceMotion: boolean;
}

export interface Profile {
  id: string;
  name: string;
  /** Index de l'étape en cours dans STAGES. */
  stage: number;
  keys: Record<string, KeyStat>;
  sessions: SessionLog[];
  stars: number;
  /** Vitesse d'écriture à la main (caractères/minute), mesurée par l'adulte. */
  handCpm: number | null;
  settings: Settings;
  createdAt: string;
}

export interface Save {
  version: 1;
  profiles: Profile[];
  current: string | null;
}

export type RoundKind = 'eveil' | 'envol' | 'echo' | 'histoire';

export interface RoundSpec {
  kind: RoundKind;
  items: string[];
  /** Touches découvertes pendant cette manche (éveil uniquement). */
  newKeys?: string[];
}
