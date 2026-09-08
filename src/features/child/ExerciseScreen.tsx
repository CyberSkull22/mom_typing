import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTypingEngine } from '../../core/engine/useTypingEngine';
import Keyboard from '../../ui/Keyboard';
import { playCorrectSound, playErrorSound, playCompletionSound } from '../../core/audio/typingSounds';
import type { AudioConfig } from '../../core/audio/typingSounds';
import type { AgeGroup, SoundProfile, MascotConfig, MascotMood } from '../../core/types';
import Mascot, { selectMascotMood, pickMessage } from '../gamification/Mascot';
import { ConfettiBurst, StarBurst } from '../gamification/Celebrations';

interface ExerciseScreenProps {
  text: string;
  title: string;
  ageGroup: AgeGroup;
  clinicalMode?: boolean;
  autoStopOnFatigue?: boolean;
  soundEnabled?: boolean;
  soundVolume?: number;
  soundProfile?: SoundProfile;
  mascotConfig?: MascotConfig;
  stars?: 0 | 1 | 2 | 3; // passed in after session completion for celebration
  onComplete: (keystrokes: typeof engine.keystrokes, elapsed: number, endedByFatigue?: boolean) => void;
}

// Forward ref to engine — declared at module level for the type reference
let engine: ReturnType<typeof useTypingEngine>;

