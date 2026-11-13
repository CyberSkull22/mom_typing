import type { KeyStat, Level } from './types';
import { STAGES } from './curriculum';
import { statIds } from './layout';

/**
 * Seuils de maîtrise. Ce sont des choix de conception, PAS des normes cliniques :
 * il n'existe pas, à notre connaissance, de norme publiée et libre d'accès sur la vitesse
 * de frappe des enfants francophones. Ils sont regroupés ici pour être discutés et ajustés.
 */
export const RECENT = 20;
/** Niveau 2 (« brillante ») : la touche est trouvée du premier coup la plupart du temps. */
export const L2_MIN = 10;
export const L2_ACC = 0.8;
/** Niveau 3 (« rayonnante ») : trouvée sans hésiter — c'est le début de l'automatisation. */
export const L3_MIN = 20;
export const L3_ACC = 0.9;
export const L3_LATENCY_MS = 1100;
/** Au-delà, on considère que l'enfant a fait une pause : le délai n'est pas compté. */
export const PAUSE_MS = 5000;

export const emptyStat = (): KeyStat => ({ seen: false, recent: [], lat: [], hits: 0, misses: 0 });

export function accuracy(s: KeyStat | undefined): number | null {
  if (!s || s.recent.length === 0) return null;
  return s.recent.reduce((a, b) => a + b, 0) / s.recent.length;
}

export function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const a = [...xs].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

export function levelOf(s: KeyStat | undefined): Level {
  if (!s || !s.seen) return 0;
  const acc = accuracy(s) ?? 0;
  const lat = median(s.lat);
  if (s.recent.length >= L3_MIN && acc >= L3_ACC && lat !== null && lat <= L3_LATENCY_MS) return 3;
  if (s.recent.length >= L2_MIN && acc >= L2_ACC) return 2;
  return 1;
}

/** Niveau d'un caractère = niveau le plus faible des touches qu'il mobilise (« P » : p et ⇧). */
export function charLevel(keys: Record<string, KeyStat>, ch: string): Level {
  const ids = statIds(ch);
  if (ids.length === 0) return 0;
  return Math.min(...ids.map((id) => levelOf(keys[id]))) as Level;
}

/** Enregistre le résultat d'une cible. Ne modifie pas l'objet reçu. */
export function record(
  keys: Record<string, KeyStat>,
  ch: string,
  firstTry: boolean,
  latencyMs: number | null,
): Record<string, KeyStat> {
  const next = { ...keys };
  for (const id of statIds(ch)) {
    const s = next[id] ? { ...next[id] } : emptyStat();
    s.seen = true;
    s.recent = [...s.recent, firstTry ? 1 : 0].slice(-RECENT);
    if (firstTry) s.hits++;
    else s.misses++;
    if (firstTry && latencyMs !== null && latencyMs > 0 && latencyMs <= PAUSE_MS) {
      s.lat = [...s.lat, Math.round(latencyMs)].slice(-RECENT);
    }
    next[id] = s;
  }
  return next;
}

export function stageDone(keys: Record<string, KeyStat>, stage: number): boolean {
  return STAGES[stage].keys.every((k) => levelOf(keys[k]) >= 2);
}

/** Avance l'étape tant que l'étape courante est acquise. */
export function advance(keys: Record<string, KeyStat>, stage: number): number {
  let s = stage;
  while (s < STAGES.length - 1 && stageDone(keys, s)) s++;
  return s;
}

/** Caractères par minute à partir des délais entre frappes (pauses exclues). */
export function cpmFrom(latencies: number[]): number {
  const ok = latencies.filter((l) => l > 0 && l <= PAUSE_MS);
  if (ok.length < 5) return 0;
  const total = ok.reduce((a, b) => a + b, 0);
  return Math.round((ok.length / total) * 60000);
}

/** Régularité du rythme : 100 = parfaitement régulier. Basée sur le coefficient de variation. */
export function regularityFrom(latencies: number[]): number | null {
  const ok = latencies.filter((l) => l > 0 && l <= PAUSE_MS);
  if (ok.length < 10) return null;
  const mean = ok.reduce((a, b) => a + b, 0) / ok.length;
  const sd = Math.sqrt(ok.reduce((a, b) => a + (b - mean) ** 2, 0) / ok.length);
  return Math.round(Math.max(0, 1 - sd / mean) * 100);
}
