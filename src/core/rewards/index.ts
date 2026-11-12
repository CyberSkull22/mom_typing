import type { DailyRewardState, MascotConfig, Progress } from '../types';

/**
 * Règles de récompense (étoiles, XP, pièces, série, récompense quotidienne).
 * Fonctions pures, sans dépendance à React, Dexie ou zustand : testables seules.
 */

// ─── Étoiles ──────────────────────────────────────────────

export type Stars = 0 | 1 | 2 | 3;

export function calculateStars(accuracy: number, wpm: number): Stars {
  if (accuracy >= 95 && wpm >= 20) return 3;
  if (accuracy >= 80 && wpm >= 10) return 2;
  if (accuracy >= 60) return 1;
  return 0;
}

// ─── XP / pièces d'un exercice ────────────────────────────

export interface ExerciseReward {
  xp: number;
  coins: number;
}

/** XP : étoiles × 10 + 5 (×2 pour les missions adaptatives). Pièces : 5 + étoiles × 3. */
export function computeExerciseReward(stars: Stars, isAdaptive: boolean): ExerciseReward {
  const baseXp = stars * 10 + 5;
  return {
    xp: isAdaptive ? baseXp * 2 : baseXp,
    coins: 5 + stars * 3,
  };
}

// ─── Niveaux ──────────────────────────────────────────────

export const XP_PER_LEVEL = 100;

export function applyXp(
  state: { xp: number; level: number },
  amount: number,
): { xp: number; level: number } {
  let xp = state.xp + amount;
  let level = state.level;
  while (xp >= XP_PER_LEVEL) {
    xp -= XP_PER_LEVEL;
    level++;
  }
  return { xp, level };
}

// ─── Série (streak) ───────────────────────────────────────

export function getStreakMultiplier(streak: number): number {
  if (streak >= 7) return 2;
  if (streak >= 3) return 1.5;
  return 1;
}

// ─── Récompense quotidienne ───────────────────────────────

/** Cycle de 7 jours : pièces par jour, bonus au jour 7. */
export const DAILY_REWARD_COINS: readonly number[] = [10, 10, 15, 15, 20, 20, 50];

/** Date locale au format YYYY-MM-DD (et non UTC : le « jour » de l'enfant est local). */
export function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function canClaimDailyReward(state: DailyRewardState, today: string): boolean {
  return state.lastClaimedDate !== today;
}

/** Calcule le prochain état de récompense quotidienne ; `null` si déjà réclamée aujourd'hui. */
export function claimDailyReward(
  state: DailyRewardState,
  today: string,
): { coins: number; next: DailyRewardState } | null {
  if (!canClaimDailyReward(state, today)) return null;
  const dayIndex = state.currentDay % DAILY_REWARD_COINS.length;
  return {
    coins: DAILY_REWARD_COINS[dayIndex],
    next: { lastClaimedDate: today, currentDay: dayIndex + 1, claimed: true },
  };
}

// ─── Progression par défaut ───────────────────────────────

export const DEFAULT_MASCOT: MascotConfig = { type: 'cat', name: 'Moustache', level: 1 };

/** Nouvelle progression : une instance fraîche à chaque appel (pas de tableaux/objets partagés). */
export function createDefaultProgress(profileId: string, now: Date = new Date()): Progress {
  return {
    profileId,
    level: 1,
    xp: 0,
    coins: 0,
    storyChapter: 1,
    badges: [],
    unlockedItems: [],
    weeklyStreak: 0,
    lastPlayedAt: now,
    weakKeys: [],
    mascot: { ...DEFAULT_MASCOT },
    dailyReward: { lastClaimedDate: '', currentDay: 0, claimed: false },
    completedExercises: {},
    zoneProgress: {},
  };
}
