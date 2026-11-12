import { motion } from 'framer-motion';
import type { SessionMetrics } from '../../../core/types';

interface LiveMetricsProps {
  metrics: SessionMetrics;
  elapsed: number;
  combo: number;
  isYoung: boolean;
  /** Mode clinique : seule la précision est affichée */
  clinicalMode: boolean;
}

export default function LiveMetrics({ metrics, elapsed, combo, isYoung, clinicalMode }: LiveMetricsProps) {
  return (
    <div className="flex gap-6 mb-6 text-white/70 text-sm">
      {!clinicalMode && (
        <span>{isYoung ? `${metrics.lpm} lettres/min` : `${metrics.wpm} WPM`}</span>
      )}
      <span>Précision : {metrics.accuracy}%</span>
      {!clinicalMode && <span>{Math.floor(elapsed / 1000)}s</span>}
      {!clinicalMode && combo >= 5 && (
        <motion.span
          key={combo}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-yellow-400 font-bold"
        >
          🔥 Combo ×{combo}
        </motion.span>
      )}
    </div>
  );
}
