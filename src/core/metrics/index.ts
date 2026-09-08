import type { KeystrokeData, ErrorType, SessionMetrics } from '../types';

const WORD_LENGTH = 5; // standard: 1 word = 5 characters

export function calculateWPM(
  correctChars: number,
  durationMs: number,
): number {
  if (durationMs <= 0) return 0;
  const minutes = durationMs / 60_000;
  return Math.round((correctChars / WORD_LENGTH) / minutes);
}

export function calculateLPM(
  correctChars: number,
  durationMs: number,
): number {
  if (durationMs <= 0) return 0;
  const minutes = durationMs / 60_000;
  return Math.round(correctChars / minutes);
}

export function calculateAccuracy(
  correct: number,
  total: number,
): number {
  if (total === 0) return 100;
  return Math.round((correct / total) * 100);
}

export function classifyErrors(keystrokes: KeystrokeData[]): Record<ErrorType, number> {
  const errors: Record<ErrorType, number> = {
    substitution: 0,
    omission: 0,
    insertion: 0,
    inversion: 0,
  };

  for (let i = 0; i < keystrokes.length; i++) {
    const ks = keystrokes[i];
    if (ks.correct) continue;

    // Check for inversion: adjacent keys are swapped
    if (i < keystrokes.length - 1) {
      const next = keystrokes[i + 1];
      if (ks.key === next.expectedKey && next.key === ks.expectedKey) {
        errors.inversion++;
        continue;
      }
    }

    // Substitution: wrong key pressed
    if (ks.key !== '' && ks.expectedKey !== '') {
      errors.substitution++;
    }
  }

  return errors;
}

/**
 * Detect fatigue by comparing recent performance to earlier performance.
 * Uses a sliding window approach on the keystroke array.
 * Returns 0-100 (0 = fresh, 100 = very fatigued).
 */
export function detectFatigue(keystrokes: KeystrokeData[]): number {
  if (keystrokes.length < 20) return 0;

  const windowSize = Math.min(10, Math.floor(keystrokes.length / 3));
  const earlyWindow = keystrokes.slice(0, windowSize);
  const recentWindow = keystrokes.slice(-windowSize);

  const earlyAccuracy = earlyWindow.filter((k) => k.correct).length / windowSize;
  const recentAccuracy = recentWindow.filter((k) => k.correct).length / windowSize;

  const earlyAvgRT =
    earlyWindow.reduce((sum, k) => sum + k.reactionTime, 0) / windowSize;
  const recentAvgRT =
    recentWindow.reduce((sum, k) => sum + k.reactionTime, 0) / windowSize;

  // Fatigue indicators: accuracy drops AND reaction time increases
  const accuracyDrop = Math.max(0, earlyAccuracy - recentAccuracy);
  const rtIncrease = earlyAvgRT > 0 ? Math.max(0, (recentAvgRT - earlyAvgRT) / earlyAvgRT) : 0;

  // Weighted score: accuracy counts more
  const score = Math.min(100, Math.round((accuracyDrop * 60 + rtIncrease * 40) * 100));
  return score;
}

/**
 * Identify weak keys: keys with error rate above threshold.
 */
export function identifyWeakKeys(
  keystrokes: KeystrokeData[],
  threshold = 0.3,
): string[] {
  const keyStats = new Map<string, { correct: number; total: number }>();

  for (const ks of keystrokes) {
    const key = ks.expectedKey.toLowerCase();
    if (!key || key === ' ') continue;

    const stats = keyStats.get(key) ?? { correct: 0, total: 0 };
    stats.total++;
    if (ks.correct) stats.correct++;
    keyStats.set(key, stats);
  }

  const weakKeys: string[] = [];
  for (const [key, stats] of keyStats) {
    if (stats.total >= 3) {
      const errorRate = 1 - stats.correct / stats.total;
      if (errorRate >= threshold) {
        weakKeys.push(key);
      }
    }
  }

  return weakKeys.sort();
}

/**
 * Average key press duration (keydown→keyup) in ms.
 * Longer/more variable durations indicate poorer fine motor control.
 */
export function calculateAveragePressDuration(keystrokes: KeystrokeData[]): number {
  const withDuration = keystrokes.filter((k) => k.pressDuration != null);
  if (withDuration.length === 0) return 0;
  return Math.round(
    withDuration.reduce((s, k) => s + k.pressDuration!, 0) / withDuration.length,
  );
}

/**
 * Standard deviation of key press durations (ms).
 * High variability suggests inconsistent motor control.
 */
export function calculatePressDurationVariability(keystrokes: KeystrokeData[]): number {
  const durations = keystrokes
    .filter((k) => k.pressDuration != null)
    .map((k) => k.pressDuration!);
  if (durations.length < 2) return 0;
  const mean = durations.reduce((s, d) => s + d, 0) / durations.length;
  const variance = durations.reduce((s, d) => s + (d - mean) ** 2, 0) / (durations.length - 1);
  return Math.round(Math.sqrt(variance));
}

/**
 * Standard deviation of inter-keystroke intervals (ms).
 * Measures typing rhythm regularity — lower = more fluid movement.
 */
export function calculateRhythmRegularity(keystrokes: KeystrokeData[]): number {
  if (keystrokes.length < 3) return 0;
  const intervals: number[] = [];
  for (let i = 1; i < keystrokes.length; i++) {
    intervals.push(keystrokes[i].timestamp - keystrokes[i - 1].timestamp);
  }
  const mean = intervals.reduce((s, v) => s + v, 0) / intervals.length;
  const variance = intervals.reduce((s, v) => s + (v - mean) ** 2, 0) / (intervals.length - 1);
  return Math.round(Math.sqrt(variance));
}

/**
 * Compute full session metrics from raw keystrokes.
 */
export function computeSessionMetrics(
  keystrokes: KeystrokeData[],
  durationMs: number,
): SessionMetrics {
  const correct = keystrokes.filter((k) => k.correct).length;
  const total = keystrokes.length;
  const avgRT =
    total > 0
      ? Math.round(keystrokes.reduce((s, k) => s + k.reactionTime, 0) / total)
      : 0;

  return {
    wpm: calculateWPM(correct, durationMs),
    lpm: calculateLPM(correct, durationMs),
    accuracy: calculateAccuracy(correct, total),
    errorsByType: classifyErrors(keystrokes),
    fatigueScore: detectFatigue(keystrokes),
    weakKeys: identifyWeakKeys(keystrokes),
    averageReactionTime: avgRT,
    totalKeystrokes: total,
    correctKeystrokes: correct,
    averagePressDuration: calculateAveragePressDuration(keystrokes),
    pressDurationVariability: calculatePressDurationVariability(keystrokes),
    rhythmRegularity: calculateRhythmRegularity(keystrokes),
  };
}
