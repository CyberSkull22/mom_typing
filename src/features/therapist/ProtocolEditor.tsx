import { useEffect, useEffectEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { motion } from 'framer-motion';
import { useToast } from '../../ui/toastStore';
import { useProtocolEditor } from './protocolEditor/useProtocolEditor';
import RehabConfigForm from './protocolEditor/RehabConfigForm';
import ExerciseSequence from './protocolEditor/ExerciseSequence';

export default function ProtocolEditor() {
  const { id: patientId, protocolId } = useParams<{ id: string; protocolId: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const editor = useProtocolEditor(patientId, protocolId, {
    onSaved: ({ created, patientId: id }) => {
      toast.success(created ? 'Protocole créé' : 'Protocole mis à jour');
      navigate(`/therapist/patient/${id}`);
    },
    onError: (message) => toast.error(`Erreur : ${message}`),
  });
  const { patient, canSave, saving } = editor;

  // Ctrl+S pour enregistrer
  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      if (canSave && !saving) editor.save();
    }
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKeyDown(e);
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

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
              {editor.isEditing ? 'Modifier le protocole' : 'Nouveau protocole'}
            </h1>
          </div>
          <button
            onClick={editor.save}
            disabled={!canSave || saving}
            className="px-5 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition disabled:opacity-40"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer (Ctrl+S)'}
          </button>
        </div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="bg-gray-800 rounded-2xl p-6">
            <label className="block text-sm text-gray-300 mb-1">Nom du protocole</label>
            <input
              type="text"
              value={editor.name}
              onChange={(e) => editor.setName(e.target.value)}
              placeholder="Ex: Séance 1 — Home row main gauche"
              className="w-full px-4 py-3 rounded-xl bg-gray-700 text-white outline-none focus:ring-2 focus:ring-indigo-500 mb-4"
            />
            <label className="block text-sm text-gray-300 mb-1">Description</label>
            <textarea
              value={editor.description}
              onChange={(e) => editor.setDescription(e.target.value)}
              rows={2}
              placeholder="Objectifs, observations…"
              className="w-full px-4 py-3 rounded-xl bg-gray-700 text-white outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <RehabConfigForm
            config={editor.rehabConfig}
            onPatch={editor.patchRehabConfig}
            onToggleFinger={editor.toggleFinger}
          />

          <ExerciseSequence
            exerciseIds={editor.exerciseIds}
            available={editor.availableExercises}
            ageGroup={patient.ageGroup}
            onToggle={editor.toggleExercise}
            onMove={editor.moveExercise}
          />
        </motion.div>
      </div>
    </div>
  );
}
