import { describe, it, expect } from 'vitest';
import {
  createTypingState,
  pressBackspace,
  pressCharacter,
  releaseKey,
  tickElapsed,
} from '../typingState';

const press = (key: string) => ({ key, code: `Key${key.toUpperCase()}` });

describe('createTypingState', () => {
  it('démarre vide, inactif, avec le texte cible', () => {
    const s = createTypingState('abc', 1000);
    expect(s).toMatchObject({
      targetText: 'abc',
      position: 0,
      results: [],
      keystrokes: [],
      isActive: false,
      isComplete: false,
      metrics: null,
    });
  });
});

describe('pressCharacter', () => {
  it('enregistre une frappe correcte et avance', () => {
    const s = pressCharacter(createTypingState('abc', 0), press('a'), 400);
    expect(s.position).toBe(1);
    expect(s.results).toEqual([true]);
    expect(s.keystrokes[0]).toMatchObject({ key: 'a', expectedKey: 'a', correct: true, reactionTime: 400 });
    expect(s.isActive).toBe(true);
  });

  it('enregistre une erreur et avance quand même', () => {
    const s = pressCharacter(createTypingState('abc', 0), press('x'), 100);
    expect(s.results).toEqual([false]);
    expect(s.keystrokes[0].correct).toBe(false);
    expect(s.position).toBe(1);
  });

  it('mesure le temps de réaction depuis la frappe précédente', () => {
    let s = createTypingState('abc', 0);
    s = pressCharacter(s, press('a'), 500);
    s = pressCharacter(s, press('b'), 800);
    expect(s.keystrokes.map((k) => k.reactionTime)).toEqual([500, 300]);
  });

  it('se termine à la fin du texte et ignore les frappes suivantes', () => {
    let s = createTypingState('ab', 0);
    s = pressCharacter(s, press('a'), 100);
    s = pressCharacter(s, press('b'), 200);
    expect(s.isComplete).toBe(true);
    expect(s.metrics?.accuracy).toBe(100);
    expect(pressCharacter(s, press('x'), 300)).toBe(s);
  });

  it('chronomètre depuis la première frappe', () => {
    let s = createTypingState('abc', 0);
    s = pressCharacter(s, press('a'), 1000);
    s = pressCharacter(s, press('b'), 1600);
    expect(s.startTime).toBe(1000);
    expect(s.elapsed).toBe(600);
  });
});

describe('pressBackspace', () => {
  it('ne fait rien au début du texte', () => {
    const s = createTypingState('abc', 0);
    expect(pressBackspace(s, 10)).toBe(s);
  });

  it('recule d’un caractère et garde `results` aligné sur la position', () => {
    let s = createTypingState('abc', 0);
    s = pressCharacter(s, press('x'), 100); // erreur
    s = pressBackspace(s, 200);
    expect(s.position).toBe(0);
    expect(s.results).toEqual([]);
    s = pressCharacter(s, press('a'), 300); // correction
    expect(s.results).toEqual([true]);
    expect(s.position).toBe(1);
  });

  it('conserve les frappes d’origine (la correction ne gomme pas l’erreur dans les métriques)', () => {
    let s = createTypingState('abc', 0);
    s = pressCharacter(s, press('x'), 100);
    s = pressBackspace(s, 200);
    s = pressCharacter(s, press('a'), 300);
    expect(s.keystrokes.map((k) => k.correct)).toEqual([false, true]);
    expect(s.metrics?.accuracy).toBe(50);
  });
});

describe('releaseKey', () => {
  it('renseigne la durée d’appui de la bonne frappe', () => {
    let s = createTypingState('ab', 0);
    s = pressCharacter(s, press('a'), 100);
    s = releaseKey(s, 'KeyA', 160);
    expect(s.keystrokes[0].pressDuration).toBe(60);
    expect(s.pendingKeyDowns).toEqual({});
  });

  it('ignore une touche relâchée sans frappe associée', () => {
    const s = createTypingState('ab', 0);
    expect(releaseKey(s, 'ShiftLeft', 50)).toBe(s);
  });
});

describe('tickElapsed', () => {
  it('ne bouge pas tant que la session n’a pas démarré', () => {
    const s = createTypingState('ab', 0);
    expect(tickElapsed(s, 5000)).toBe(s);
  });

  it('met à jour le temps écoulé d’une session active', () => {
    const s = pressCharacter(createTypingState('abc', 0), press('a'), 1000);
    expect(tickElapsed(s, 4000).elapsed).toBe(3000);
  });
});

describe('arrêt automatique sur fatigue', () => {
  it('n’interrompt jamais la session si l’option est désactivée', () => {
    let s = createTypingState('a'.repeat(40), 0);
    for (let i = 0; i < 40; i++) s = pressCharacter(s, press(i < 10 ? 'a' : 'x'), 100 + i * 100 + (i >= 10 ? i * 400 : 0), false);
    expect(s.endedByFatigue).toBe(false);
  });

  it('interrompt la session quand la fatigue dépasse le seuil', () => {
    let s = createTypingState('a'.repeat(40), 0);
    // 10 frappes justes et rapides, puis des erreurs de plus en plus lentes
    let t = 0;
    for (let i = 0; i < 40 && !s.isComplete; i++) {
      t += i < 10 ? 200 : 1500;
      s = pressCharacter(s, press(i < 10 ? 'a' : 'x'), t, true);
    }
    expect(s.endedByFatigue).toBe(true);
    expect(s.isComplete).toBe(true);
    expect(s.keystrokes.length).toBeLessThan(40);
  });
});
