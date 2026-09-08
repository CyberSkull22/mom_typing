import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeystrokeData, SessionMetrics } from '../types';
import { getFingerForKey } from './keyboardMap';
import { computeSessionMetrics } from '../metrics';

export interface TypingEngineOptions {
  autoStopOnFatigue?: boolean;
  onFatigueStop?: () => void;
}

export interface TypingEngineState {
  /** The text the user must type */
  targetText: string;
  /** Current position in the target text */
  position: number;
  /** All keystrokes recorded */
  keystrokes: KeystrokeData[];
  /** Whether the session is active */
  isActive: boolean;
  /** Whether the session is complete */
  isComplete: boolean;
  /** Whether session ended due to fatigue */
  endedByFatigue: boolean;
  /** Live metrics (updated after each keystroke) */
  metrics: SessionMetrics | null;
  /** Session start timestamp */
  startTime: number | null;
  /** Elapsed time in ms */
  elapsed: number;
}

const INITIAL_STATE: TypingEngineState = {
  targetText: '',
  position: 0,
  keystrokes: [],
  isActive: false,
  isComplete: false,
  endedByFatigue: false,
  metrics: null,
  startTime: null,
  elapsed: 0,
};

export function useTypingEngine(targetText: string, options?: TypingEngineOptions) {
  const [state, setState] = useState<TypingEngineState>({
    ...INITIAL_STATE,
    targetText,
  });

  const lastCharShownAt = useRef<number>(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingKeyDowns = useRef<Map<string, { timestamp: number; index: number }>>(new Map());

  // Update target text when it changes
  useEffect(() => {
    setState({ ...INITIAL_STATE, targetText });
  }, [targetText]);

  // Timer for elapsed time
  useEffect(() => {
    if (state.isActive && !state.isComplete) {
      timerRef.current = setInterval(() => {
        setState((prev) => ({
          ...prev,
          elapsed: prev.startTime ? Date.now() - prev.startTime : 0,
        }));
      }, 200);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [state.isActive, state.isComplete]);

  const handleKeyPress = useCallback(
    (event: KeyboardEvent) => {
      // Ignore modifier keys, function keys, etc.
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      if (event.key.length > 1 && event.key !== 'Backspace') return;

      setState((prev) => {
        if (prev.isComplete) return prev;

        const now = Date.now();

        // Start session on first keystroke
        const startTime = prev.startTime ?? now;
        const isActive = true;

        // Handle backspace — just go back one position, no keystroke recorded
        if (event.key === 'Backspace') {
          if (prev.position <= 0) return prev;
          return {
            ...prev,
            position: prev.position - 1,
            isActive,
            startTime,
          };
        }

        const expectedKey = prev.targetText[prev.position];
        const typedKey = event.key;
        const correct = typedKey === expectedKey;
        const reactionTime = now - lastCharShownAt.current;

        const keystroke: KeystrokeData = {
          key: typedKey,
          expectedKey,
          finger: getFingerForKey(expectedKey),
          timestamp: now,
          correct,
          reactionTime,
        };

        const newKeystrokes = [...prev.keystrokes, keystroke];
        const keystrokeIndex = newKeystrokes.length - 1;
        const newPosition = prev.position + 1;
        const isComplete = newPosition >= prev.targetText.length;
        const elapsed = now - startTime;

        // Track keydown timestamp for pressDuration calculation
        pendingKeyDowns.current.set(typedKey, { timestamp: now, index: keystrokeIndex });

        // Update when next char was shown
        lastCharShownAt.current = now;

        const metrics = computeSessionMetrics(newKeystrokes, elapsed);

        // Auto-stop on fatigue
        const fatigueTriggered =
          options?.autoStopOnFatigue &&
          metrics.fatigueScore >= 70 &&
          !prev.endedByFatigue;

        if (fatigueTriggered) {
          options?.onFatigueStop?.();
        }

        return {
          ...prev,
          position: newPosition,
          keystrokes: newKeystrokes,
          isActive,
          isComplete: isComplete || !!fatigueTriggered,
          endedByFatigue: !!fatigueTriggered,
          metrics,
          startTime,
          elapsed,
        };
      });
    },
    [],
  );

  // Handle keyup — calculate pressDuration
  const handleKeyUp = useCallback((event: KeyboardEvent) => {
    const pending = pendingKeyDowns.current.get(event.key);
    if (!pending) return;

    const pressDuration = Date.now() - pending.timestamp;
    pendingKeyDowns.current.delete(event.key);

    setState((prev) => {
      if (pending.index >= prev.keystrokes.length) return prev;
      const updated = [...prev.keystrokes];
      updated[pending.index] = { ...updated[pending.index], pressDuration };
      return { ...prev, keystrokes: updated };
    });
  }, []);

  // Attach keyboard listeners
  useEffect(() => {
    window.addEventListener('keydown', handleKeyPress);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyPress, handleKeyUp]);

  const reset = useCallback(() => {
    lastCharShownAt.current = Date.now();
    setState({ ...INITIAL_STATE, targetText: state.targetText });
  }, [state.targetText]);

  return { ...state, reset };
}
