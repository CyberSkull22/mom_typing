import { create } from 'zustand';
import type { Progress, MascotConfig, DailyRewardState } from '../../core/types';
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

const DEFAULT_MASCOT: MascotConfig = {
  type: 'cat',
  name: 'Moustache',
  level: 1,
};

const DEFAULT_DAILY_REWARD: DailyRewardState = {
  lastClaimedDate: '',
  currentDay: 0,
  claimed: false,
};

const DEFAULT_PROGRESS: Omit<Progress, 'profileId'> = {
  level: 1,
  xp: 0,
  coins: 0,
  storyChapter: 1,
  badges: [],
  unlockedItems: [],
  weeklyStreak: 0,
  lastPlayedAt: new Date(),
  weakKeys: [],
  mascot: { ...DEFAULT_MASCOT },
  dailyReward: { ...DEFAULT_DAILY_REWARD },
  completedExercises: {},
  zoneProgress: {},
};

const XP_PER_LEVEL = 100;

// Daily reward schedule: coins per day in a 7-day cycle, bonus at day 7
const DAILY_REWARD_COINS = [10, 10, 15, 15, 20, 20, 50];

function getTodayString(): string {
  return new Date().toISOString().slice(0, 10);
}

export const useProgressStore = create<ProgressStore>((set, get) => ({
  progress: null,
  loading: false,

  loadProgress: async (profileId) => {
    set({ loading: true });
    let progress = await getProgress(profileId);
    if (!progress) {
      progress = { profileId, ...DEFAULT_PROGRESS };
      await upsertProgress(progress);
    }
    // Migrate old progress records missing new fields
    let needsUpdate = false;
    if (progress.coins === undefined) { progress.coins = 0; needsUpdate = true; }
    if (!progress.mascot) { progress.mascot = { ...DEFAULT_MASCOT }; needsUpdate = true; }
    if (!progress.dailyReward) { progress.dailyReward = { ...DEFAULT_DAILY_REWARD }; needsUpdate = true; }
    if (!progress.completedExercises) { progress.completedExercises = {}; needsUpdate = true; }
    if (!progress.zoneProgress) { progress.zoneProgress = {}; needsUpdate = true; }
    if (needsUpdate) await upsertProgress(progress);
    set({ progress, loading: false });
  },

  addXP: async (amount) => {
    const { progress } = get();
    if (!progress) return;

    // Apply streak multiplier
    const multiplier = get().getStreakMultiplier();
    const boostedAmount = Math.round(amount * multiplier);

    let newXP = progress.xp + boostedAmount;
    let newLevel = progress.level;

    // Level up
    while (newXP >= XP_PER_LEVEL) {
      newXP -= XP_PER_LEVEL;
      newLevel++;
    }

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

    let zoneProgress = { ...progress.zoneProgress };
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

    const today = getTodayString();
    if (progress.dailyReward.lastClaimedDate === today) return null; // already claimed

    const nextDay = (progress.dailyReward.currentDay % 7); // 0-6 cycle
    const coins = DAILY_REWARD_COINS[nextDay];

    const dailyReward: DailyRewardState = {
      lastClaimedDate: today,
      currentDay: nextDay + 1,
      claimed: true,
    };

    const updated = {
      ...progress,
      coins: progress.coins + coins,
      dailyReward,
    };
    await upsertProgress(updated);
    set({ progress: updated });

    return { coins };
  },

  getStreakMultiplier: () => {
    const { progress } = get();
    if (!progress) return 1;
    if (progress.weeklyStreak >= 7) return 2;
    if (progress.weeklyStreak >= 3) return 1.5;
    return 1;
  },
}));
