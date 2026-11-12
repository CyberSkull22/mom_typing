import type { Exercise } from '../../core/types';
import { getExerciseById } from './exerciseData';

type ReadableStorage = Pick<Storage, 'getItem'>;

export const adaptiveStorageKey = (exerciseId: string) => `exercise:${exerciseId}`;

function isExercise(value: unknown): value is Exercise {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'string' && typeof v.content === 'string' && typeof v.title === 'string';
}

function defaultStorage(): ReadableStorage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Retrouve un exercice : banque statique d'abord, puis exercice adaptatif mis de côté
 * dans sessionStorage par la carte d'aventure. `null` si introuvable ou illisible.
 */
export function resolveExercise(
  exerciseId: string | undefined,
  storage: ReadableStorage | null = defaultStorage(),
): Exercise | null {
  if (!exerciseId) return null;

  const fromBank = getExerciseById(exerciseId);
  if (fromBank) return fromBank;

  const stashed = storage?.getItem(adaptiveStorageKey(exerciseId));
  if (!stashed) return null;
  try {
    const parsed: unknown = JSON.parse(stashed);
    return isExercise(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
