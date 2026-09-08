import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useProfileStore, useSessionStore } from '../../data/stores/sessionStore';
import { useProgressStore } from '../../data/stores/progressStore';
import { getExerciseById, getZoneForExercise } from './exerciseData';
import { computeSessionMetrics } from '../../core/metrics';
import { checkNewBadges, getBadgeById } from '../gamification/badges';
import { getSessionsForProfile } from '../../data/db';
import ExerciseScreen from './ExerciseScreen';
import { BadgeUnlock, LevelUp } from '../gamification/Celebrations';
import type { Session, KeystrokeData, Exercise } from '../../core/types';

function calculateStars(accuracy: number, wpm: number): 0 | 1 | 2 | 3 {
  if (accuracy >= 95 && wpm >= 20) return 3;
  if (accuracy >= 80 && wpm >= 10) return 2;
  if (accuracy >= 60) return 1;
  return 0;
}

export default function PlayScreen() {
  const { exerciseId } = useParams<{ exerciseId: string }>();
  const navigate = useNavigate();
  const { currentProfile } = useProfileStore();
  const { setCurrentSession, saveAndClearSession } = useSessionStore();
  const {
    progress,
    loadProgress,
    addXP,
    addCoins,
    addBadge,
    recordExerciseStars,
    updateWeakKeys,
  } = useProgressStore();

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [earnedStars, setEarnedStars] = useState<0 | 1 | 2 | 3 | undefined>(undefined);
  const [newBadge, setNewBadge] = useState<{ name: string; icon: string } | null>(null);
  const [levelUpTo, setLevelUpTo] = useState<number | null>(null);

  useEffect(() => {
    if (currentProfile) loadProgress(currentProfile.id);
  }, [currentProfile?.id]);

  useEffect(() => {
    if (!exerciseId) return;

    // First try the static bank
    const staticExercise = getExerciseById(exerciseId);
    if (staticExercise) {
      setExercise(staticExercise);
      return;
    }

    // Fallback: adaptive exercises are stashed in sessionStorage by AdventureMap
    const stashed = sessionStorage.getItem(`exercise:${exerciseId}`);
    if (stashed) {
      try {
        setExercise(JSON.parse(stashed));
      } catch {
        navigate('/child/exercises');
      }
    } else {
      navigate('/child/exercises');
    }
  }, [exerciseId]);

  useEffect(() => {
    if (!currentProfile || !exerciseId) navigate('/');
  }, [currentProfile, exerciseId, navigate]);

  if (!currentProfile || !exerciseId) {
    return null;
  }

  if (!exercise) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-indigo-950 to-purple-950 text-white">
        Chargement...
      </div>
    );
  }

  // TODO: clinicalMode will be driven by therapist RehabConfig per patient
  const clinicalMode = false;
  const autoStopOnFatigue = false;
  const isAdaptive = exercise.id.startsWith('adaptive-');

  const handleComplete = async (
    keystrokes: KeystrokeData[],
    elapsed: number,
    endedByFatigue?: boolean,
  ) => {
    const metrics = computeSessionMetrics(keystrokes, elapsed);
    const stars = clinicalMode ? (0 as const) : calculateStars(metrics.accuracy, metrics.wpm);

    const session: Session = {
      id: crypto.randomUUID(),
      profileId: currentProfile.id,
      type: isAdaptive ? 'rehab' : 'exercise',
      exerciseId: exercise.id,
      startedAt: new Date(),
      duration: elapsed,
      metrics,
      keystrokes,
      stars,
      endedByFatigue,
    };

    setCurrentSession(session);
    await saveAndClearSession();

    // Update weak keys from metrics (used by adaptive generator)
    if (metrics.weakKeys.length > 0) {
      await updateWeakKeys(metrics.weakKeys);
    }

    if (clinicalMode) return;

    // Record stars + zone progress
    const zone = getZoneForExercise(exercise.id);
    await recordExerciseStars(exercise.id, stars, zone?.id);
    setEarnedStars(stars);

    // XP reward: stars × 10 + 5, ×2 for adaptive missions
    const baseXP = stars * 10 + 5;
    const xpReward = isAdaptive ? baseXP * 2 : baseXP;
    const prevLevel = progress?.level ?? 1;
    await addXP(xpReward);

    // Coins reward: 5 + stars × 3
    const coinReward = 5 + stars * 3;
    await addCoins(coinReward);

    // Check for new badges
    if (progress) {
      const allSessions = await getSessionsForProfile(currentProfile.id);
      const newBadges = checkNewBadges(session, allSessions, progress);
      for (const badgeId of newBadges) {
        await addBadge(badgeId);
        const badge = getBadgeById(badgeId);
        if (badge) {
          setNewBadge({ name: badge.name, icon: badge.icon });
        }
      }
    }

    // Detect level up (compare before/after state)
    const { progress: updatedProgress } = useProgressStore.getState();
    if (updatedProgress && updatedProgress.level > prevLevel) {
      setLevelUpTo(updatedProgress.level);
    }
  };

  return (
    <>
      <ExerciseScreen
        text={exercise.content}
        title={exercise.title}
        ageGroup={currentProfile.ageGroup}
        clinicalMode={clinicalMode}
        autoStopOnFatigue={autoStopOnFatigue}
        soundEnabled={currentProfile.settings.soundEnabled}
        soundVolume={currentProfile.settings.soundVolume}
        soundProfile={currentProfile.settings.soundProfile}
        mascotConfig={progress?.mascot}
        stars={earnedStars}
        onComplete={handleComplete}
      />
      {/* Non-clinical overlays */}
      {!clinicalMode && (
        <>
          <BadgeUnlock
            show={newBadge !== null}
            badgeName={newBadge?.name ?? ''}
            badgeIcon={newBadge?.icon ?? ''}
            onDismiss={() => setNewBadge(null)}
          />
          <LevelUp
            show={levelUpTo !== null}
            newLevel={levelUpTo ?? 0}
            onDismiss={() => setLevelUpTo(null)}
          />
        </>
      )}
    </>
  );
}
