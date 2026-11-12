import { describe, it, expect } from 'vitest';
import { resolveExercise, adaptiveStorageKey } from '../resolveExercise';
import { buildAdaptiveExercise, generateAdaptiveContent } from '../exerciseData';

const storageWith = (entries: Record<string, string>) => ({
  getItem: (k: string) => entries[k] ?? null,
});

describe('resolveExercise', () => {
  it('trouve un exercice de la banque statique', () => {
    expect(resolveExercise('young-homerow-1', storageWith({}))?.id).toBe('young-homerow-1');
  });

  it('retrouve un exercice adaptatif mis de côté par la carte', () => {
    const ex = buildAdaptiveExercise(['k'], '7-12');
    const storage = storageWith({ [adaptiveStorageKey(ex.id)]: JSON.stringify(ex) });
    expect(resolveExercise(ex.id, storage)).toEqual(ex);
  });

  it('renvoie null pour un id absent, inconnu, ou un JSON invalide', () => {
    expect(resolveExercise(undefined, storageWith({}))).toBeNull();
    expect(resolveExercise('nope', storageWith({}))).toBeNull();
    expect(resolveExercise('adaptive-1', storageWith({ [adaptiveStorageKey('adaptive-1')]: '{oops' }))).toBeNull();
  });

  it('refuse un objet stocké qui n’a pas la forme d’un exercice', () => {
    const storage = storageWith({ [adaptiveStorageKey('adaptive-2')]: JSON.stringify({ id: 'adaptive-2' }) });
    expect(resolveExercise('adaptive-2', storage)).toBeNull();
  });

  it('survit à l’absence de sessionStorage', () => {
    expect(resolveExercise('nope', null)).toBeNull();
  });
});

describe('generateAdaptiveContent', () => {
  it('retombe sur un exercice de repos sans touche faible', () => {
    expect(generateAdaptiveContent([], '4-7')).toBe('f j f j f j');
  });

  it('répète chaque touche faible (5× jeunes, 10× grands) avec une ancre', () => {
    expect(generateAdaptiveContent(['k'], '4-7').split(' ')).toEqual(Array(5).fill('kf'));
    expect(generateAdaptiveContent(['k'], '7-12').split(' ')).toEqual(Array(10).fill('kj'));
  });

  it('n’utilise jamais la touche travaillée comme ancre (pas de « ff »)', () => {
    expect(generateAdaptiveContent(['f'], '4-7').startsWith('fj')).toBe(true);
    expect(generateAdaptiveContent(['j'], '7-12').startsWith('jf')).toBe(true);
  });

  it('plafonne à 3 touches faibles', () => {
    const parts = generateAdaptiveContent(['a', 'z', 'e', 'r'], '4-7').split(' ');
    expect(new Set(parts.map((p) => p[0]))).toEqual(new Set(['a', 'z', 'e']));
  });
});
