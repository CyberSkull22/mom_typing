import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { motion } from 'framer-motion';
import {
  getProfile,
  getProtocol,
  createProtocol,
  updateProtocol,
} from '../../data/db';
import { getExercisesForAge } from '../child/exerciseData';
import { useToast } from '../../ui/Toast';
import type {
  Profile,
  SessionProtocol,
  RehabConfig,
  Finger,
  Exercise,
} from '../../core/types';

const DEFAULT_REHAB: RehabConfig = {
  targetFingers: [],
  targetHand: 'both',
  maxSpeed: false,
  customKeys: [],
  difficultyLevel: 2,
  clinicalMode: true,
  autoStopOnFatigue: false,
};

const FINGERS: { value: Finger; label: string }[] = [
  { value: 'left-pinky', label: 'G. auriculaire' },
  { value: 'left-ring', label: 'G. annulaire' },
  { value: 'left-middle', label: 'G. majeur' },
  { value: 'left-index', label: 'G. index' },
  { value: 'right-index', label: 'D. index' },
  { value: 'right-middle', label: 'D. majeur' },
  { value: 'right-ring', label: 'D. annulaire' },
  { value: 'right-pinky', label: 'D. auriculaire' },
];

export default function ProtocolEditor() {
  const { id: patientId, protocolId } = useParams<{
    id: string;
    protocolId: string;
  }>();
  const navigate = useNavigate();
  const toast = useToast();

  const [patient, setPatient] = useState<Profile | null>(null);
  const [existing, setExisting] = useState<SessionProtocol | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [rehabConfig, setRehabConfig] = useState<RehabConfig>(DEFAULT_REHAB);
  const [selectedExerciseIds, setSelectedExerciseIds] = useState<string[]>([]);
  const [availableExercises, setAvailableExercises] = useState<Exercise[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!patientId) return;
    getProfile(patientId).then((p) => {
      if (p) {
        setPatient(p);
        setAvailableExercises(getExercisesForAge(p.ageGroup));
      }
    });
  }, [patientId]);

  useEffect(() => {
    if (!protocolId || protocolId === 'new') return;
    getProtocol(protocolId).then((proto) => {
      if (!proto) return;
      setExisting(proto);
      setName(proto.name);
      setDescription(proto.description ?? '');
      setRehabConfig(proto.rehabConfig);
      setSelectedExerciseIds(proto.exerciseIds);
    });
  }, [protocolId]);

  const toggleFinger = (f: Finger) => {
    setRehabConfig((c) => ({
      ...c,
      targetFingers: c.targetFingers.includes(f)
        ? c.targetFingers.filter((x) => x !== f)
        : [...c.targetFingers, f],
    }));
  };

  const toggleExercise = (id: string) => {
    setSelectedExerciseIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const moveExercise = (index: number, dir: -1 | 1) => {
    setSelectedExerciseIds((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const canSave =
    patient !== null && name.trim().length > 0 && selectedExerciseIds.length > 0;

  const handleSave = async () => {
    if (!canSave || !patient) return;
    setSaving(true);
    try {
      if (existing) {
        await updateProtocol(existing.id, {
          name: name.trim(),
          description: description.trim() || undefined,
          rehabConfig,
          exerciseIds: selectedExerciseIds,
        });
        toast.success('Protocole mis à jour');
      } else {
        const proto: SessionProtocol = {
          id: crypto.randomUUID(),
          patientId: patient.id,
          therapistId: patient.therapistId ?? 'local',
          name: name.trim(),
          description: description.trim() || undefined,
          rehabConfig,
          exerciseIds: selectedExerciseIds,
          createdAt: new Date(),
          updatedAt: new Date(),
          runCount: 0,
        };
        await createProtocol(proto);
        toast.success('Protocole créé');
      }
      navigate(`/therapist/patient/${patient.id}`);
    } catch (err) {
      toast.error(`Erreur : ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  // Ctrl+S to save
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (canSave && !saving) handleSave();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  if (!patient) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-gray-500">
        Chargement du patient…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <button
              onClick={() => navigate(`/therapist/patient/${patient.id}`)}
              className="text-gray-400 hover:text-white transition text-sm mb-2"
            >
              ← {patient.name}
            </button>
            <h1 className="text-3xl font-bold text-white">
              {existing ? 'Modifier le protocole' : 'Nouveau protocole'}
            </h1>
          </div>
          <button
            onClick={handleSave}
            disabled={!canSave || saving}
            className="px-5 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition disabled:opacity-40"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer (Ctrl+S)'}
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Base info */}
          <div className="bg-gray-800 rounded-2xl p-6">
            <label className="block text-sm text-gray-300 mb-1">Nom du protocole</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Séance 1 — Home row main gauche"
              className="w-full px-4 py-3 rounded-xl bg-gray-700 text-white outline-none focus:ring-2 focus:ring-indigo-500 mb-4"
            />
            <label className="block text-sm text-gray-300 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Objectifs, observations…"
              className="w-full px-4 py-3 rounded-xl bg-gray-700 text-white outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Rehab config */}
          <div className="bg-gray-800 rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-white mb-4">
              Configuration de rééducation
            </h2>

            <div className="mb-4">
              <label className="block text-sm text-gray-300 mb-2">Main ciblée</label>
              <div className="flex gap-2">
                {(
                  ['left', 'right', 'both'] as RehabConfig['targetHand'][]
                ).map((h) => (
                  <button
                    key={h}
                    onClick={() => setRehabConfig((c) => ({ ...c, targetHand: h }))}
                    className={`flex-1 py-2 rounded-xl text-sm font-semibold transition ${
                      rehabConfig.targetHand === h
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                    }`}
                  >
                    {h === 'left' ? 'Gauche' : h === 'right' ? 'Droite' : 'Les deux'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm text-gray-300 mb-2">Doigts ciblés</label>
              <div className="flex flex-wrap gap-2">
                {FINGERS.map((f) => (
                  <button
                    key={f.value}
                    onClick={() => toggleFinger(f.value)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                      rehabConfig.targetFingers.includes(f.value)
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm text-gray-300 mb-2">
                Difficulté : {rehabConfig.difficultyLevel}/5
              </label>
              <input
                type="range"
                min={1}
                max={5}
                value={rehabConfig.difficultyLevel}
                onChange={(e) =>
                  setRehabConfig((c) => ({
                    ...c,
                    difficultyLevel: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                  }))
                }
                className="w-full"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-3 text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={rehabConfig.clinicalMode}
                  onChange={(e) =>
                    setRehabConfig((c) => ({ ...c, clinicalMode: e.target.checked }))
                  }
                  className="w-4 h-4"
                />
                Mode clinique (masque badges, XP, célébrations)
              </label>
              <label className="flex items-center gap-3 text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={rehabConfig.maxSpeed}
                  onChange={(e) =>
                    setRehabConfig((c) => ({ ...c, maxSpeed: e.target.checked }))
                  }
                  className="w-4 h-4"
                />
                Avec pression temporelle
              </label>
              <label className="flex items-center gap-3 text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={rehabConfig.autoStopOnFatigue}
                  onChange={(e) =>
                    setRehabConfig((c) => ({
                      ...c,
                      autoStopOnFatigue: e.target.checked,
                    }))
                  }
                  className="w-4 h-4"
                />
                Arrêt automatique si fatigue élevée
              </label>
            </div>
          </div>

          {/* Exercises selection */}
          <div className="bg-gray-800 rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-white mb-4">
              Enchaînement d'exercices ({selectedExerciseIds.length})
            </h2>

            {selectedExerciseIds.length > 0 && (
              <div className="mb-4 space-y-2">
                {selectedExerciseIds.map((eid, i) => {
                  const ex = availableExercises.find((e) => e.id === eid);
                  return (
                    <div
                      key={eid}
                      className="flex items-center gap-3 px-4 py-3 bg-gray-700/50 rounded-xl"
                    >
                      <span className="text-indigo-400 font-mono w-6">{i + 1}.</span>
                      <span className="flex-1 text-white text-sm">
                        {ex?.title ?? eid}
                      </span>
                      <button
                        onClick={() => moveExercise(i, -1)}
                        disabled={i === 0}
                        className="text-gray-400 hover:text-white disabled:opacity-20"
                        aria-label="Monter"
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => moveExercise(i, 1)}
                        disabled={i === selectedExerciseIds.length - 1}
                        className="text-gray-400 hover:text-white disabled:opacity-20"
                        aria-label="Descendre"
                      >
                        ↓
                      </button>
                      <button
                        onClick={() => toggleExercise(eid)}
                        className="text-red-400 hover:text-red-300"
                        aria-label="Retirer"
                      >
                        ✕
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <details className="group">
              <summary className="cursor-pointer text-indigo-400 hover:text-indigo-300 text-sm mb-2">
                + Ajouter un exercice depuis la bibliothèque ({patient.ageGroup})
              </summary>
              <div className="mt-3 grid grid-cols-2 gap-2 max-h-96 overflow-y-auto">
                {availableExercises.map((ex) => {
                  const selected = selectedExerciseIds.includes(ex.id);
                  return (
                    <button
                      key={ex.id}
                      onClick={() => toggleExercise(ex.id)}
                      className={`text-left px-3 py-2 rounded-xl text-sm transition ${
                        selected
                          ? 'bg-indigo-600/30 text-indigo-200 border border-indigo-500'
                          : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                      }`}
                    >
                      <div className="font-medium">{ex.title}</div>
                      <div className="text-xs text-gray-500 truncate">{ex.content}</div>
                    </button>
                  );
                })}
              </div>
            </details>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