export default function ExerciseScreen({
  text,
  title,
  ageGroup,
  clinicalMode = false,
  autoStopOnFatigue = false,
  soundEnabled = true,
  soundVolume = 0.5,
  soundProfile = 'standard',
  mascotConfig,
  stars,
  onComplete,
}: ExerciseScreenProps) {
  const [fatigueStop, setFatigueStop] = useState(false);

  const audioConfig: AudioConfig = {
    enabled: soundEnabled,
    volume: soundVolume,
    soundProfile,
  };

  engine = useTypingEngine(text, {
    autoStopOnFatigue,
    onFatigueStop: () => setFatigueStop(true),
  });
  const {
    position,
    keystrokes,
    isComplete,
    metrics,
    elapsed,
    targetText,
    reset,
  } = engine;

  const [lastPressed, setLastPressed] = useState<{
    key: string;
    correct: boolean;
  } | null>(null);

  // Combo counter: consecutive correct keystrokes (resets on error)
  const combo = useMemo(() => {
    let c = 0;
    for (let i = keystrokes.length - 1; i >= 0; i--) {
      if (keystrokes[i].correct) c++;
      else break;
    }
    return c;
  }, [keystrokes.length]);

  // Recent accuracy over last 10 keystrokes
  const recentAccuracy = useMemo(() => {
    const recent = keystrokes.slice(-10);
    if (recent.length === 0) return 100;
    return (recent.filter((k) => k.correct).length / recent.length) * 100;
  }, [keystrokes.length]);

  const justErrored =
    keystrokes.length > 0 && !keystrokes[keystrokes.length - 1].correct;

  // Mascot mood derived from game state
  const [mascotMessage, setMascotMessage] = useState<string | undefined>(undefined);
  const mascotMood: MascotMood = selectMascotMood({
    fatigueScore: metrics?.fatigueScore ?? 0,
    recentAccuracy,
    combo,
    isComplete,
    justErrored,
  });

  // Trigger a new message when mood changes to something noteworthy
  useEffect(() => {
    if (clinicalMode) return;
    if (mascotMood === 'cheer' || mascotMood === 'celebrate' || mascotMood === 'encourage') {
      const msg = pickMessage(mascotMood);
      if (msg) setMascotMessage(msg);
    }
  }, [mascotMood, clinicalMode]);

  // Track last keystroke for keyboard + audio feedback
  useEffect(() => {
    if (keystrokes.length === 0) return;
    const last = keystrokes[keystrokes.length - 1];
    setLastPressed({ key: last.key, correct: last.correct });

    // Audio feedback
    if (last.correct) {
      playCorrectSound(audioConfig);
    } else {
      playErrorSound(audioConfig);
    }

    const timer = setTimeout(() => setLastPressed(null), 300);
    return () => clearTimeout(timer);
  }, [keystrokes.length]);

  // Notify parent when complete
  useEffect(() => {
    if (isComplete) {
      if (!engine.endedByFatigue) {
        playCompletionSound(audioConfig);
      }
      onComplete(keystrokes, elapsed, engine.endedByFatigue);
    }
  }, [isComplete]);

  const isYoung = ageGroup === '4-7';
  const showMascot = !clinicalMode && mascotConfig;
  const showCelebrations = !clinicalMode && isComplete && !engine.endedByFatigue;

  return (
    <div className="flex flex-col items-center min-h-screen bg-gradient-to-b from-indigo-950 to-purple-950 p-6">
      {/* Confetti burst on completion (non-clinical only) */}
      {showCelebrations && <ConfettiBurst active={true} count={50} />}

      {/* Title */}
      <h1 className={`font-bold text-white mb-2 ${isYoung ? 'text-3xl' : 'text-2xl'}`}>
        {title}
      </h1>

      {/* Live metrics — hidden in clinical mode except accuracy */}
      {metrics && (
        <div className="flex gap-6 mb-6 text-white/70 text-sm">
          {!clinicalMode && (
            <span>
              {isYoung ? `${metrics.lpm} lettres/min` : `${metrics.wpm} WPM`}
            </span>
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
      )}

      {/* Mascot (top-right corner) */}
      {showMascot && (
        <div className="absolute top-20 right-6 hidden md:block">
          <Mascot
            config={mascotConfig!}
            mood={mascotMood}
            size="medium"
            message={mascotMessage}
          />
        </div>
      )}

      {/* Text display */}
      <div
        className={`
          bg-white/10 backdrop-blur rounded-2xl p-6 mb-8 max-w-2xl w-full
          ${isYoung ? 'text-4xl tracking-widest' : 'text-2xl tracking-wide'}
          font-mono leading-relaxed text-center
        `}
      >
        {targetText.split('').map((char, i) => {
          let color = 'text-white/30'; // not yet typed
          if (i < position) {
            const wasCorrect = i < keystrokes.length && keystrokes[i]?.correct;
            color = wasCorrect ? 'text-green-400' : 'text-red-400';
          } else if (i === position) {
            color = 'text-white';
          }

          return (
            <span key={i} className={`${color} relative`}>
              {i === position && (
                <motion.span
                  className="absolute -bottom-1 left-0 right-0 h-1 bg-yellow-400 rounded"
                  layoutId="cursor"
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ repeat: Infinity, duration: 1 }}
                />
              )}
              {char === ' ' ? '\u00A0' : char}
            </span>
          );
        })}
      </div>

      {/* Keyboard */}
      <Keyboard
        activeKey={position < targetText.length ? targetText[position] : undefined}
        lastPressed={lastPressed}
        size={isYoung ? 'large' : 'compact'}
      />

      {/* Completion overlay */}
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
              {engine.endedByFatigue ? (
                <>
                  <div className="text-6xl mb-4">😊</div>
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">
                    Tes doigts ont bien travaillé !
                  </h2>
                  <p className="text-gray-600 mb-6">
                    On va faire une petite pause pour que tes mains se reposent.
                  </p>
                </>
              ) : clinicalMode ? (
                <>
                  <div className="text-6xl mb-4">✅</div>
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">
                    Exercice terminé
                  </h2>
                  {metrics && (
                    <div className="space-y-1 text-gray-600 mb-6">
                      <p>Précision : {metrics.accuracy}%</p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* Star burst */}
                  {stars !== undefined && (
                    <div className="mb-4">
                      <StarBurst stars={stars} />
                    </div>
                  )}
                  <h2 className="text-3xl font-bold text-gray-800 mb-2">
                    Bravo !
                  </h2>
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
              )}
              <div className="flex gap-3 justify-center">
                <button
                  onClick={reset}
                  className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition"
                >
                  {engine.endedByFatigue ? "D'accord !" : 'Recommencer'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
