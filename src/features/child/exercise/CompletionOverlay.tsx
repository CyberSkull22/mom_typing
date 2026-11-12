import { motion, AnimatePresence } from 'framer-motion';
import type { SessionMetrics } from '../../../core/types';
import { StarBurst } from '../../gamification/Celebrations';

interface CompletionOverlayProps {
  isComplete: boolean;
  endedByFatigue: boolean;
  clinicalMode: boolean;
  isYoung: boolean;
  metrics: SessionMetrics | null;
  elapsed: number;
  stars?: 0 | 1 | 2 | 3;
  onRestart: () => void;
}

function OverlayBody({
  endedByFatigue,
  clinicalMode,
  isYoung,
  metrics,
  elapsed,
  stars,
}: Omit<CompletionOverlayProps, 'isComplete' | 'onRestart'>) {
  if (endedByFatigue) {
    return (
      <>
        <div className="text-6xl mb-4">😊</div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Tes doigts ont bien travaillé !</h2>
        <p className="text-gray-600 mb-6">
          On va faire une petite pause pour que tes mains se reposent.
        </p>
      </>
    );
  }

  if (clinicalMode) {
    return (
      <>
        <div className="text-6xl mb-4">✅</div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Exercice terminé</h2>
        {metrics && (
          <div className="space-y-1 text-gray-600 mb-6">
            <p>Précision : {metrics.accuracy}%</p>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      {stars !== undefined && (
        <div className="mb-4">
          <StarBurst stars={stars} />
        </div>
      )}
      <h2 className="text-3xl font-bold text-gray-800 mb-2">Bravo !</h2>
      {metrics && (
        <div className="space-y-1 text-gray-600 mb-6">
          <p>
            {isYoung
              ? `${metrics.lpm} lettres par minute`
              : `${metrics.wpm} mots par minute`}
          </p>
          <p>Précision : {metrics.accuracy}%</p>
          <p>Temps : {Math.floor(elapsed / 1000)} secondes</p>
        </div>
      )}
    </>
  );
}

export default function CompletionOverlay({ isComplete, onRestart, ...body }: CompletionOverlayProps) {
  return (
    <AnimatePresence>
      {isComplete && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
        >
          <motion.div
            initial={{ y: 50 }}
            animate={{ y: 0 }}
            className="bg-white rounded-3xl p-8 text-center max-w-md w-full shadow-2xl"
          >
            <OverlayBody {...body} />
            <div className="flex gap-3 justify-center">
              <button
                onClick={onRestart}
                className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition"
              >
                {body.endedByFatigue ? "D'accord !" : 'Recommencer'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
