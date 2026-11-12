import type { KeystrokeData, SessionMetrics } from '../types';
import { getFingerForKey } from './keyboardMap';
import { computeSessionMetrics } from '../metrics';

/**
 * État pur du moteur de frappe. Aucune dépendance à React ni à l'horloge :
 * le temps est toujours passé en paramètre (`now`, en ms).
 */

export const FATIGUE_STOP_THRESHOLD = 70;

export interface TypingEngineState {
  /** The text the user must type */
  targetText: string;
  /** Current position in the target text (= results.length) */
  position: number;
  /** All keystrokes recorded (corrections included) */
  keystrokes: KeystrokeData[];
  /** Per-character outcome for the characters currently typed (shrinks on Backspace) */
  results: boolean[];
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

interface PendingKeyDown {
  timestamp: number;
  index: number;
}

/** État interne : l'état public + ce qu'il faut pour mesurer délais et durées d'appui. */
export interface TypingEngineInternal extends TypingEngineState {
  /**
   * Moment où le dernier caractère attendu a été affiché (base du temps de réaction).
   * `null` = inconnu (état recréé pendant un rendu) : la première frappe a alors un temps de réaction de 0.
   */
  shownAt: number | null;
  /** Touches enfoncées dont on attend le relâchement, indexées par `KeyboardEvent.code` */
  pendingKeyDowns: Record<string, PendingKeyDown>;
}

export function createTypingState(targetText: string, shownAt: number | null): TypingEngineInternal {
  return {
    targetText,
    position: 0,
    keystrokes: [],
    results: [],
    isActive: false,
    isComplete: false,
    endedByFatigue: false,
    metrics: null,
    startTime: null,
    elapsed: 0,
    shownAt,
    pendingKeyDowns: {},
  };
}

export function pressBackspace(state: TypingEngineInternal, now: number): TypingEngineInternal {
  if (state.isComplete || state.position <= 0) return state;
  const results = state.results.slice(0, -1);
  return {
    ...state,
    results,
    position: results.length,
    isActive: true,
    startTime: state.startTime ?? now,
  };
}

export interface CharacterPress {
  key: string;
  code: string;
}

export function pressCharacter(
  state: TypingEngineInternal,
  press: CharacterPress,
  now: number,
  autoStopOnFatigue = false,
): TypingEngineInternal {
  if (state.isComplete) return state;

  const startTime = state.startTime ?? now;
  const expectedKey = state.targetText[state.position];
  const correct = press.key === expectedKey;

  const keystroke: KeystrokeData = {
    key: press.key,
    expectedKey,
    finger: getFingerForKey(expectedKey),
    timestamp: now,
    correct,
    reactionTime: state.shownAt === null ? 0 : now - state.shownAt,
  };

  const keystrokes = [...state.keystrokes, keystroke];
  const results = [...state.results, correct];
  const elapsed = now - startTime;
  const metrics = computeSessionMetrics(keystrokes, elapsed);

  const reachedEnd = results.length >= state.targetText.length;
  const stoppedByFatigue = autoStopOnFatigue && metrics.fatigueScore >= FATIGUE_STOP_THRESHOLD;

  return {
    ...state,
    keystrokes,
    results,
    position: results.length,
    isActive: true,
    isComplete: reachedEnd || stoppedByFatigue,
    endedByFatigue: stoppedByFatigue,
    metrics,
    startTime,
    elapsed,
    shownAt: now,
    pendingKeyDowns: {
      ...state.pendingKeyDowns,
      [press.code]: { timestamp: now, index: keystrokes.length - 1 },
    },
  };
}

/** Enregistre la durée d'appui (keydown → keyup) sur la frappe correspondante. */
export function releaseKey(
  state: TypingEngineInternal,
  code: string,
  now: number,
): TypingEngineInternal {
  const pending = state.pendingKeyDowns[code];
  if (!pending) return state;

  const pendingKeyDowns = { ...state.pendingKeyDowns };
  delete pendingKeyDowns[code];
  if (pending.index >= state.keystrokes.length) return { ...state, pendingKeyDowns };

  const keystrokes = [...state.keystrokes];
  keystrokes[pending.index] = {
    ...keystrokes[pending.index],
    pressDuration: now - pending.timestamp,
  };
  return { ...state, keystrokes, pendingKeyDowns };
}

export function tickElapsed(state: TypingEngineInternal, now: number): TypingEngineInternal {
  if (!state.isActive || state.isComplete || state.startTime === null) return state;
  return { ...state, elapsed: now - state.startTime };
}
