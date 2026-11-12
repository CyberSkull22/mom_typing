import type { MascotMood } from '../../core/types';

// ─── Choix de l'humeur ───────────────────────────────────
// Étant donné l'état du jeu, quelle humeur la mascotte affiche-t-elle ?
// L'ordre des tests EST la règle de priorité :
//   1. fin d'exercice → fête (le grand moment gagne toujours)
//   2. fatigue élevée → endormie (le repos passe avant le jeu : signal médical)
//   3. gros combo → enthousiaste
//   4. erreur récente → encourageante (jamais « triste » : on ne fait pas honte à l'enfant)
//   5. bonne précision récente → contente
//   6. sinon → neutre

export interface MascotContext {
  fatigueScore: number; // 0-100, from metrics
  recentAccuracy: number; // 0-100, accuracy over last ~10 keystrokes
  combo: number; // consecutive correct keystrokes
  isComplete: boolean; // exercise just finished
  justErrored: boolean; // last keystroke was wrong
}

export function selectMascotMood(ctx: MascotContext): MascotMood {
  if (ctx.isComplete) return 'celebrate';
  if (ctx.fatigueScore >= 70) return 'sleepy';
  if (ctx.combo >= 10) return 'cheer';
  if (ctx.justErrored) return 'encourage';
  if (ctx.recentAccuracy >= 90) return 'happy';
  return 'idle';
}

// ─── Messages (réserve d'encouragements aléatoires) ──────

export const MASCOT_MESSAGES: Record<MascotMood, string[]> = {
  idle: [],
  happy: ['Super !', 'Continue !', 'Trop bien !', 'Bravo !'],
  cheer: ['Incroyable !', 'Tu déchires !', 'Combo !', 'Wow !'],
  encourage: ['Pas grave !', 'Tu peux le faire !', 'Essaie encore !', 'Courage !'],
  sleepy: ['On fait une pause ?', 'Tes doigts sont fatigués...', 'Détends-toi 💜'],
  celebrate: ['BRAVO !', 'Tu es génial !', 'Exercice terminé !', 'Champion !'],
};

export function pickMessage(mood: MascotMood): string | undefined {
  const pool = MASCOT_MESSAGES[mood];
  if (pool.length === 0) return undefined;
  return pool[Math.floor(Math.random() * pool.length)];
}
