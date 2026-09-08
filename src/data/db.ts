import Dexie, { type Table } from 'dexie';
import type {
  Profile,
  Session,
  Progress,
  MedicalNote,
  SessionProtocol,
} from '../core/types';

export class MomTypingDB extends Dexie {
  profiles!: Table<Profile, string>;
  sessions!: Table<Session, string>;
  progress!: Table<Progress, string>;
  medicalNotes!: Table<MedicalNote, string>;
  protocols!: Table<SessionProtocol, string>;

  constructor() {
    super('MomTypingDB');

    this.version(1).stores({
      profiles: 'id, role, parentId, therapistId, createdAt',
      sessions: 'id, profileId, type, exerciseId, startedAt',
      progress: 'profileId',
      medicalNotes: 'id, profileId, therapistId, sessionId, createdAt',
    });

    // v2 : ajoute la table protocols (modèles de séance réutilisables)
    this.version(2).stores({
      profiles: 'id, role, parentId, therapistId, createdAt, archived',
      sessions: 'id, profileId, type, exerciseId, startedAt',
      progress: 'profileId',
      medicalNotes: 'id, profileId, therapistId, sessionId, createdAt',
      protocols: 'id, patientId, therapistId, createdAt, archived',
    });
  }
}

export const db = new MomTypingDB();

// ─── Profile helpers ──────────────────────────────────────

export async function getProfile(id: string) {
  return db.profiles.get(id);
}

export async function getChildrenOf(parentId: string) {
  return db.profiles.where('parentId').equals(parentId).toArray();
}

export async function getPatientsOf(therapistId: string) {
  return db.profiles.where('therapistId').equals(therapistId).toArray();
}

export async function getAllChildProfiles(includeArchived = false) {
  const all = await db.profiles.where('role').equals('child').toArray();
  return includeArchived ? all : all.filter((p) => !p.archived);
}

export async function archiveProfile(id: string, archived = true) {
  return db.profiles.update(id, { archived });
}

export async function createProfile(profile: Profile) {
  return db.profiles.add(profile);
}

export async function updateProfile(id: string, changes: Partial<Profile>) {
  return db.profiles.update(id, changes);
}

// ─── Session helpers ──────────────────────────────────────

export async function saveSession(session: Session) {
  return db.sessions.add(session);
}

export async function getSessionsForProfile(profileId: string) {
  return db.sessions.where('profileId').equals(profileId).sortBy('startedAt');
}

export async function getRecentSessions(profileId: string, days: number) {
  const since = new Date();
  since.setDate(since.getDate() - days);
  return db.sessions
    .where('profileId')
    .equals(profileId)
    .filter((s) => s.startedAt >= since)
    .sortBy('startedAt');
}

// ─── Progress helpers ─────────────────────────────────────

export async function getProgress(profileId: string) {
  return db.progress.get(profileId);
}

export async function upsertProgress(progress: Progress) {
  return db.progress.put(progress);
}

// ─── Medical notes helpers ────────────────────────────────

export async function addMedicalNote(note: MedicalNote) {
  return db.medicalNotes.add(note);
}

export async function getNotesForPatient(profileId: string) {
  return db.medicalNotes
    .where('profileId')
    .equals(profileId)
    .sortBy('createdAt');
}

// ─── Protocol helpers ─────────────────────────────────────

export async function createProtocol(protocol: SessionProtocol) {
  return db.protocols.add(protocol);
}

export async function updateProtocol(id: string, changes: Partial<SessionProtocol>) {
  return db.protocols.update(id, { ...changes, updatedAt: new Date() });
}

export async function getProtocol(id: string) {
  return db.protocols.get(id);
}

export async function getProtocolsForPatient(patientId: string, includeArchived = false) {
  const all = await db.protocols.where('patientId').equals(patientId).toArray();
  const filtered = includeArchived ? all : all.filter((p) => !p.archived);
  return filtered.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export async function archiveProtocol(id: string, archived = true) {
  return db.protocols.update(id, { archived, updatedAt: new Date() });
}

export async function markProtocolRun(id: string) {
  const proto = await db.protocols.get(id);
  if (!proto) return;
  return db.protocols.update(id, {
    lastRunAt: new Date(),
    runCount: (proto.runCount ?? 0) + 1,
    updatedAt: new Date(),
  });
}
