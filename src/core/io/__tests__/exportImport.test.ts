import { describe, it, expect, vi } from 'vitest';
import { remapPatientImport } from '../exportImport';
import type { PatientExport, Profile, Session, MedicalNote, SessionProtocol, Progress } from '../../types';
import { makeProfile, makeSession, makeProgress } from '../../../test/helpers';

/**
 * On teste ici les fonctions pures (remapPatientImport) qui ne dépendent pas
 * de Dexie. Les fonctions async (importPatientFromJson, buildPatientExport)
 * nécessiteraient des mocks de la DB — on les laisse pour les tests d'intégration.
 */

function makeNote(overrides: Partial<MedicalNote> = {}): MedicalNote {
  return {
    id: crypto.randomUUID(),
    profileId: 'old-profile-id',
    therapistId: 'therapist-1',
    tags: [],
    note: 'Note de test',
    createdAt: new Date(),
    ...overrides,
  };
}

function makeProtocol(overrides: Partial<SessionProtocol> = {}): SessionProtocol {
  return {
    id: crypto.randomUUID(),
    patientId: 'old-profile-id',
    therapistId: 'therapist-1',
    name: 'Protocole test',
    rehabConfig: {
      targetFingers: ['left-index'],
      targetHand: 'both',
      maxSpeed: false,
      customKeys: [],
      difficultyLevel: 1,
      clinicalMode: false,
      autoStopOnFatigue: true,
    },
    exerciseIds: ['ex-01'],
    createdAt: new Date(),
    updatedAt: new Date(),
    runCount: 0,
    ...overrides,
  };
}

function buildExport(overrides: Partial<PatientExport> = {}): PatientExport {
  const profileId = 'old-profile-id';
  return {
    schemaVersion: 1,
    kind: 'patient',
    exportedAt: new Date().toISOString(),
    profile: makeProfile({ id: profileId }),
    sessions: [makeSession({ profileId })],
    notes: [makeNote({ profileId })],
    protocols: [makeProtocol({ patientId: profileId })],
    progress: makeProgress({ profileId }),
    ...overrides,
  };
}

describe('remapPatientImport', () => {
  it('génère de nouveaux IDs pour tous les objets', () => {
    const input = buildExport();
    const result = remapPatientImport(input);

    // Aucun ID ne doit correspondre aux originaux
    expect(result.profile.id).not.toBe(input.profile.id);
    expect(result.sessions[0].id).not.toBe(input.sessions[0].id);
    expect(result.notes[0].id).not.toBe(input.notes[0].id);
    expect(result.protocols[0].id).not.toBe(input.protocols[0].id);
  });

  it('remape profileId dans toutes les entités liées', () => {
    const input = buildExport();
    const result = remapPatientImport(input);

    const newProfileId = result.profile.id;

    // Toutes les entités doivent pointer vers le nouveau profileId
    expect(result.sessions[0].profileId).toBe(newProfileId);
    expect(result.notes[0].profileId).toBe(newProfileId);
    expect(result.protocols[0].patientId).toBe(newProfileId);
    expect(result.progress!.profileId).toBe(newProfileId);
  });

  it('remape sessionId dans les notes médicales', () => {
    const sessionId = 'session-original';
    const input = buildExport({
      sessions: [makeSession({ id: sessionId, profileId: 'old-profile-id' })],
      notes: [makeNote({ sessionId })],
    });

    const result = remapPatientImport(input);

    // Le sessionId de la note doit correspondre au nouveau sessionId
    expect(result.notes[0].sessionId).toBe(result.sessions[0].id);
    expect(result.notes[0].sessionId).not.toBe(sessionId);
  });

  it('conserve therapistId sans le remapper', () => {
    const input = buildExport();
    const result = remapPatientImport(input);

    expect(result.notes[0].therapistId).toBe(input.notes[0].therapistId);
    expect(result.protocols[0].therapistId).toBe(input.protocols[0].therapistId);
  });

  it('gère progress = null', () => {
    const input = buildExport({ progress: null });
    const result = remapPatientImport(input);

    expect(result.progress).toBeNull();
  });

  it('gère les listes vides', () => {
    const input = buildExport({
      sessions: [],
      notes: [],
      protocols: [],
    });
    const result = remapPatientImport(input);

    expect(result.sessions).toHaveLength(0);
    expect(result.notes).toHaveLength(0);
    expect(result.protocols).toHaveLength(0);
  });

  it('préserve les données non-ID (nom, métriques, etc.)', () => {
    const input = buildExport();
    const result = remapPatientImport(input);

    expect(result.profile.name).toBe(input.profile.name);
    expect(result.profile.age).toBe(input.profile.age);
    expect(result.profile.role).toBe(input.profile.role);
    expect(result.sessions[0].metrics).toEqual(input.sessions[0].metrics);
    expect(result.notes[0].note).toBe(input.notes[0].note);
    expect(result.protocols[0].name).toBe(input.protocols[0].name);
  });
});
