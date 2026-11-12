import { useEffect, useState } from 'react';
import { createProtocol, getProfile, getProtocol, updateProtocol } from '../../../data/db';
import { getExercisesForAge } from '../../child/exerciseData';
import type { Exercise, Profile, RehabConfig, SessionProtocol } from '../../../core/types';
import {
  DEFAULT_REHAB,
  buildNewProtocol,
  canSaveProtocol,
  moveItem,
  protocolFields,
  toggleInList,
} from './protocolForm';

interface Callbacks {
  onSaved: (info: { created: boolean; patientId: string }) => void;
  onError: (message: string) => void;
}

/** Chargement du patient / protocole, état du formulaire et enregistrement. Sans UI. */
export function useProtocolEditor(
  patientId: string | undefined,
  protocolId: string | undefined,
  { onSaved, onError }: Callbacks,
) {
  const [patient, setPatient] = useState<Profile | null>(null);
  const [existing, setExisting] = useState<SessionProtocol | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [rehabConfig, setRehabConfig] = useState<RehabConfig>(DEFAULT_REHAB);
  const [exerciseIds, setExerciseIds] = useState<string[]>([]);
  const [availableExercises, setAvailableExercises] = useState<Exercise[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!patientId) return;
    let cancelled = false;
    getProfile(patientId).then((p) => {
      if (cancelled || !p) return;
      setPatient(p);
      setAvailableExercises(getExercisesForAge(p.ageGroup));
    });
    return () => {
      cancelled = true;
    };
  }, [patientId]);

  useEffect(() => {
    if (!protocolId || protocolId === 'new') return;
    let cancelled = false;
    getProtocol(protocolId).then((proto) => {
      if (cancelled || !proto) return;
      setExisting(proto);
      setName(proto.name);
      setDescription(proto.description ?? '');
      setRehabConfig(proto.rehabConfig);
      setExerciseIds(proto.exerciseIds);
    });
    return () => {
      cancelled = true;
    };
  }, [protocolId]);

  const values = { name, description, rehabConfig, exerciseIds };
  const canSave = canSaveProtocol(patient, values);

  const save = async () => {
    if (!canSave || !patient) return;
    setSaving(true);
    try {
      if (existing) {
        await updateProtocol(existing.id, protocolFields(values));
      } else {
        await createProtocol(buildNewProtocol(patient, values, crypto.randomUUID(), new Date()));
      }
      onSaved({ created: !existing, patientId: patient.id });
    } catch (err) {
      onError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return {
    patient,
    isEditing: existing !== null,
    availableExercises,
    name,
    description,
    rehabConfig,
    exerciseIds,
    saving,
    canSave,
    setName,
    setDescription,
    patchRehabConfig: (patch: Partial<RehabConfig>) => setRehabConfig((c) => ({ ...c, ...patch })),
    toggleFinger: (f: RehabConfig['targetFingers'][number]) =>
      setRehabConfig((c) => ({ ...c, targetFingers: toggleInList(c.targetFingers, f) })),
    toggleExercise: (id: string) => setExerciseIds((prev) => toggleInList(prev, id)),
    moveExercise: (index: number, dir: -1 | 1) => setExerciseIds((prev) => moveItem(prev, index, dir)),
    save,
  };
}
