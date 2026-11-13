/**
 * Clavier AZERTY français (disposition PC ISO).
 * Sert au clavier affiché à l'écran et à savoir quelle touche produit quel caractère.
 */

export type Finger = 'lp' | 'lr' | 'lm' | 'li' | 'ri' | 'rm' | 'rr' | 'rp' | 'th';

export interface KeyDef {
  /** Identifiant = caractère produit sans majuscule, ou nom symbolique (ShiftL, _tab…). */
  id: string;
  label: string;
  /** Légende secondaire (caractère obtenu avec Maj). */
  sub?: string;
  row: number;
  x: number;
  w: number;
  finger?: Finger;
}

export const KB_WIDTH = 15;
export const KB_ROWS = 5;
export const SHIFT = '⇧';

const F12: Finger[] = ['lp', 'lr', 'lm', 'li', 'li', 'ri', 'ri', 'rm', 'rr', 'rp', 'rp', 'rp'];

function row(r: number, x0: number, chars: string[], fingers: Finger[], subs: string[] = []): KeyDef[] {
  return chars.map((c, i) => ({
    id: c,
    label: c.toUpperCase(),
    sub: subs[i] || undefined,
    row: r,
    x: x0 + i,
    w: 1,
    finger: fingers[i],
  }));
}

const deco = (id: string, label: string, r: number, x: number, w: number): KeyDef => ({ id, label, row: r, x, w });

export const KEYS: KeyDef[] = [
  ...row(
    0,
    0,
    ['²', '&', 'é', '"', "'", '(', '-', 'è', '_', 'ç', 'à', ')', '='],
    ['lp', 'lp', 'lr', 'lm', 'li', 'li', 'ri', 'ri', 'rm', 'rr', 'rp', 'rp', 'rp'],
    ['', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '°', '+'],
  ),
  deco('_back', '⌫', 0, 13, 2),
  deco('_tab', '⇥', 1, 0, 1.5),
  ...row(1, 1.5, ['a', 'z', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '^', '$'], F12),
  deco('_enter', '⏎', 1, 13.5, 1.5),
  deco('_caps', '⇪', 2, 0, 1.75),
  ...row(2, 1.75, ['q', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm', 'ù', '*'], F12),
  deco('_enter2', '', 2, 13.75, 1.25),
  { id: 'ShiftL', label: '⇧', row: 3, x: 0, w: 1.25, finger: 'lp' },
  ...row(
    3,
    1.25,
    ['<', 'w', 'x', 'c', 'v', 'b', 'n', ',', ';', ':', '!'],
    ['lp', 'lp', 'lr', 'lm', 'li', 'li', 'ri', 'ri', 'rm', 'rr', 'rp'],
    ['>', '', '', '', '', '', '', '?', '.', '/', '§'],
  ),
  { id: 'ShiftR', label: '⇧', row: 3, x: 12.25, w: 2.75, finger: 'rp' },
  { id: ' ', label: '', row: 4, x: 3.75, w: 6, finger: 'th' },
];

const KEY_BY_ID = new Map(KEYS.map((k) => [k.id, k]));
export const keyDef = (id: string): KeyDef | undefined => KEY_BY_ID.get(id);

export const FINGER_NAMES: Record<Finger, string> = {
  lp: 'petit doigt gauche',
  lr: 'annulaire gauche',
  lm: 'majeur gauche',
  li: 'index gauche',
  ri: 'index droit',
  rm: 'majeur droit',
  rr: 'annulaire droit',
  rp: 'petit doigt droit',
  th: 'pouce',
};

/** Caractères obtenus avec Maj (hors lettres majuscules). */
const SHIFTED: Record<string, string> = { '.': ';', '?': ',' };
/** Caractères obtenus avec la touche morte ^ puis une voyelle. */
const CIRC: Record<string, string> = { ê: 'e', â: 'a', î: 'i', ô: 'o', û: 'u' };
const TREMA: Record<string, string> = { ë: 'e', ï: 'i', ü: 'u' };

export interface CharInfo {
  /** Touches à enfoncer, dans l'ordre (2 éléments pour une touche morte). */
  keys: string[];
  shift: boolean;
}

/** Comment produire un caractère sur le clavier. null si le jeu ne sait pas l'enseigner. */
export function charInfo(ch: string): CharInfo | null {
  if (KEY_BY_ID.has(ch) && !ch.startsWith('_') && ch.length === 1) return { keys: [ch], shift: false };
  if (SHIFTED[ch]) return { keys: [SHIFTED[ch]], shift: true };
  if (CIRC[ch]) return { keys: ['^', CIRC[ch]], shift: false };
  const lower = ch.toLowerCase();
  if (lower !== ch && ch.length === 1 && KEY_BY_ID.has(lower)) return { keys: [lower], shift: true };
  return null;
}

/** Touche Maj à utiliser : celle de la main opposée à la touche visée. */
export function shiftKeyFor(keyId: string): 'ShiftL' | 'ShiftR' {
  const f = keyDef(keyId)?.finger ?? 'ri';
  return f.startsWith('l') ? 'ShiftR' : 'ShiftL';
}

/** Identifiants de statistiques concernés par un caractère : « P » → p et ⇧. */
export function statIds(ch: string): string[] {
  const info = charInfo(ch);
  if (!info) return [];
  if (CIRC[ch]) return [ch];
  if (SHIFTED[ch]) return [ch, SHIFT];
  return info.shift ? [info.keys[0], SHIFT] : [ch];
}

/** Caractère « enseigné » représenté par une touche du clavier affiché (pour la carte des lucioles). */
export function teachChar(keyId: string): string {
  if (keyId === ';') return '.';
  if (keyId === '^') return 'ê';
  if (keyId === 'ShiftL' || keyId === 'ShiftR') return SHIFT;
  return keyId;
}

/**
 * Lecture d'une frappe physique. Renvoie le caractère tapé, 'Enter', ou null si la
 * frappe doit être ignorée. Gère la touche morte ^ / ¨ nous-mêmes car les navigateurs
 * ne sont pas d'accord entre eux.
 */
export interface DeadState {
  pending: 'circ' | 'trema' | null;
}

export function readKey(
  e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; repeat: boolean; shiftKey: boolean },
  dead: DeadState,
): string | null {
  if (e.ctrlKey || e.metaKey || e.repeat) return null;
  if (e.key === 'Enter') return 'Enter';
  if (e.key === 'Dead') {
    dead.pending = e.shiftKey ? 'trema' : 'circ';
    return null;
  }
  if (e.key.length !== 1) return null;
  if (e.altKey && !/[^\w\s]/.test(e.key)) return null;
  let ch = e.key;
  if (dead.pending) {
    const table = dead.pending === 'circ' ? CIRC : TREMA;
    const composed = Object.keys(table).find((k) => table[k] === ch.toLowerCase());
    if (composed) ch = composed;
    dead.pending = null;
  }
  return ch;
}

/** La frappe correspond-elle à la cible ? Avant l'étape des majuscules, la casse est ignorée. */
export function matches(typed: string, target: string, strictCase: boolean): boolean {
  if (typed === target) return true;
  if (!strictCase) return typed.toLowerCase() === target.toLowerCase();
  return false;
}
