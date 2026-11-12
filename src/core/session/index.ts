import { computeSessionMetrics } from '../metrics';
import { calculateStars, type Stars } from '../rewards';
import type { Exercise, KeystrokeData, Session, SessionMetrics } from '../types';

export interface BuildSessionInput {
  id: string;
  profileId: string;
  exercise: Pick<Exercise, 'id'>;
  keystrokes: KeystrokeData[];
  /** Durée de la session en ms */
  elapsed: number;
  /** Instant de fin (la session a donc commencé à `finishedAt - elapsed`) */
  finishedAt: Date;
  endedByFatigue?: boolean;
  /** Mode clinique : pas d'étoiles */
  clinicalMode: boolean;
}

export const ADAPTIVE_EXERCISE_PREFIX = 'adaptive-';

export function isAdaptiveExercise(exerciseId: string): boolean {
  return exerciseId.startsWith(ADAPTIVE_EXERCISE_PREFIX);
}

/** Construit la session à enregistrer à partir des frappes brutes (fonction pure). */
export function buildExerciseSession(input: BuildSessionInput): {
  session: Session;
  metrics: SessionMetrics;
  stars: Stars;
} {
  const metrics = computeSessionMetrics(input.keystrokes, input.elapsed);
  const stars: Stars = input.clinicalMode ? 0 : calculateStars(metrics.accuracy, metrics.wpm);

  const session: Session = {
    id: input.id,
    profileId: input.profileId,
    type: isAdaptiveExercise(input.exercise.id) ? 'rehab' : 'exercise',
    exerciseId: input.exercise.id,
    startedAt: new Date(input.finishedAt.getTime() - input.elapsed),
    duration: input.elapsed,
    metrics,
    keystrokes: input.keystrokes,
    stars,
    endedByFatigue: input.endedByFatigue,
  };
  return { session, metrics, stars };
}
