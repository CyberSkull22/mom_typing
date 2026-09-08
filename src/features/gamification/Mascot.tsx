import { motion, AnimatePresence } from 'framer-motion';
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
  const [currentMessage, setCurrentMessage] = useState<string | undefined>(message);

  // Clear message after a short delay so it doesn't linger forever
  useEffect(() => {
    if (message) {
      setCurrentMessage(message);
      const timer = setTimeout(() => setCurrentMessage(undefined), 2500);
      return () => clearTimeout(timer);
    }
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
  const animationByMood: Record<MascotMood, object> = {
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

// ─── Mood selection logic ────────────────────────────────
// This is the "brain" of the mascot: given the current game state,
// which mood should be displayed?
//
// 🎯 USER CONTRIBUTION OPPORTUNITY (see below)

export interface MascotContext {
  fatigueScore: number;      // 0-100, from metrics
  recentAccuracy: number;    // 0-100, accuracy over last ~10 keystrokes
  combo: number;             // consecutive correct keystrokes
  isComplete: boolean;       // exercise just finished
  justErrored: boolean;      // last keystroke was wrong
}

/**
 * 🎯 TODO (USER CONTRIBUTION):
 * Implement the mood selection logic below. This function decides what
 * personality the mascot shows to the child, which is the #1 engagement
 * lever for ages 4-7.
 *
 * The decision matters because:
 * - Too reactive → mascot feels frantic, overwhelming for kids with
 *   sensory sensitivities (a real concern for your neurodiverse users)
 * - Too calm → mascot feels unresponsive, child doesn't feel "seen"
 * - Wrong trigger order → e.g. if "justErrored" beats "combo>10",
 *   a tiny slip ruins a celebration moment
 *
 * Priority order you should consider (but you decide!):
 *   1. Completion → 'celebrate' (the big moment, always wins)
 *   2. High fatigue (≥70) → 'sleepy' (medical: signals rest)
 *   3. Combo milestones (e.g. ≥10) → 'cheer'
 *   4. Recent error → 'encourage' (NOT sad — we never shame the child)
 *   5. Recent accuracy ≥90% → 'happy'
 *   6. Default → 'idle'
 *
 * Trade-offs to consider:
 *   - Should 'encourage' persist for multiple frames or just one?
 *   - Should 'cheer' override 'sleepy'? (probably not — rest > fun)
 *   - Does the child need feedback on *every* state or only milestones?
 *
 * Implement 5-10 lines below that return the right MascotMood.
 */
export function selectMascotMood(ctx: MascotContext): MascotMood {
  // TODO: implement your mood selection logic here
  // Placeholder: always idle (replace me!)
  if (ctx.isComplete) return 'celebrate';
  if (ctx.fatigueScore >= 70) return 'sleepy';
  if (ctx.combo >= 10) return 'cheer';
  if (ctx.justErrored) return 'encourage';
  if (ctx.recentAccuracy >= 90) return 'happy';
  return 'idle';
}

// ─── Mood messages (random encouragement pool) ───────────

export const MASCOT_MESSAGES: Record<MascotMood, string[]> = {
  idle: [],
  happy: ['Super !', 'Continue !', 'Trop bien !', 'Bravo !'],
  cheer: ['Incroyable !', 'Tu déchires !', 'Combo !', 'Wow !'],
  encourage: ['Pas grave !', 'Tu peux le faire !', 'Essaie encore !', 'Courage !'],
  sleepy: ['On fait une pause ?', 'Tes doigts sont fatigués...', 'Détends-toi 💜'],
  celebrate: ['BRAVO !', 'Tu es génial !', 'Exercice terminé !', 'Champion !'],
};

export function pickMessage(mood: MascotMood): string | undefined {
  const pool = MASCOT_MESSAGES[mood];
  if (pool.length === 0) return undefined;
  return pool[Math.floor(Math.random() * pool.length)];
}
