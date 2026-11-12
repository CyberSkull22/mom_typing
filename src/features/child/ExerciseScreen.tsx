import { useEffect, useEffectEvent } from 'react';
import Keyboard from '../../ui/Keyboard';
import { useTypingEngine } from '../../core/engine/useTypingEngine';
import {
  computeCombo,
  computeRecentAccuracy,
  lastKeystrokeWasError,
} from '../../core/engine/gameStats';
import { playCompletionSound, type AudioConfig } from '../../core/audio/typingSounds';
import type { AgeGroup, KeystrokeData, MascotConfig, SoundProfile } from '../../core/types';
import Mascot from '../gamification/Mascot';
import { selectMascotMood } from '../gamification/mascotLogic';
import { ConfettiBurst } from '../gamification/Celebrations';
import TypingText from './exercise/TypingText';
import LiveMetrics from './exercise/LiveMetrics';
import CompletionOverlay from './exercise/CompletionOverlay';
import { useKeystrokeSound, useLastPressed, useMascotMessage } from './exercise/useExerciseFeedback';

export interface ExerciseScreenProps {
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
  onComplete: (keystrokes: KeystrokeData[], elapsed: number, endedByFatigue?: boolean) => void;
}

/**
 * Un changement de texte remonte toute la session (moteur, clavier, mascotte) :
 * pas d'état résiduel d'un exercice à l'autre.
 */
export default function ExerciseScreen(props: ExerciseScreenProps) {
  return <ExerciseSession key={props.text} {...props} />;
}

function ExerciseSession({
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
  const engine = useTypingEngine(text, { autoStopOnFatigue });
  const { position, results, keystrokes, isComplete, endedByFatigue, metrics, elapsed, targetText, reset } =
    engine;

  const audio: AudioConfig = { enabled: soundEnabled, volume: soundVolume, soundProfile };

  // ── Statistiques de jeu dérivées ──
  const combo = computeCombo(keystrokes);
  const mascotMood = selectMascotMood({
    fatigueScore: metrics?.fatigueScore ?? 0,
    recentAccuracy: computeRecentAccuracy(keystrokes),
    combo,
    isComplete,
    justErrored: lastKeystrokeWasError(keystrokes),
  });

  // ── Retours (clavier, son, mascotte) ──
  const lastPressed = useLastPressed(keystrokes);
  useKeystrokeSound(keystrokes, audio);
  const mascotMessage = useMascotMessage(mascotMood, !clinicalMode);

  // ── Fin d'exercice : son + notification du parent, une seule fois par complétion ──
  const handleCompleted = useEffectEvent(() => {
    if (!endedByFatigue) playCompletionSound(audio);
    onComplete(keystrokes, elapsed, endedByFatigue);
  });
  useEffect(() => {
    if (isComplete) handleCompleted();
  }, [isComplete]);

  const isYoung = ageGroup === '4-7';
  const showMascot = !clinicalMode && mascotConfig;
  const showCelebrations = !clinicalMode && isComplete && !endedByFatigue;

  return (
    <div className="flex flex-col items-center min-h-screen bg-gradient-to-b from-indigo-950 to-purple-950 p-6">
      {showCelebrations && <ConfettiBurst active={true} count={50} />}

      <h1 className={`font-bold text-white mb-2 ${isYoung ? 'text-3xl' : 'text-2xl'}`}>{title}</h1>

      {metrics && (
        <LiveMetrics
          metrics={metrics}
          elapsed={elapsed}
          combo={combo}
          isYoung={isYoung}
          clinicalMode={clinicalMode}
        />
      )}

      {showMascot && (
        <div className="absolute top-20 right-6 hidden md:block">
          <Mascot config={mascotConfig} mood={mascotMood} size="medium" message={mascotMessage} />
        </div>
      )}

      <TypingText targetText={targetText} position={position} results={results} isYoung={isYoung} />

      <Keyboard
        activeKey={position < targetText.length ? targetText[position] : undefined}
        lastPressed={lastPressed}
        size={isYoung ? 'large' : 'compact'}
      />

      <CompletionOverlay
        isComplete={isComplete}
        endedByFatigue={endedByFatigue}
        clinicalMode={clinicalMode}
        isYoung={isYoung}
        metrics={metrics}
        elapsed={elapsed}
        stars={stars}
        onRestart={reset}
      />
    </div>
  );
}
