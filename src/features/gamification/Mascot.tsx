import { motion, AnimatePresence, type TargetAndTransition } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { MascotConfig, MascotMood } from '../../core/types';
import { MASCOT_EMOJIS } from '../../core/types';

interface MascotProps {
  config: MascotConfig;
  mood: MascotMood;
  size?: 'small' | 'medium' | 'large';
  message?: string;
}

/**
 * Mascot companion — animated character that reacts to the child's play.
 * Hidden in clinical mode (the parent decides whether to render this).
 *
 * Visual language:
 * - Scale + rotation convey energy (happy bounces, celebrates spins)
 * - Emoji swap conveys identity evolution across player levels
 * - Speech bubble carries contextual encouragement
 */
export default function Mascot({ config, mood, size = 'medium', message }: MascotProps) {
  // Le message affiché est dérivé de la prop ; on mémorise seulement celui qu'on a déjà masqué.
  const [expiredMessage, setExpiredMessage] = useState<string | undefined>(undefined);
  const currentMessage = message !== expiredMessage ? message : undefined;

  // Masque le message après un court délai pour qu'il ne reste pas indéfiniment
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setExpiredMessage(message), 2500);
    return () => clearTimeout(timer);
  }, [message]);

  const sizeClass = {
    small: 'text-4xl',
    medium: 'text-6xl',
    large: 'text-8xl',
  }[size];

  // Pick evolution stage from mascot level (cap at 5 stages)
  const stage = Math.min(Math.floor((config.level - 1) / 2), 4);
  const baseEmoji = MASCOT_EMOJIS[config.type][stage] ?? MASCOT_EMOJIS[config.type][0];
  const emoji = mood === 'celebrate' ? MASCOT_EMOJIS[config.type][5] ?? baseEmoji : baseEmoji;

  // Animation variants per mood — drives the "personality" of reactions
  const animationByMood: Record<MascotMood, TargetAndTransition> = {
    idle: {
      y: [0, -4, 0],
      transition: { repeat: Infinity, duration: 2, ease: 'easeInOut' },
    },
    happy: {
      y: [0, -12, 0],
      scale: [1, 1.1, 1],
      transition: { duration: 0.4 },
    },
    cheer: {
      rotate: [0, -10, 10, -10, 0],
      scale: [1, 1.15, 1],
      transition: { duration: 0.5 },
    },
    encourage: {
      rotate: [0, -5, 5, 0],
      transition: { duration: 0.6 },
    },
    sleepy: {
      rotate: [0, 3, -3, 0],
      opacity: [1, 0.8, 1],
      transition: { repeat: Infinity, duration: 3 },
    },
    celebrate: {
      rotate: [0, 360],
      scale: [1, 1.3, 1],
      y: [0, -20, 0],
      transition: { duration: 0.8 },
    },
  };

  return (
    <div className="relative inline-flex flex-col items-center pointer-events-none select-none">
      {/* Speech bubble */}
      <AnimatePresence>
        {currentMessage && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="absolute -top-12 left-1/2 -translate-x-1/2 bg-white/95 text-gray-800 px-3 py-1.5 rounded-2xl text-sm font-semibold shadow-lg whitespace-nowrap"
          >
            {currentMessage}
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-white/95 rotate-45" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mascot body */}
      <motion.div
        className={sizeClass}
        animate={animationByMood[mood]}
        key={mood} // force re-animate on mood change
      >
        {emoji}
      </motion.div>

      {/* Mascot name tag */}
      {size !== 'small' && (
        <div className="mt-1 text-xs text-white/70 font-semibold">{config.name}</div>
      )}

      {/* Sleepy "Z" particles */}
      {mood === 'sleepy' && (
        <motion.div
          className="absolute -top-2 right-0 text-2xl"
          animate={{ y: [-4, -12, -4], opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 2 }}
        >
          💤
        </motion.div>
      )}
    </div>
  );
}
