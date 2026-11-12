import { useCallback, useState } from 'react';
import { buildExerciseSession, isAdaptiveExercise } from '../../core/session';
import { computeExerciseReward, type Stars } from '../../core/rewards';
import { getSessionsForProfile } from '../../data/db';
import { useProgressStore } from '../../data/stores/progressStore';
import { useSessionStore } from '../../data/stores/sessionStore';
import type { Exercise, KeystrokeData, Profile } from '../../core/types';
import { checkNewBadges, getBadgeById } from '../gamification/badges';
import { getZoneForExercise } from './exerciseData';

/**
 * Orchestre ce qui suit la fin d'un exercice : enregistrement de la session, étoiles,
 * XP, pièces, badges, montée de niveau. Les règles (barèmes, construction de la session)
 * vivent dans `core/` ; ce hook ne fait que les enchaîner et persister.
 */
export function useExerciseCompletion(profile: Profile, exercise: Exercise, clinicalMode: boolean) {
  const [earnedStars, setEarnedStars] = useState<Stars | undefined>(undefined);
  const [newBadge, setNewBadge] = useState<{ name: string; icon: string } | null>(null);
  const [levelUpTo, setLevelUpTo] = useState<number | null>(null);

  const handleComplete = useCallback(
    async (keystrokes: KeystrokeData[], elapsed: number, endedByFatigue?: boolean) => {
      const { setCurrentSession, saveAndClearSession } = useSessionStore.getState();
      const progressStore = useProgressStore.getState();

      const { session, metrics, stars } = buildExerciseSession({
        id: crypto.randomUUID(),
        profileId: profile.id,
        exercise,
        keystrokes,
        elapsed,
        finishedAt: new Date(),
        endedByFatigue,
        clinicalMode,
      });

      setCurrentSession(session);
      await saveAndClearSession();

      // Touches faibles (alimentent la mission adaptative)
      if (metrics.weakKeys.length > 0) {
        await progressStore.updateWeakKeys(metrics.weakKeys);
      }

      if (clinicalMode) return;

      const zone = getZoneForExercise(exercise.id);
      await progressStore.recordExerciseStars(exercise.id, stars, zone?.id);
      setEarnedStars(stars);

      const prevLevel = useProgressStore.getState().progress?.level ?? 1;
      const reward = computeExerciseReward(stars, isAdaptiveExercise(exercise.id));
      await progressStore.addXP(reward.xp);
      await progressStore.addCoins(reward.coins);

      // Badges : évalués sur la progression *à jour* (XP/niveau déjà crédités)
      const freshProgress = useProgressStore.getState().progress;
      if (freshProgress) {
        const allSessions = await getSessionsForProfile(profile.id);
        for (const badgeId of checkNewBadges(session, allSessions, freshProgress)) {
          await progressStore.addBadge(badgeId);
          const badge = getBadgeById(badgeId);
          if (badge) setNewBadge({ name: badge.name, icon: badge.icon });
        }
      }

      const level = useProgressStore.getState().progress?.level;
      if (level !== undefined && level > prevLevel) setLevelUpTo(level);
    },
    [profile.id, exercise, clinicalMode],
  );

  return {
    earnedStars,
    newBadge,
    levelUpTo,
    dismissBadge: () => setNewBadge(null),
    dismissLevelUp: () => setLevelUpTo(null),
    handleComplete,
  };
}
