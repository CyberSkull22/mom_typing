import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { AZERTY_LAYOUT, getFingerColor } from '../core/engine/keyboardMap';
import type { Finger } from '../core/types';

interface KeyboardProps {
  /** The key that should be highlighted as "next to press" */
  activeKey?: string;
  /** Key that was just pressed — green if correct, red if wrong */
  lastPressed?: { key: string; correct: boolean } | null;
  /** Size variant */
  size?: 'large' | 'compact';
  /** Whether to show the keyboard */
  visible?: boolean;
}

const ROWS = [
  AZERTY_LAYOUT.filter((k) => k.row === 1),
  AZERTY_LAYOUT.filter((k) => k.row === 2),
  AZERTY_LAYOUT.filter((k) => k.row === 3),
];

const FINGER_LABELS: Record<Finger, string> = {
  'left-pinky': 'Auriculaire G',
  'left-ring': 'Annulaire G',
  'left-middle': 'Majeur G',
  'left-index': 'Index G',
  'right-index': 'Index D',
  'right-middle': 'Majeur D',
  'right-ring': 'Annulaire D',
  'right-pinky': 'Auriculaire D',
  thumb: 'Pouces',
};

/** Darken a hex color by `amount` (0..1) */
function shade(hex: string, amount: number): string {
  const h = hex.replace('#', '');
  const r = Math.max(0, Math.min(255, Math.round(parseInt(h.slice(0, 2), 16) * (1 - amount))));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(h.slice(2, 4), 16) * (1 - amount))));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(h.slice(4, 6), 16) * (1 - amount))));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export default function Keyboard({
  activeKey,
  lastPressed,
  size = 'large',
  visible = true,
}: KeyboardProps) {
  // Chaque nouvelle frappe relance l'ondulation : on ajuste l'état pendant le rendu
  // (pas d'effet) quand `lastPressed` change.
  const [seenPress, setSeenPress] = useState(lastPressed);
  const [rippleId, setRippleId] = useState(0);
  if (lastPressed !== seenPress) {
    setSeenPress(lastPressed);
    if (lastPressed) setRippleId((n) => n + 1);
  }

  if (!visible) return null;

  const keySize =
    size === 'large' ? 'w-14 h-14 text-lg' : 'w-10 h-10 text-sm';
  const gapSize = size === 'large' ? 'gap-2' : 'gap-1';

  const renderKey = (
    keyChar: string,
    finger: Finger | undefined,
    isActive: boolean,
    isLastPressed: boolean,
    pressedCorrect: boolean,
    label?: string,
    extraClass = '',
  ) => {
    const fingerColor = finger ? getFingerColor(finger) : '#6b7280';
    let bgFrom = fingerColor;
    let bgTo = shade(fingerColor, 0.28);
    const textColor = 'text-white';

    if (isLastPressed) {
      bgFrom = pressedCorrect ? '#22c55e' : '#ef4444';
      bgTo = shade(bgFrom, 0.3);
    }

    return (
      <motion.div
        key={keyChar}
        animate={{
          scale: isLastPressed ? 1.12 : isActive ? 1.04 : 1,
          y: isLastPressed ? 2 : 0,
        }}
        transition={{ type: 'spring', stiffness: 520, damping: 26 }}
        className={`relative ${extraClass} rounded-xl flex items-center justify-center font-bold ${textColor} cursor-default select-none`}
        style={{
          background: `linear-gradient(155deg, ${bgFrom} 0%, ${bgTo} 100%)`,
          boxShadow: isActive
            ? `0 0 0 3px rgba(255,255,255,0.85), 0 8px 22px -6px ${bgFrom}aa, inset 0 1px 0 rgba(255,255,255,0.3), inset 0 -2px 4px rgba(0,0,0,0.18)`
            : `0 4px 10px -3px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -2px 4px rgba(0,0,0,0.18)`,
          textShadow: '0 1px 2px rgba(0,0,0,0.35)',
        }}
      >
        {/* Subtle pulse on active key */}
        {isActive && !isLastPressed && (
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-xl pointer-events-none"
            animate={{
              boxShadow: [
                `0 0 0 0 rgba(255,255,255,0.55)`,
                `0 0 0 10px rgba(255,255,255,0)`,
              ],
            }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
          />
        )}

        {/* Press ripple */}
        <AnimatePresence>
          {isLastPressed && (
            <motion.span
              key={`ripple-${rippleId}`}
              aria-hidden
              initial={{ scale: 0.4, opacity: 0.7 }}
              animate={{ scale: 2.2, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="absolute inset-0 rounded-xl pointer-events-none"
              style={{
                background: pressedCorrect
                  ? 'radial-gradient(circle, rgba(34,197,94,0.55), transparent 70%)'
                  : 'radial-gradient(circle, rgba(239,68,68,0.55), transparent 70%)',
              }}
            />
          )}
        </AnimatePresence>

        <span className="relative z-10">
          {label ?? keyChar.toUpperCase()}
        </span>
      </motion.div>
    );
  };

  return (
    <div className="flex flex-col items-center select-none">
      {/* Key rows */}
      {ROWS.map((row, rowIndex) => (
        <div key={rowIndex} className={`flex ${gapSize} mb-1.5`}>
          {row.map((keyConfig) => {
            const isActive =
              activeKey?.toLowerCase() === keyConfig.key;
            const isLastPressed =
              lastPressed?.key.toLowerCase() === keyConfig.key;
            return renderKey(
              keyConfig.key,
              keyConfig.finger,
              isActive,
              isLastPressed,
              lastPressed?.correct ?? false,
              undefined,
              keySize,
            );
          })}
        </div>
      ))}

      {/* Space bar */}
      <div className={`flex ${gapSize} mt-1.5`}>
        {renderKey(
          ' ',
          'thumb',
          activeKey === ' ',
          lastPressed?.key === ' ',
          lastPressed?.correct ?? false,
          'ESPACE',
          size === 'large'
            ? 'w-64 h-12 text-xs font-semibold'
            : 'w-48 h-9 text-xs font-semibold',
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-3 mt-5 text-xs text-white/70">
        {(
          [
            'left-pinky',
            'left-ring',
            'left-middle',
            'left-index',
            'right-pinky',
          ] as Finger[]
        ).map((finger) => (
          <div
            key={finger}
            className="flex items-center gap-1.5 glass px-2.5 py-1 rounded-full"
          >
            <div
              className="w-3 h-3 rounded-full shadow-sm"
              style={{
                background: `linear-gradient(135deg, ${getFingerColor(
                  finger,
                )}, ${shade(getFingerColor(finger), 0.3)})`,
              }}
            />
            <span className="font-medium">{FINGER_LABELS[finger]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
