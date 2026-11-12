import { useEffect, useEffectEvent, useState } from 'react';
import type { KeystrokeData, MascotMood } from '../../../core/types';
import {
  playCorrectSound,
  playErrorSound,
  type AudioConfig,
} from '../../../core/audio/typingSounds';
import { pickMessage } from '../../gamification/mascotLogic';

const LAST_PRESSED_MS = 300;
const MESSAGE_MOODS: readonly MascotMood[] = ['cheer', 'celebrate', 'encourage'];

/** Dernière touche pressée (pour le clavier visuel), remise à `null` après 300 ms. */
export function useLastPressed(keystrokes: KeystrokeData[]) {
  const count = keystrokes.length;
  const [seenCount, setSeenCount] = useState(0);
  const [lastPressed, setLastPressed] = useState<{ key: string; correct: boolean } | null>(null);

  // Ajusté pendant le rendu quand une nouvelle frappe arrive (pas d'effet synchrone)
  if (count !== seenCount) {
    setSeenCount(count);
    const last = keystrokes[count - 1];
    setLastPressed(last ? { key: last.key, correct: last.correct } : null);
  }

  useEffect(() => {
    if (!lastPressed) return;
    const timer = setTimeout(() => setLastPressed(null), LAST_PRESSED_MS);
    return () => clearTimeout(timer);
  }, [lastPressed]);

  return lastPressed;
}

/** Son de réussite / d'erreur à chaque nouvelle frappe. */
export function useKeystrokeSound(keystrokes: KeystrokeData[], audio: AudioConfig) {
  const play = useEffectEvent((correct: boolean) =>
    correct ? playCorrectSound(audio) : playErrorSound(audio),
  );
  const count = keystrokes.length;
  const lastCorrect = count > 0 ? keystrokes[count - 1].correct : null;

  useEffect(() => {
    if (lastCorrect !== null) play(lastCorrect);
  }, [count, lastCorrect]);
}

/** Nouveau message de mascotte à chaque changement d'humeur « marquant » (jamais en mode clinique). */
export function useMascotMessage(mood: MascotMood, enabled: boolean): string | undefined {
  const [state, setState] = useState<{ mood: MascotMood; message?: string }>({
    mood,
    message: undefined,
  });

  if (state.mood !== mood) {
    const message = enabled && MESSAGE_MOODS.includes(mood) ? pickMessage(mood) : undefined;
    setState({ mood, message: message ?? state.message });
  }

  return state.message;
}
