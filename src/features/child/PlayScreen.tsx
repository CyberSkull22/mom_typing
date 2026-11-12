import { useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useProfileStore } from '../../data/stores/sessionStore';
import { useProgressStore } from '../../data/stores/progressStore';
import { BadgeUnlock, LevelUp } from '../gamification/Celebrations';
import type { Exercise, Profile } from '../../core/types';
import ExerciseScreen from './ExerciseScreen';
import { resolveExercise } from './resolveExercise';
import { useExerciseCompletion } from './useExerciseCompletion';

// TODO: clinicalMode / autoStopOnFatigue seront pilotés par la RehabConfig du patient (thérapeute)
const CLINICAL_MODE = false;
const AUTO_STOP_ON_FATIGUE = false;

function PlayScreenContent({ profile, exercise }: { profile: Profile; exercise: Exercise }) {
  const progress = useProgressStore((s) => s.progress);
  const { earnedStars, newBadge, levelUpTo, dismissBadge, dismissLevelUp, handleComplete } =
    useExerciseCompletion(profile, exercise, CLINICAL_MODE);

  return (
    <>
      <ExerciseScreen
        text={exercise.content}
        title={exercise.title}
        ageGroup={profile.ageGroup}
        clinicalMode={CLINICAL_MODE}
        autoStopOnFatigue={AUTO_STOP_ON_FATIGUE}
        soundEnabled={profile.settings.soundEnabled}
        soundVolume={profile.settings.soundVolume}
        soundProfile={profile.settings.soundProfile}
        mascotConfig={progress?.mascot}
        stars={earnedStars}
        onComplete={handleComplete}
      />
      {!CLINICAL_MODE && (
        <>
          <BadgeUnlock
            show={newBadge !== null}
            badgeName={newBadge?.name ?? ''}
            badgeIcon={newBadge?.icon ?? ''}
            onDismiss={dismissBadge}
          />
          <LevelUp show={levelUpTo !== null} newLevel={levelUpTo ?? 0} onDismiss={dismissLevelUp} />
        </>
      )}
    </>
  );
}

export default function PlayScreen() {
  const { exerciseId } = useParams<{ exerciseId: string }>();
  const navigate = useNavigate();
  const currentProfile = useProfileStore((s) => s.currentProfile);
  const loadProgress = useProgressStore((s) => s.loadProgress);

  const profileId = currentProfile?.id;
  useEffect(() => {
    if (profileId) loadProgress(profileId);
  }, [profileId, loadProgress]);

  const exercise = useMemo(() => resolveExercise(exerciseId), [exerciseId]);

  // Redirections : pas de profil/exercice dans l'URL → accueil ; exercice introuvable → carte
  useEffect(() => {
    if (!currentProfile || !exerciseId) navigate('/');
    else if (!exercise) navigate('/child/exercises');
  }, [currentProfile, exerciseId, exercise, navigate]);

  if (!currentProfile || !exerciseId) return null;

  if (!exercise) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-indigo-950 to-purple-950 text-white">
        Chargement...
      </div>
    );
  }

  return <PlayScreenContent profile={currentProfile} exercise={exercise} />;
}
