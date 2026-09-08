import { describe, it, expect } from 'vitest';
import {
  calculateWPM,
  calculateLPM,
  calculateAccuracy,
  classifyErrors,
  detectFatigue,
  identifyWeakKeys,
  computeSessionMetrics,
} from '../index';
import type { KeystrokeData } from '../../types';

function makeKeystroke(
  overrides: Partial<KeystrokeData> = {},
): KeystrokeData {
  return {
    key: 'f',
    expectedKey: 'f',
    finger: 'left-index',
    timestamp: Date.now(),
    correct: true,
    reactionTime: 300,
    ...overrides,
  };
}

describe('calculateWPM', () => {
  it('returns 0 for 0 duration', () => {
    expect(calculateWPM(50, 0)).toBe(0);
  });

  it('calculates correctly for 1 minute', () => {
    // 25 correct chars / 5 chars per word = 5 WPM in 1 minute
    expect(calculateWPM(25, 60_000)).toBe(5);
  });

  it('calculates correctly for 30 seconds', () => {
    // 25 correct chars in 30s = 10 WPM
    expect(calculateWPM(25, 30_000)).toBe(10);
  });
});

describe('calculateLPM', () => {
  it('returns letters per minute', () => {
    expect(calculateLPM(30, 60_000)).toBe(30);
  });
});

describe('calculateAccuracy', () => {
  it('returns 100 for no keystrokes', () => {
    expect(calculateAccuracy(0, 0)).toBe(100);
  });

  it('calculates correctly', () => {
    expect(calculateAccuracy(8, 10)).toBe(80);
  });

  it('returns 100 for all correct', () => {
    expect(calculateAccuracy(10, 10)).toBe(100);
  });
});

describe('classifyErrors', () => {
  it('detects substitutions', () => {
    const keystrokes = [
      makeKeystroke({ key: 'g', expectedKey: 'f', correct: false }),
    ];
    const errors = classifyErrors(keystrokes);
    expect(errors.substitution).toBe(1);
  });

  it('detects inversions', () => {
    const keystrokes = [
      makeKeystroke({ key: 'j', expectedKey: 'f', correct: false }),
      makeKeystroke({ key: 'f', expectedKey: 'j', correct: false }),
    ];
    const errors = classifyErrors(keystrokes);
    expect(errors.inversion).toBe(1);
  });

  it('counts no errors for all correct', () => {
    const keystrokes = [
      makeKeystroke({ correct: true }),
      makeKeystroke({ correct: true }),
    ];
    const errors = classifyErrors(keystrokes);
    expect(errors.substitution).toBe(0);
    expect(errors.inversion).toBe(0);
  });
});

describe('detectFatigue', () => {
  it('returns 0 for few keystrokes', () => {
    const keystrokes = Array.from({ length: 5 }, () => makeKeystroke());
    expect(detectFatigue(keystrokes)).toBe(0);
  });

  it('detects fatigue when accuracy drops and RT increases', () => {
    const early = Array.from({ length: 15 }, () =>
      makeKeystroke({ correct: true, reactionTime: 200 }),
    );
    const late = Array.from({ length: 15 }, () =>
      makeKeystroke({ correct: false, reactionTime: 600 }),
    );
    const score = detectFatigue([...early, ...late]);
    expect(score).toBeGreaterThan(30);
  });
});

describe('identifyWeakKeys', () => {
  it('identifies keys with high error rate', () => {
    const keystrokes = [
      makeKeystroke({ expectedKey: 'e', correct: false }),
      makeKeystroke({ expectedKey: 'e', correct: false }),
      makeKeystroke({ expectedKey: 'e', correct: false }),
      makeKeystroke({ expectedKey: 'e', correct: true }),
      makeKeystroke({ expectedKey: 'f', correct: true }),
      makeKeystroke({ expectedKey: 'f', correct: true }),
      makeKeystroke({ expectedKey: 'f', correct: true }),
    ];
    const weak = identifyWeakKeys(keystrokes);
    expect(weak).toContain('e');
    expect(weak).not.toContain('f');
  });
});

describe('computeSessionMetrics', () => {
  it('computes full metrics', () => {
    const keystrokes = Array.from({ length: 20 }, (_, i) =>
      makeKeystroke({
        correct: i < 16, // 80% accuracy
        reactionTime: 250 + i * 10,
      }),
    );
    const metrics = computeSessionMetrics(keystrokes, 60_000);
    expect(metrics.accuracy).toBe(80);
    expect(metrics.totalKeystrokes).toBe(20);
    expect(metrics.correctKeystrokes).toBe(16);
    expect(metrics.wpm).toBeGreaterThan(0);
    expect(metrics.lpm).toBeGreaterThan(0);
  });
});
