import type { KeystrokeData } from '../types';

/** Nombre de frappes correctes consécutives en fin de séquence (retombe à 0 à la première erreur). */
export function computeCombo(keystrokes: KeystrokeData[]): number {
  let combo = 0;
  for (let i = keystrokes.length - 1; i >= 0; i--) {
    if (!keystrokes[i].correct) break;
    combo++;
  }
  return combo;
}

/** Précision (0-100) sur les `windowSize` dernières frappes ; 100 s'il n'y en a pas encore. */
export function computeRecentAccuracy(keystrokes: KeystrokeData[], windowSize = 10): number {
  const recent = keystrokes.slice(-windowSize);
  if (recent.length === 0) return 100;
  return (recent.filter((k) => k.correct).length / recent.length) * 100;
}

export function lastKeystrokeWasError(keystrokes: KeystrokeData[]): boolean {
  return keystrokes.length > 0 && !keystrokes[keystrokes.length - 1].correct;
}
