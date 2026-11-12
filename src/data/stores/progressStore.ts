import { create } from 'zustand';
import type { Progress, MascotConfig } from '../../core/types';
import {
  applyXp,
  claimDailyReward as computeDailyReward,
  createDefaultProgress,
  DEFAULT_MASCOT,
  getLocalDateString,
  getStreakMultiplier,
} from '../../core/rewards';
import { getProgress, upsertProgress } from '../db';

interface ProgressStore {
  progress: Progress | null;
  loading: boolean;

  loadProgress: (profileId: string) => Promise<void>;
  addXP: (amount: number) => Promise<void>;
  addCoins: (amount: number) => Promise<void>;
  spendCoins: (amount: number) => Promise<boolean>;
  addBadge: (badgeId: string) => Promise<void>;
  incrementStreak: () => Promise<void>;
  updateWeakKeys: (keys: string[]) => Promise<void>;
  unlockItem: (itemId: string) => Promise<void>;
  updateMascot: (mascot: Partial<MascotConfig>) => Promise<void>;
  recordExerciseStars: (exerciseId: string, stars: number, zoneId?: string) => Promise<void>;
  claimDailyReward: () => Promise<{ coins: number; bonusItem?: string } | null>;
  getStreakMultiplier: () => number;
}

export const useProgressStore = create<ProgressStore>((set, get) => ({
  progress: null,
  loading: false,

  loadProgress: async (profileId) => {
    set({ loading: true });
    let progress = await getProgress(profileId);
    if (!progress) {
      progress = createDefaultProgress(profileId);
      await upsertProgress(progress);
    }
    // Migrate old progress records missing new fields
    let needsUpdate = false;
    if (progress.coins === undefined) { progress.coins = 0; needsUpdate = true; }
    if (!progress.mascot) { progress.mascot = { ...DEFAULT_MASCOT }; needsUpdate = true; }
    if (!progress.dailyReward) { progress.dailyReward = createDefaultProgress(profileId).dailyReward; needsUpdate = true; }
    if (!progress.completedExercises) { progress.completedExercises = {}; needsUpdate = true; }
    if (!progress.zoneProgress) { progress.zoneProgress = {}; needsUpdate = true; }
    if (needsUpdate) await upsertProgress(progress);
    set({ progress, loading: false });
  },

  addXP: async (amount) => {
    const { progress } = get();
    if (!progress) return;

    const boostedAmount = Math.round(amount * getStreakMultiplier(progress.weeklyStreak));
    const { xp: newXP, level: newLevel } = applyXp(progress, boostedAmount);

    // Mascot levels up with player
    const mascot = { ...progress.mascot, level: newLevel };

    const updated = {
      ...progress,
      xp: newXP,
      level: newLevel,
      mascot,
      lastPlayedAt: new Date(),
    };
    await upsertProgress(updated);
    set({ progress: updated });
  },

  addCoins: async (amount) => {
    const { progress } = get();
    if (!progress) return;

    const updated = { ...progress, coins: progress.coins + amount };
    await upsertProgress(updated);
    set({ progress: updated });
  },

  spendCoins: async (amount) => {
    const { progress } = get();
    if (!progress || progress.coins < amount) return false;

    const updated = { ...progress, coins: progress.coins - amount };
    await upsertProgress(updated);
    set({ progress: updated });
    return true;
  },

  addBadge: async (badgeId) => {
    const { progress } = get();
    if (!progress || progress.badges.includes(badgeId)) return;

    const updated = {
      ...progress,
      badges: [...progress.badges, badgeId],
    };
    await upsertProgress(updated);
    set({ progress: updated });
  },

  incrementStreak: async () => {
    const { progress } = get();
    if (!progress) return;

    const updated = {
      ...progress,
      weeklyStreak: progress.weeklyStreak + 1,
      lastPlayedAt: new Date(),
    };
    await upsertProgress(updated);
    set({ progress: updated });
  },

  updateWeakKeys: async (keys) => {
    const { progress } = get();
    if (!progress) return;

    const updated = { ...progress, weakKeys: keys };
    await upsertProgress(updated);
    set({ progress: updated });
  },

  unlockItem: async (itemId) => {
    const { progress } = get();
    if (!progress || progress.unlockedItems.includes(itemId)) return;

    const updated = {
      ...progress,
      unlockedItems: [...progress.unlockedItems, itemId],
    };
    await upsertProgress(updated);
    set({ progress: updated });
  },

  updateMascot: async (mascotUpdate) => {
    const { progress } = get();
    if (!progress) return;

    const updated = {
      ...progress,
      mascot: { ...progress.mascot, ...mascotUpdate },
    };
    await upsertProgress(updated);
    set({ progress: updated });
  },

  recordExerciseStars: async (exerciseId, stars, zoneId) => {
    const { progress } = get();
    if (!progress) return;

    const prev = progress.completedExercises[exerciseId] ?? 0;
    const completedExercises = {
      ...progress.completedExercises,
      [exerciseId]: Math.max(prev, stars),
    };

    const zoneProgress = { ...progress.zoneProgress };
    if (zoneId) {
      // Recalculate zone total from completedExercises is more accurate,
      // but for simplicity we track incremental star gains
      const starGain = Math.max(0, stars - prev);
      zoneProgress[zoneId] = (zoneProgress[zoneId] ?? 0) + starGain;
    }

    const updated = { ...progress, completedExercises, zoneProgress };
    await upsertProgress(updated);
    set({ progress: updated });
  },

  claimDailyReward: async () => {
    const { progress } = get();
    if (!progress) return null;

    const claim = computeDailyReward(progress.dailyReward, getLocalDateString());
    if (!claim) return null; // already claimed today

    const updated = {
      ...progress,
      coins: progress.coins + claim.coins,
      dailyReward: claim.next,
    };
    await upsertProgress(updated);
    set({ progress: updated });

    return { coins: claim.coins };
  },

  getStreakMultiplier: () => {
    const { progress } = get();
    return progress ? getStreakMultiplier(progress.weeklyStreak) : 1;
  },
}));
