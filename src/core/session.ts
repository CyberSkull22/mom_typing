import type { KeyStat, RoundKind, RoundSpec } from './types';
import { STAGES } from './curriculum';
import { pickSentences, pickWords, sentencePool, wakeSequence, wordPool, type Rng } from './content';

/**
 * Compose la manche suivante d'une séance.
 *
 * - Éveil    : découverte guidée des nouvelles touches (emplacement, sans pression).
 * - Envol    : mots et chants, à son rythme ; chaque frappe juste joue une note.
 * - Écho     : le mot est montré (et dit), puis caché — on tape en gardant les yeux sur l'écran.
 * - Histoire : de vraies phrases, comme en classe.
 */
export function nextRound(stage: number, keys: Record<string, KeyStat>, history: RoundKind[], rng: Rng): RoundSpec {
  const unseen = STAGES[stage].keys.filter((k) => !keys[k]?.seen);
  if (unseen.length) {
    return { kind: 'eveil', newKeys: unseen, items: wakeSequence(unseen, keys, stage, rng) };
  }
  const last = history[history.length - 1];
  const canEcho = wordPool(stage).length >= 6;
  const canStory = sentencePool(stage).length >= 3;

  let kind: RoundKind = 'envol';
  if (last === 'envol' && canEcho) kind = 'echo';
  else if ((last === 'echo' || (last === 'envol' && !canEcho)) && canStory) kind = 'histoire';

  if (kind === 'histoire') return { kind, items: pickSentences(stage, keys, 3, rng) };
  if (kind === 'echo') {
    // En écho on ne garde que de vrais mots : retenir une suite sans sens n'apprend rien d'utile.
    const pool = new Set(wordPool(stage));
    const items = pickWords(stage, keys, 10, rng).filter((w) => pool.has(w)).slice(0, 6);
    if (items.length >= 4) return { kind, items };
    kind = 'envol';
  }
  return { kind: 'envol', items: pickWords(stage, keys, 8, rng) };
}

export const ROUND_INFO: Record<RoundKind, { title: string; hint: string }> = {
  eveil: { title: 'Éveil', hint: 'Appuie sur la touche pour réveiller la luciole. Prends ton temps.' },
  envol: { title: 'Envol', hint: 'Tape ce que tu vois. Chaque touche juste joue une note.' },
  echo: { title: 'Écho', hint: 'Regarde le mot, il va se cacher. Tape-le de mémoire. Entrée pour le revoir.' },
  histoire: { title: 'Histoire', hint: 'Une phrase entière, à ton rythme, les yeux sur l’écran.' },
};
