import { describe, it, expect } from 'vitest';
import { selectMascotMood, pickMessage, MASCOT_MESSAGES } from '../mascotLogic';

const base = { fatigueScore: 0, recentAccuracy: 50, combo: 0, isComplete: false, justErrored: false };

describe('selectMascotMood (ordre de priorité)', () => {
  it('fête la fin d’exercice avant tout', () => {
    expect(selectMascotMood({ ...base, isComplete: true, fatigueScore: 90, justErrored: true })).toBe('celebrate');
  });
  it('le repos passe avant le combo', () => {
    expect(selectMascotMood({ ...base, fatigueScore: 70, combo: 20 })).toBe('sleepy');
  });
  it('un gros combo passe avant une erreur isolée', () => {
    expect(selectMascotMood({ ...base, combo: 10, justErrored: true })).toBe('cheer');
  });
  it('encourage après une erreur', () => {
    expect(selectMascotMood({ ...base, justErrored: true })).toBe('encourage');
  });
  it('est contente avec ≥90% de précision récente', () => {
    expect(selectMascotMood({ ...base, recentAccuracy: 90 })).toBe('happy');
  });
  it('reste neutre sinon', () => {
    expect(selectMascotMood(base)).toBe('idle');
  });
});

describe('pickMessage', () => {
  it('n’a pas de message en humeur neutre', () => {
    expect(pickMessage('idle')).toBeUndefined();
  });
  it('tire un message de la réserve de l’humeur', () => {
    expect(MASCOT_MESSAGES.cheer).toContain(pickMessage('cheer'));
  });
});
