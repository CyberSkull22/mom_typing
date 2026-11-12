import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import {
  createTypingState,
  pressBackspace,
  pressCharacter,
  releaseKey,
  tickElapsed,
  type TypingEngineInternal,
  type TypingEngineState,
} from './typingState';

export type { TypingEngineState } from './typingState';

export interface TypingEngineOptions {
  autoStopOnFatigue?: boolean;
  /** Appelé une fois, quand la session s'arrête à cause de la fatigue. */
  onFatigueStop?: () => void;
}

const TICK_MS = 200;

/** Ne garde que la partie publique de l'état interne. */
function toPublicState(s: TypingEngineInternal): TypingEngineState {
  return {
    targetText: s.targetText,
    position: s.position,
    keystrokes: s.keystrokes,
    results: s.results,
    isActive: s.isActive,
    isComplete: s.isComplete,
    endedByFatigue: s.endedByFatigue,
    metrics: s.metrics,
    startTime: s.startTime,
    elapsed: s.elapsed,
  };
}

/**
 * Hook mince au-dessus de l'état pur de `typingState.ts` : il ne fait que brancher
 * le clavier, l'horloge et le changement de texte.
 */
export function useTypingEngine(targetText: string, options?: TypingEngineOptions) {
  const [state, setState] = useState<TypingEngineInternal>(() =>
    createTypingState(targetText, Date.now()),
  );

  // Nouveau texte → nouvel état (ajustement pendant le rendu, cf. doc React « You Might Not Need an Effect »).
  // Préférer remonter le composant avec `key={texte}` : ici l'horloge n'est pas lisible (rendu pur).
  if (state.targetText !== targetText) {
    setState(createTypingState(targetText, null));
  }

  const autoStop = options?.autoStopOnFatigue ?? false;

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat) return; // une touche maintenue ne doit pas compter comme plusieurs frappes
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key.length > 1 && event.key !== 'Backspace') return;

    const now = Date.now();
    setState((prev) =>
      event.key === 'Backspace'
        ? pressBackspace(prev, now)
        : pressCharacter(prev, { key: event.key, code: event.code }, now, autoStop),
    );
  });

  const onKeyUp = useEffectEvent((event: KeyboardEvent) => {
    const now = Date.now();
    setState((prev) => releaseKey(prev, event.code, now));
  });

  useEffect(() => {
    const down = (e: KeyboardEvent) => onKeyDown(e);
    const up = (e: KeyboardEvent) => onKeyUp(e);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // Chronomètre
  const ticking = state.isActive && !state.isComplete;
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => setState((prev) => tickElapsed(prev, Date.now())), TICK_MS);
    return () => clearInterval(id);
  }, [ticking]);

  // Notification d'arrêt pour fatigue (effet de bord : hors du réducteur)
  const notifyFatigueStop = useEffectEvent(() => options?.onFatigueStop?.());
  useEffect(() => {
    if (state.endedByFatigue) notifyFatigueStop();
  }, [state.endedByFatigue]);

  const reset = useCallback(() => {
    setState((prev) => createTypingState(prev.targetText, Date.now()));
  }, []);

  return { ...toPublicState(state), reset };
}
