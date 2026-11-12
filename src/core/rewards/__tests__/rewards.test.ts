import { describe, it, expect } from 'vitest';
import {
  calculateStars,
  computeExerciseReward,
  applyXp,
  getStreakMultiplier,
  claimDailyReward,
  getLocalDateString,
  createDefaultProgress,
  DAILY_REWARD_COINS,
} from '../index';

describe('calculateStars', () => {
  it('attribue 3 étoiles à ≥95% de précision et ≥20 WPM', () => {
    expect(calculateStars(95, 20)).toBe(3);
  });
  it('attribue 2 étoiles à ≥80% et ≥10 WPM', () => {
    expect(calculateStars(80, 10)).toBe(2);
    expect(calculateStars(99, 15)).toBe(2);
  });
  it('attribue 1 étoile à ≥60% quel que soit le débit', () => {
    expect(calculateStars(60, 0)).toBe(1);
  });
  it('attribue 0 étoile sous 60%', () => {
    expect(calculateStars(59, 50)).toBe(0);
  });
});

describe('computeExerciseReward', () => {
  it('calcule XP et pièces selon les étoiles', () => {
    expect(computeExerciseReward(0, false)).toEqual({ xp: 5, coins: 5 });
    expect(computeExerciseReward(3, false)).toEqual({ xp: 35, coins: 14 });
  });
  it('double l’XP (et seulement l’XP) pour une mission adaptative', () => {
    expect(computeExerciseReward(2, true)).toEqual({ xp: 50, coins: 11 });
  });
});

describe('applyXp', () => {
  it('monte de niveau et conserve le reste', () => {
    expect(applyXp({ xp: 90, level: 1 }, 25)).toEqual({ xp: 15, level: 2 });
  });
  it('gère plusieurs niveaux d’un coup', () => {
    expect(applyXp({ xp: 0, level: 1 }, 250)).toEqual({ xp: 50, level: 3 });
  });
  it('ne change pas de niveau sous le seuil', () => {
    expect(applyXp({ xp: 10, level: 4 }, 20)).toEqual({ xp: 30, level: 4 });
  });
});

describe('getStreakMultiplier', () => {
  it('suit les paliers 3 et 7', () => {
    expect(getStreakMultiplier(0)).toBe(1);
    expect(getStreakMultiplier(2)).toBe(1);
    expect(getStreakMultiplier(3)).toBe(1.5);
    expect(getStreakMultiplier(6)).toBe(1.5);
    expect(getStreakMultiplier(7)).toBe(2);
  });
});

describe('claimDailyReward', () => {
  const fresh = { lastClaimedDate: '', currentDay: 0, claimed: false };

  it('donne la récompense du jour 1 puis avance le cycle', () => {
    const r = claimDailyReward(fresh, '2026-03-01');
    expect(r?.coins).toBe(DAILY_REWARD_COINS[0]);
    expect(r?.next).toEqual({ lastClaimedDate: '2026-03-01', currentDay: 1, claimed: true });
  });
  it('refuse une seconde réclamation le même jour', () => {
    const first = claimDailyReward(fresh, '2026-03-01')!;
    expect(claimDailyReward(first.next, '2026-03-01')).toBeNull();
  });
  it('donne le bonus au jour 7 puis reboucle sur le jour 1', () => {
    const day7 = { lastClaimedDate: '2026-03-06', currentDay: 6, claimed: true };
    const r7 = claimDailyReward(day7, '2026-03-07')!;
    expect(r7.coins).toBe(50);
    expect(r7.next.currentDay).toBe(7);
    const r8 = claimDailyReward(r7.next, '2026-03-08')!;
    expect(r8.coins).toBe(DAILY_REWARD_COINS[0]);
    expect(r8.next.currentDay).toBe(1);
  });
});

describe('getLocalDateString', () => {
  it('utilise la date locale, pas UTC', () => {
    // 00:30 heure locale le 2 mars : en UTC (fuseaux > UTC) ce serait encore le 1er.
    expect(getLocalDateString(new Date(2026, 2, 2, 0, 30))).toBe('2026-03-02');
    expect(getLocalDateString(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
});

describe('createDefaultProgress', () => {
  it('ne partage aucune référence entre deux profils', () => {
    const a = createDefaultProgress('a');
    const b = createDefaultProgress('b');
    expect(a.badges).not.toBe(b.badges);
    expect(a.completedExercises).not.toBe(b.completedExercises);
    expect(a.mascot).not.toBe(b.mascot);
    expect(a.dailyReward).not.toBe(b.dailyReward);
  });
});
