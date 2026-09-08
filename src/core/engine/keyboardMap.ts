import type { Finger, KeyConfig } from '../types';

/**
 * Mapping AZERTY français : chaque touche associée au doigt correct.
 * Utilisé pour le clavier visuel (couleurs) et la détection du doigt.
 */

const FINGER_COLORS: Record<Finger, string> = {
  'left-pinky': '#e94560',
  'left-ring': '#f5a623',
  'left-middle': '#16c79a',
  'left-index': '#53a8ff',
  'right-index': '#53a8ff',
  'right-middle': '#16c79a',
  'right-ring': '#f5a623',
  'right-pinky': '#b388ff',
  thumb: '#888888',
};

// Row 0 = number row, Row 1 = AZERTY row, Row 2 = QSDF row, Row 3 = WXCV row
const AZERTY_LAYOUT: KeyConfig[] = [
  // Row 1 — AZERTYUIOP
  { key: 'a', finger: 'left-pinky', row: 1, col: 0 },
  { key: 'z', finger: 'left-ring', row: 1, col: 1 },
  { key: 'e', finger: 'left-middle', row: 1, col: 2 },
  { key: 'r', finger: 'left-index', row: 1, col: 3 },
  { key: 't', finger: 'left-index', row: 1, col: 4 },
  { key: 'y', finger: 'right-index', row: 1, col: 5 },
  { key: 'u', finger: 'right-index', row: 1, col: 6 },
  { key: 'i', finger: 'right-middle', row: 1, col: 7 },
  { key: 'o', finger: 'right-ring', row: 1, col: 8 },
  { key: 'p', finger: 'right-pinky', row: 1, col: 9 },

  // Row 2 — QSDFGHJKLM (home row)
  { key: 'q', finger: 'left-pinky', row: 2, col: 0 },
  { key: 's', finger: 'left-ring', row: 2, col: 1 },
  { key: 'd', finger: 'left-middle', row: 2, col: 2 },
  { key: 'f', finger: 'left-index', row: 2, col: 3 },
  { key: 'g', finger: 'left-index', row: 2, col: 4 },
  { key: 'h', finger: 'right-index', row: 2, col: 5 },
  { key: 'j', finger: 'right-index', row: 2, col: 6 },
  { key: 'k', finger: 'right-middle', row: 2, col: 7 },
  { key: 'l', finger: 'right-ring', row: 2, col: 8 },
  { key: 'm', finger: 'right-pinky', row: 2, col: 9 },

  // Row 3 — WXCVBN
  { key: 'w', finger: 'left-pinky', row: 3, col: 0 },
  { key: 'x', finger: 'left-ring', row: 3, col: 1 },
  { key: 'c', finger: 'left-middle', row: 3, col: 2 },
  { key: 'v', finger: 'left-index', row: 3, col: 3 },
  { key: 'b', finger: 'left-index', row: 3, col: 4 },
  { key: 'n', finger: 'right-index', row: 3, col: 5 },

  // Space
  { key: ' ', finger: 'thumb', row: 4, col: 0 },
];

const keyMap = new Map<string, KeyConfig>();
for (const kc of AZERTY_LAYOUT) {
  keyMap.set(kc.key, kc);
}

export function getKeyConfig(key: string): KeyConfig | undefined {
  return keyMap.get(key.toLowerCase());
}

export function getFingerForKey(key: string): Finger {
  return keyMap.get(key.toLowerCase())?.finger ?? 'right-index';
}

export function getFingerColor(finger: Finger): string {
  return FINGER_COLORS[finger];
}

export function getKeyColor(key: string): string {
  const config = keyMap.get(key.toLowerCase());
  if (!config) return '#888888';
  return FINGER_COLORS[config.finger];
}

export { AZERTY_LAYOUT, FINGER_COLORS };
