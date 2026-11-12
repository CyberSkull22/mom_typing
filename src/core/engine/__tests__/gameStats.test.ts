import { describe, it, expect } from 'vitest';
import { computeCombo, computeRecentAccuracy, lastKeystrokeWasError } from '../gameStats';
import { makeKeystroke } from '../../../test/helpers';

const seq = (...ok: boolean[]) => ok.map((correct) => makeKeystroke({ correct }));

describe('computeCombo', () => {
  it('vaut 0 sans frappe', () => expect(computeCombo([])).toBe(0));
  it('compte les frappes justes consécutives en fin de séquence', () => {
    expect(computeCombo(seq(true, false, true, true, true))).toBe(3);
  });
  it('retombe à 0 si la dernière frappe est fausse', () => {
    expect(computeCombo(seq(true, true, false))).toBe(0);
  });
});

describe('computeRecentAccuracy', () => {
  it('vaut 100 sans frappe', () => expect(computeRecentAccuracy([])).toBe(100));
  it('ne regarde que la fenêtre récente', () => {
    const old = seq(...Array(10).fill(false));
    const recent = seq(...Array(10).fill(true));
    expect(computeRecentAccuracy([...old, ...recent])).toBe(100);
    expect(computeRecentAccuracy(seq(true, false), 10)).toBe(50);
  });
});

describe('lastKeystrokeWasError', () => {
  it('détecte une dernière erreur', () => {
    expect(lastKeystrokeWasError(seq(true, false))).toBe(true);
    expect(lastKeystrokeWasError(seq(false, true))).toBe(false);
    expect(lastKeystrokeWasError([])).toBe(false);
  });
});
