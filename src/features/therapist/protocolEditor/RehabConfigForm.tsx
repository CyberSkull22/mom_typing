import type { Finger, RehabConfig } from '../../../core/types';
import { FINGERS } from './protocolForm';

interface RehabConfigFormProps {
  config: RehabConfig;
  onPatch: (patch: Partial<RehabConfig>) => void;
  onToggleFinger: (finger: Finger) => void;
}

const HANDS: { value: RehabConfig['targetHand']; label: string }[] = [
  { value: 'left', label: 'Gauche' },
  { value: 'right', label: 'Droite' },
  { value: 'both', label: 'Les deux' },
];

const CHECKBOXES: { key: 'clinicalMode' | 'maxSpeed' | 'autoStopOnFatigue'; label: string }[] = [
  { key: 'clinicalMode', label: 'Mode clinique (masque badges, XP, célébrations)' },
  { key: 'maxSpeed', label: 'Avec pression temporelle' },
  { key: 'autoStopOnFatigue', label: 'Arrêt automatique si fatigue élevée' },
];

const chip = (active: boolean) =>
  active ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600';

export default function RehabConfigForm({ config, onPatch, onToggleFinger }: RehabConfigFormProps) {
  return (
    <div className="bg-gray-800 rounded-2xl p-6">
      <h2 className="text-lg font-semibold text-white mb-4">Configuration de rééducation</h2>

      <div className="mb-4">
        <label className="block text-sm text-gray-300 mb-2">Main ciblée</label>
        <div className="flex gap-2">
          {HANDS.map((h) => (
            <button
              key={h.value}
              onClick={() => onPatch({ targetHand: h.value })}
              className={`flex-1 py-2 rounded-xl text-sm font-semibold transition ${chip(config.targetHand === h.value)}`}
            >
              {h.label}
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
              onClick={() => onToggleFinger(f.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${chip(config.targetFingers.includes(f.value))}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-sm text-gray-300 mb-2">
          Difficulté : {config.difficultyLevel}/5
        </label>
        <input
          type="range"
          min={1}
          max={5}
          value={config.difficultyLevel}
          onChange={(e) => onPatch({ difficultyLevel: Number(e.target.value) as RehabConfig['difficultyLevel'] })}
          className="w-full"
        />
      </div>

      <div className="flex flex-col gap-2">
        {CHECKBOXES.map(({ key, label }) => (
          <label key={key} className="flex items-center gap-3 text-sm text-gray-300">
            <input
              type="checkbox"
              checked={config[key]}
              onChange={(e) => onPatch({ [key]: e.target.checked })}
              className="w-4 h-4"
            />
            {label}
          </label>
        ))}
      </div>
    </div>
  );
}
