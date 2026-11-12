import { describe, it, expect } from 'vitest';
import {
  DEFAULT_REHAB,
  buildNewProtocol,
  canSaveProtocol,
  exerciseTitle,
  moveItem,
  protocolFields,
  toggleInList,
} from '../protocolForm';
import { makeProfile } from '../../../../test/helpers';
import type { Exercise } from '../../../../core/types';

const values = (o = {}) => ({
  name: 'Séance 1',
  description: '',
  rehabConfig: DEFAULT_REHAB,
  exerciseIds: ['a'],
  ...o,
});

describe('toggleInList', () => {
  it('ajoute puis retire sans muter', () => {
    const base = ['a'];
    const added = toggleInList(base, 'b');
    expect(added).toEqual(['a', 'b']);
    expect(base).toEqual(['a']);
    expect(toggleInList(added, 'a')).toEqual(['b']);
  });
});

describe('moveItem', () => {
  it('échange avec le voisin', () => {
    expect(moveItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
  });
  it('laisse la liste inchangée aux bords ou hors bornes', () => {
    expect(moveItem(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    expect(moveItem(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
    expect(moveItem(['a', 'b'], 5, -1)).toEqual(['a', 'b']);
  });
});

describe('canSaveProtocol', () => {
  const patient = makeProfile();
  it('exige un patient, un nom non vide et au moins un exercice', () => {
    expect(canSaveProtocol(patient, values())).toBe(true);
    expect(canSaveProtocol(null, values())).toBe(false);
    expect(canSaveProtocol(patient, values({ name: '   ' }))).toBe(false);
    expect(canSaveProtocol(patient, values({ exerciseIds: [] }))).toBe(false);
  });
});

describe('protocolFields / buildNewProtocol', () => {
  it('normalise le nom et transforme une description vide en undefined', () => {
    expect(protocolFields(values({ name: '  Séance  ', description: '  ' }))).toMatchObject({
      name: 'Séance',
      description: undefined,
    });
  });

  it('construit un protocole neuf rattaché au patient', () => {
    const patient = makeProfile({ id: 'p1', therapistId: 't1' });
    const now = new Date('2026-03-01T00:00:00Z');
    const proto = buildNewProtocol(patient, values({ description: ' notes ' }), 'id-1', now);
    expect(proto).toMatchObject({
      id: 'id-1',
      patientId: 'p1',
      therapistId: 't1',
      description: 'notes',
      runCount: 0,
      createdAt: now,
      updatedAt: now,
    });
  });

  it('retombe sur le thérapeute « local » si le patient n’en a pas', () => {
    const proto = buildNewProtocol(makeProfile(), values(), 'x', new Date());
    expect(proto.therapistId).toBe('local');
  });
});

describe('exerciseTitle', () => {
  it('renvoie le titre, ou l’id si l’exercice a disparu', () => {
    const lib: Exercise[] = [
      { id: 'a', title: 'Titre A', level: 'letters-single', ageGroup: '4-7', content: 'a' },
    ];
    expect(exerciseTitle(lib, 'a')).toBe('Titre A');
    expect(exerciseTitle(lib, 'zzz')).toBe('zzz');
  });
});
