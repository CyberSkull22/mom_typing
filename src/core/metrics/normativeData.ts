import type { NormativeData } from '../types';

/**
 * Normative WPM data by age for AZERTY French keyboard.
 * Based on pediatric motor development literature.
 * Values are approximate — therapists can set custom targets per patient.
 */
export const NORMATIVE_WPM: NormativeData[] = [
  { ageGroup: '4-7', age: 4, percentiles: { p25: 2, p50: 4, p75: 6, p90: 9 } },
  { ageGroup: '4-7', age: 5, percentiles: { p25: 3, p50: 5, p75: 8, p90: 12 } },
  { ageGroup: '4-7', age: 6, percentiles: { p25: 5, p50: 8, p75: 12, p90: 16 } },
  { ageGroup: '4-7', age: 7, percentiles: { p25: 8, p50: 12, p75: 16, p90: 20 } },
  { ageGroup: '7-12', age: 8, percentiles: { p25: 10, p50: 15, p75: 20, p90: 25 } },
  { ageGroup: '7-12', age: 9, percentiles: { p25: 12, p50: 18, p75: 23, p90: 28 } },
  { ageGroup: '7-12', age: 10, percentiles: { p25: 15, p50: 20, p75: 27, p90: 33 } },
  { ageGroup: '7-12', age: 11, percentiles: { p25: 18, p50: 23, p75: 30, p90: 37 } },
  { ageGroup: '7-12', age: 12, percentiles: { p25: 20, p50: 27, p75: 35, p90: 42 } },
];

/**
 * Get normative data for a given age (nearest match).
 */
export function getNormativeDataForAge(age: number): NormativeData | null {
  const clamped = Math.max(4, Math.min(12, Math.round(age)));
  return NORMATIVE_WPM.find((n) => n.age === clamped) ?? null;
}

/**
 * Estimate which percentile a child's WPM falls into for their age.
 * Returns a value like 25, 50, 75, 90, or interpolated estimates.
 */
export function getPercentileForAge(age: number, wpm: number): number {
  const normative = getNormativeDataForAge(age);
  if (!normative) return 0;

  const { p25, p50, p75, p90 } = normative.percentiles;

  if (wpm <= 0) return 0;
  if (wpm < p25) return Math.round((wpm / p25) * 25);
  if (wpm < p50) return 25 + Math.round(((wpm - p25) / (p50 - p25)) * 25);
  if (wpm < p75) return 50 + Math.round(((wpm - p50) / (p75 - p50)) * 25);
  if (wpm < p90) return 75 + Math.round(((wpm - p75) / (p90 - p75)) * 15);
  return Math.min(99, 90 + Math.round(((wpm - p90) / p90) * 9));
}

/**
 * Get a descriptive label for a percentile value.
 */
export function getPercentileLabel(percentile: number): string {
  if (percentile < 10) return 'Très en dessous de la moyenne';
  if (percentile < 25) return 'En dessous de la moyenne';
  if (percentile < 50) return 'Légèrement sous la moyenne';
  if (percentile < 75) return 'Dans la moyenne';
  if (percentile < 90) return 'Au-dessus de la moyenne';
  return 'Excellent';
}
