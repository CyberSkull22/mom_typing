import type { Exercise, Finger, Profile, RehabConfig, SessionProtocol } from '../../../core/types';

export const DEFAULT_REHAB: RehabConfig = {
  targetFingers: [],
  targetHand: 'both',
  maxSpeed: false,
  customKeys: [],
  difficultyLevel: 2,
  clinicalMode: true,
  autoStopOnFatigue: false,
};

export const FINGERS: { value: Finger; label: string }[] = [
  { value: 'left-pinky', label: 'G. auriculaire' },
  { value: 'left-ring', label: 'G. annulaire' },
  { value: 'left-middle', label: 'G. majeur' },
  { value: 'left-index', label: 'G. index' },
  { value: 'right-index', label: 'D. index' },
  { value: 'right-middle', label: 'D. majeur' },
  { value: 'right-ring', label: 'D. annulaire' },
  { value: 'right-pinky', label: 'D. auriculaire' },
];

/** Ajoute l'élément s'il est absent, le retire sinon (sans muter la liste). */
export function toggleInList<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

/** Déplace l'élément de `index` d'un cran (-1 haut / +1 bas) ; liste inchangée en bord. */
export function moveItem<T>(list: readonly T[], index: number, dir: -1 | 1): T[] {
  const target = index + dir;
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) return [...list];
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export interface ProtocolFormValues {
  name: string;
  description: string;
  rehabConfig: RehabConfig;
  exerciseIds: string[];
}

export function canSaveProtocol(patient: Profile | null, values: ProtocolFormValues): boolean {
  return patient !== null && values.name.trim().length > 0 && values.exerciseIds.length > 0;
}

/** Champs modifiables d'un protocole (création et mise à jour partagent cette normalisation). */
export function protocolFields(values: ProtocolFormValues) {
  return {
    name: values.name.trim(),
    description: values.description.trim() || undefined,
    rehabConfig: values.rehabConfig,
    exerciseIds: values.exerciseIds,
  };
}

export function buildNewProtocol(
  patient: Profile,
  values: ProtocolFormValues,
  id: string,
  now: Date,
): SessionProtocol {
  return {
    id,
    patientId: patient.id,
    therapistId: patient.therapistId ?? 'local',
    ...protocolFields(values),
    createdAt: now,
    updatedAt: now,
    runCount: 0,
  };
}

/** Titre d'un exercice de la bibliothèque, ou son id s'il n'y figure plus. */
export function exerciseTitle(exercises: readonly Exercise[], id: string): string {
  return exercises.find((e) => e.id === id)?.title ?? id;
}
