import { describe, it, expect } from 'vitest';
import { buildExerciseSession, isAdaptiveExercise } from '../index';
import { makeKeystroke } from '../../../test/helpers';

const finishedAt = new Date('2026-03-01T10:00:30.000Z');

function input(overrides = {}) {
  return {
    id: 's1',
    profileId: 'p1',
    exercise: { id: 'older-words-1' },
    keystrokes: [makeKeystroke({ timestamp: 0 }), makeKeystroke({ timestamp: 500 })],
    elapsed: 30_000,
    finishedAt,
    clinicalMode: false,
    ...overrides,
  };
}

describe('buildExerciseSession', () => {
  it('date le début de la session à (fin − durée)', () => {
    const { session } = buildExerciseSession(input());
    expect(session.startedAt.toISOString()).toBe('2026-03-01T10:00:00.000Z');
    expect(session.duration).toBe(30_000);
  });

  it('type "exercise" pour la banque statique, "rehab" pour une mission adaptative', () => {
    expect(buildExerciseSession(input()).session.type).toBe('exercise');
    expect(buildExerciseSession(input({ exercise: { id: 'adaptive-123' } })).session.type).toBe('rehab');
  });

  it('calcule métriques et étoiles à partir des frappes', () => {
    const { metrics, stars, session } = buildExerciseSession(input());
    expect(metrics.accuracy).toBe(100);
    expect(session.metrics).toBe(metrics);
    expect(session.stars).toBe(stars);
    expect(stars).toBeGreaterThanOrEqual(1);
  });

  it('ne donne aucune étoile en mode clinique', () => {
    expect(buildExerciseSession(input({ clinicalMode: true })).stars).toBe(0);
  });

  it('propage endedByFatigue', () => {
    expect(buildExerciseSession(input({ endedByFatigue: true })).session.endedByFatigue).toBe(true);
  });
});

describe('isAdaptiveExercise', () => {
  it('reconnaît le préfixe adaptive-', () => {
    expect(isAdaptiveExercise('adaptive-1')).toBe(true);
    expect(isAdaptiveExercise('young-homerow-1')).toBe(false);
  });
});
