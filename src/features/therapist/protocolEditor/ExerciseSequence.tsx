import type { AgeGroup, Exercise } from '../../../core/types';
import { exerciseTitle } from './protocolForm';

interface ExerciseSequenceProps {
  exerciseIds: string[];
  available: Exercise[];
  ageGroup: AgeGroup;
  onToggle: (id: string) => void;
  onMove: (index: number, dir: -1 | 1) => void;
}

export default function ExerciseSequence({
  exerciseIds,
  available,
  ageGroup,
  onToggle,
  onMove,
}: ExerciseSequenceProps) {
  return (
    <div className="bg-gray-800 rounded-2xl p-6">
      <h2 className="text-lg font-semibold text-white mb-4">
        Enchaînement d'exercices ({exerciseIds.length})
      </h2>

      {exerciseIds.length > 0 && (
        <div className="mb-4 space-y-2">
          {exerciseIds.map((eid, i) => (
            <div key={eid} className="flex items-center gap-3 px-4 py-3 bg-gray-700/50 rounded-xl">
              <span className="text-indigo-400 font-mono w-6">{i + 1}.</span>
              <span className="flex-1 text-white text-sm">{exerciseTitle(available, eid)}</span>
              <button
                onClick={() => onMove(i, -1)}
                disabled={i === 0}
                className="text-gray-400 hover:text-white disabled:opacity-20"
                aria-label="Monter"
              >
                ↑
              </button>
              <button
                onClick={() => onMove(i, 1)}
                disabled={i === exerciseIds.length - 1}
                className="text-gray-400 hover:text-white disabled:opacity-20"
                aria-label="Descendre"
              >
                ↓
              </button>
              <button
                onClick={() => onToggle(eid)}
                className="text-red-400 hover:text-red-300"
                aria-label="Retirer"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      <details className="group">
        <summary className="cursor-pointer text-indigo-400 hover:text-indigo-300 text-sm mb-2">
          + Ajouter un exercice depuis la bibliothèque ({ageGroup})
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-2 max-h-96 overflow-y-auto">
          {available.map((ex) => {
            const selected = exerciseIds.includes(ex.id);
            return (
              <button
                key={ex.id}
                onClick={() => onToggle(ex.id)}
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
  );
}
