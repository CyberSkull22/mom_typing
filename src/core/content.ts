import type { KeyStat } from './types';
import { STAGES, charsetFor } from './curriculum';
import { SHIFT, statIds } from './layout';
import { accuracy, charLevel, levelOf } from './mastery';
import { SENTENCES, WORDS } from './words';

export type Rng = () => number;

/** Générateur pseudo-aléatoire déterministe (mulberry32), pour des tests reproductibles. */
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(xs: T[], rng: Rng): T => xs[Math.floor(rng() * xs.length)];

/** Un texte est tapable si chacun de ses caractères ne mobilise que des touches découvertes. */
export function usable(text: string, set: Set<string>): boolean {
  for (const ch of text) {
    const ids = statIds(ch);
    if (ids.length === 0 || !ids.every((id) => set.has(id))) return false;
  }
  return true;
}

/**
 * Adapte une phrase à ce que l'enfant sait taper. Sans la touche Majuscule : minuscules
 * et pas de point final. Renvoie null si la phrase reste hors de portée.
 */
export function prepareSentence(s: string, set: Set<string>): string | null {
  let t = s;
  if (!set.has(SHIFT)) t = t.toLowerCase().replace(/\s*[.?]/g, '').trim();
  return usable(t, set) ? t : null;
}

export function wordPool(stage: number): string[] {
  const set = charsetFor(stage);
  return WORDS.filter((w) => usable(w, set));
}

export function sentencePool(stage: number): string[] {
  const set = charsetFor(stage);
  const out: string[] = [];
  for (const s of SENTENCES) {
    const p = prepareSentence(s, set);
    if (p) out.push(p);
  }
  return out;
}

/**
 * Touches à travailler en priorité : les nouvelles touches de l'étape pas encore « brillantes »,
 * puis les touches déjà découvertes les plus fragiles.
 */
export function focusKeys(stage: number, keys: Record<string, KeyStat>): string[] {
  const fresh = STAGES[stage].keys.filter((k) => levelOf(keys[k]) < 2);
  const older = [...charsetFor(stage)]
    .filter((k) => !fresh.includes(k) && levelOf(keys[k]) >= 1)
    .map((k) => ({ k, acc: accuracy(keys[k]) ?? 1, lvl: levelOf(keys[k]) }))
    .filter((x) => x.lvl < 3)
    .sort((a, b) => a.acc - b.acc)
    .slice(0, 3)
    .map((x) => x.k);
  return [...fresh, ...older];
}

const isLetter = (k: string) => k.length === 1 && k !== ' ' && k.toLowerCase() !== k.toUpperCase();

/**
 * « Chant de luciole » : suite de lettres sans signification, pour les toutes premières
 * étapes (où aucun mot n'existe encore) et pour insister sur une touche rare.
 */
export function chant(focus: string[], known: string[], rng: Rng): string {
  const f = focus.filter(isLetter);
  const k = known.filter(isLetter);
  const src = f.length ? f : k;
  const group = () => {
    const n = 2 + Math.floor(rng() * 2);
    let g = '';
    for (let i = 0; i < n; i++) g += rng() < 0.65 || k.length === 0 ? pick(src, rng) : pick(k, rng);
    return g;
  };
  const groups = known.includes(' ') ? 2 : 1;
  return Array.from({ length: groups }, group).join(' ');
}

function maxLen(stage: number): number {
  if (stage < 5) return 7;
  if (stage < 8) return 9;
  return 14;
}

/** Nombre de touches « focus » mobilisées par un texte. */
function focusScore(text: string, focus: Set<string>): number {
  let n = 0;
  for (const ch of text) if (statIds(ch).some((id) => focus.has(id))) n++;
  return n;
}

/** Tirage pondéré sans remise. */
function weighted<T>(items: T[], weight: (x: T) => number, n: number, rng: Rng): T[] {
  const pool = items.map((x) => ({ x, w: weight(x) }));
  const out: T[] = [];
  while (out.length < n && pool.length) {
    const total = pool.reduce((a, p) => a + p.w, 0);
    let r = rng() * total;
    let i = 0;
    while (i < pool.length - 1 && r > pool[i].w) r -= pool[i++].w;
    out.push(pool[i].x);
    pool.splice(i, 1);
  }
  return out;
}

/** Choisit n éléments (mots, petits groupes, chants) adaptés à l'enfant. */
export function pickWords(stage: number, keys: Record<string, KeyStat>, n: number, rng: Rng): string[] {
  const set = charsetFor(stage);
  const known = [...set];
  const focus = focusKeys(stage, keys);
  const fset = new Set(focus);
  const pool = wordPool(stage).filter((w) => w.length <= maxLen(stage));
  const withFocus = pool.filter((w) => focusScore(w, fset) > 0);

  // Part de chants : totale tant qu'il n'y a pas de mots, forte si peu de mots contiennent les touches visées.
  let chantShare = 0;
  if (pool.length < 6) chantShare = 1;
  else if (focus.length && withFocus.length < 4) chantShare = 0.5;
  else if (focus.some((k) => k === ' ' || isLetter(k)) && stage < 4) chantShare = 0.25;

  const nChants = Math.round(n * chantShare);
  const words = weighted(pool, (w) => 1 + 4 * focusScore(w, fset), n - nChants, rng);
  const chants = Array.from({ length: nChants + (n - nChants - words.length) }, () => chant(focus, known, rng));

  // On commence par les chants (échauffement), puis les mots.
  return [...chants, ...words];
}

export function pickSentences(stage: number, keys: Record<string, KeyStat>, n: number, rng: Rng): string[] {
  const fset = new Set(focusKeys(stage, keys));
  return weighted(sentencePool(stage), (s) => 1 + focusScore(s, fset), n, rng);
}

/**
 * Suite de cibles pour la manche d'éveil : chaque nouvelle touche est présentée seule
 * (4 fois), puis mélangée avec les précédentes et avec les repères F et J.
 */
export function wakeSequence(newKeys: string[], keys: Record<string, KeyStat>, stage: number, rng: Rng): string[] {
  const target = (k: string): string[] => (k === SHIFT ? ['F', 'J', 'D', 'K'] : [k]);
  const seq: string[] = [];
  const done: string[] = [];
  const anchors = [...charsetFor(stage)].filter(
    (k) => !newKeys.includes(k) && k !== SHIFT && charLevel(keys, k) >= 1 && k !== ' ',
  );
  const mixFrom = (pool: string[], n: number) => {
    if (new Set(pool).size < 2) return;
    for (let i = 0; i < n; i++) {
      let c = pick(pool, rng);
      for (let t = 0; t < 4 && c === seq[seq.length - 1]; t++) c = pick(pool, rng);
      seq.push(c);
    }
  };
  for (const k of newKeys) {
    const ts = target(k);
    for (let i = 0; i < 4; i++) seq.push(ts[i % ts.length]);
    done.push(...ts);
    mixFrom([...done, ...anchors.slice(0, 2)], 5);
  }
  mixFrom([...done, ...done, ...anchors], 6);
  return seq;
}
