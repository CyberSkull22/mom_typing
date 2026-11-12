import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../../db';
import { useProgressStore } from '../progressStore';
import { getLocalDateString } from '../../../core/rewards';

beforeEach(async () => {
  await db.progress.clear();
  useProgressStore.setState({ progress: null, loading: false });
});

describe('progressStore', () => {
  it('crée une progression par défaut pour un nouveau profil et la persiste', async () => {
    await useProgressStore.getState().loadProgress('p1');
    const { progress } = useProgressStore.getState();
    expect(progress).toMatchObject({ profileId: 'p1', level: 1, xp: 0, coins: 0 });
    expect(await db.progress.get('p1')).toBeDefined();
  });

  it('crédite l’XP, monte de niveau et fait évoluer la mascotte', async () => {
    await useProgressStore.getState().loadProgress('p1');
    await useProgressStore.getState().addXP(120);
    const { progress } = useProgressStore.getState();
    expect(progress?.level).toBe(2);
    expect(progress?.xp).toBe(20);
    expect(progress?.mascot.level).toBe(2);
  });

  it('applique le multiplicateur de série à l’XP', async () => {
    await useProgressStore.getState().loadProgress('p1');
    useProgressStore.setState((s) => ({ progress: { ...s.progress!, weeklyStreak: 3 } }));
    await useProgressStore.getState().addXP(10);
    expect(useProgressStore.getState().progress?.xp).toBe(15); // ×1.5
  });

  it('refuse de dépenser plus de pièces que possédé', async () => {
    await useProgressStore.getState().loadProgress('p1');
    await useProgressStore.getState().addCoins(10);
    expect(await useProgressStore.getState().spendCoins(11)).toBe(false);
    expect(await useProgressStore.getState().spendCoins(4)).toBe(true);
    expect(useProgressStore.getState().progress?.coins).toBe(6);
  });

  it('n’accorde la récompense quotidienne qu’une fois par jour (jour local)', async () => {
    await useProgressStore.getState().loadProgress('p1');
    const first = await useProgressStore.getState().claimDailyReward();
    expect(first).toEqual({ coins: 10 });
    expect(useProgressStore.getState().progress?.dailyReward.lastClaimedDate).toBe(getLocalDateString());
    expect(await useProgressStore.getState().claimDailyReward()).toBeNull();
    expect(useProgressStore.getState().progress?.coins).toBe(10);
  });

  it('ne retient que le meilleur nombre d’étoiles et cumule seulement le gain en zone', async () => {
    await useProgressStore.getState().loadProgress('p1');
    const { recordExerciseStars } = useProgressStore.getState();
    await recordExerciseStars('ex1', 1, 'zoneA');
    await recordExerciseStars('ex1', 3, 'zoneA');
    await recordExerciseStars('ex1', 2, 'zoneA');
    const { progress } = useProgressStore.getState();
    expect(progress?.completedExercises.ex1).toBe(3);
    expect(progress?.zoneProgress.zoneA).toBe(3);
  });
});
