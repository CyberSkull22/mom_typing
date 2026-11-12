import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { db } from '../../../data/db';
import { useProgressStore } from '../../../data/stores/progressStore';
import { useSessionStore } from '../../../data/stores/sessionStore';
import { getExerciseById } from '../exerciseData';
import { useExerciseCompletion } from '../useExerciseCompletion';
import { makeKeystroke, makeProfile } from '../../../test/helpers';

const exercise = getExerciseById('older-words-1')!;

/** 40 frappes justes, 200 ms d'écart → ≥ 95 % de précision, ~60 WPM : 3 étoiles. */
const perfectRun = Array.from({ length: 40 }, (_, i) =>
  makeKeystroke({ timestamp: i * 200, expectedKey: 'a', key: 'a' }),
);

beforeEach(async () => {
  await Promise.all([db.sessions.clear(), db.progress.clear()]);
  useProgressStore.setState({ progress: null });
  useSessionStore.setState({ currentSession: null, recentSessions: [] });
});

describe('useExerciseCompletion', () => {
  it('enregistre la session, crédite étoiles / XP / pièces', async () => {
    const profile = makeProfile();
    await useProgressStore.getState().loadProgress(profile.id);
    const { result } = renderHook(() => useExerciseCompletion(profile, exercise, false));

    await act(() => result.current.handleComplete(perfectRun, 8000, false));

    expect(await db.sessions.where('profileId').equals(profile.id).count()).toBe(1);
    expect(result.current.earnedStars).toBe(3);
    const { progress } = useProgressStore.getState();
    expect(progress?.xp).toBe(35); // 3 étoiles × 10 + 5
    expect(progress?.coins).toBe(14); // 5 + 3 × 3
    expect(progress?.completedExercises[exercise.id]).toBe(3);
  });

  it('ne crédite rien en mode clinique (mais enregistre la session)', async () => {
    const profile = makeProfile();
    await useProgressStore.getState().loadProgress(profile.id);
    const { result } = renderHook(() => useExerciseCompletion(profile, exercise, true));

    await act(() => result.current.handleComplete(perfectRun, 8000, false));

    expect(await db.sessions.where('profileId').equals(profile.id).count()).toBe(1);
    expect(result.current.earnedStars).toBeUndefined();
    const { progress } = useProgressStore.getState();
    expect(progress?.xp).toBe(0);
    expect(progress?.coins).toBe(0);
  });

  it('signale la montée de niveau et attribue les badges de niveau sur la progression à jour', async () => {
    const profile = makeProfile();
    await useProgressStore.getState().loadProgress(profile.id);
    // Juste sous le niveau 5 : l'XP de la partie fait passer 4 → 5
    useProgressStore.setState((s) => ({ progress: { ...s.progress!, level: 4, xp: 90 } }));
    const { result } = renderHook(() => useExerciseCompletion(profile, exercise, false));

    await act(() => result.current.handleComplete(perfectRun, 8000, false));

    expect(result.current.levelUpTo).toBe(5);
    expect(useProgressStore.getState().progress?.badges).toContain('level-5');
  });
});
