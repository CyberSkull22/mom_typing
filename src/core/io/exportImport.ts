import type {
  Profile,
  Session,
  MedicalNote,
  SessionProtocol,
  Progress,
  PatientExport,
  FullBackupExport,
} from '../types';
import {
  db,
  getSessionsForProfile,
  getNotesForPatient,
  getProtocolsForPatient,
  getProgress,
  createProfile,
  saveSession,
  addMedicalNote,
  createProtocol,
  upsertProgress,
} from '../../data/db';

/**
 * Export / Import local des dossiers patients.
 *
 * Fonctionne côté navigateur via Blob + <a download> pour l'export,
 * et <input type="file"> pour l'import. Se comportera exactement de la même
 * manière dans un wrapper Tauri/Electron : on reste sur les APIs Web.
 *
 * Schéma versionné (`schemaVersion: 1`) pour permettre migrations futures.
 *
 * Stratégie de conflit : on génère TOUJOURS de nouveaux UUIDs pour les objets
 * importés et on remap les références croisées (profile.id → session.profileId,
 * session.id → note.sessionId, profile.id → protocol.patientId, etc.).
 * → zéro perte de données, doublons acceptables.
 */

// ─── Types internes ───────────────────────────────────────

/**
 * Dictionnaire de remapping `oldId → newId`. Vide à l'initialisation,
 * rempli au fur et à mesure qu'on génère des nouveaux IDs pour chaque objet.
 */
type IdMap = Record<string, string>;

function remap(idMap: IdMap, oldId: string | undefined): string | undefined {
  if (!oldId) return oldId;
  return idMap[oldId] ?? oldId;
}

// ─── Sérialisation JSON (dates) ───────────────────────────

/**
 * JSON.parse ne restaure pas les Date — on convertit à la volée les champs
 * connus. Préférable à un reviver générique qui pourrait corrompre des chaînes.
 */
function reviveDates<T extends Record<string, unknown>>(
  obj: T,
  dateKeys: (keyof T)[],
): T {
  const out = { ...obj } as T;
  for (const k of dateKeys) {
    const v = out[k];
    if (typeof v === 'string') {
      (out[k] as unknown) = new Date(v);
    }
  }
  return out;
}

function reviveProfile(p: Profile): Profile {
  return reviveDates(p, ['createdAt']);
}

function reviveSession(s: Session): Session {
  return reviveDates(s, ['startedAt']);
}

function reviveNote(n: MedicalNote): MedicalNote {
  return reviveDates(n, ['createdAt']);
}

function reviveProtocol(p: SessionProtocol): SessionProtocol {
  return reviveDates(p, ['createdAt', 'updatedAt', 'lastRunAt']);
}

function reviveProgress(p: Progress): Progress {
  return reviveDates(p, ['lastPlayedAt']);
}

// ─── Téléchargement navigateur ────────────────────────────

function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-z0-9_\-]/gi, '_').slice(0, 40) || 'patient';
}

// ─── Export patient ───────────────────────────────────────

export async function buildPatientExport(profileId: string): Promise<PatientExport> {
  const profile = await db.profiles.get(profileId);
  if (!profile) throw new Error(`Patient introuvable (id=${profileId})`);

  const [sessions, notes, protocols, progress] = await Promise.all([
    getSessionsForProfile(profileId),
    getNotesForPatient(profileId),
    getProtocolsForPatient(profileId, true),
    getProgress(profileId),
  ]);

  return {
    schemaVersion: 1,
    kind: 'patient',
    exportedAt: new Date().toISOString(),
    profile,
    sessions,
    notes,
    protocols,
    progress: progress ?? null,
  };
}

export async function exportPatientToFile(profileId: string): Promise<void> {
  const payload = await buildPatientExport(profileId);
  const date = new Date().toISOString().slice(0, 10);
  const filename = `patient-${sanitizeFilename(payload.profile.name)}-${date}.mtp.json`;
  downloadJson(filename, payload);
}

// ─── Import patient ───────────────────────────────────────

/**
 * Construit un nouveau `PatientExport` avec tous les IDs remappés et cohérents.
 *
 * Étapes :
 *  1. Allouer un newId pour le profil, chaque session, chaque note et chaque protocole.
 *  2. Remapper toutes les références croisées :
 *       - session.profileId → newProfileId
 *       - note.profileId    → newProfileId
 *       - note.sessionId    → nouvelle id de la session correspondante (si existante)
 *       - protocol.patientId → newProfileId
 *       - progress.profileId → newProfileId
 *  3. Ignorer therapistId (on ne remape pas — il référence un compte local qui
 *     reste inchangé, même valeur conservée).
 */
export function remapPatientImport(input: PatientExport): {
  profile: Profile;
  sessions: Session[];
  notes: MedicalNote[];
  protocols: SessionProtocol[];
  progress: Progress | null;
} {
  const idMap: IdMap = {};

  // ─── Phase 1 : Allocation des nouveaux IDs ────────────
  idMap[input.profile.id] = crypto.randomUUID();
  for (const s of input.sessions) idMap[s.id] = crypto.randomUUID();
  for (const n of input.notes) idMap[n.id] = crypto.randomUUID();
  for (const p of input.protocols) idMap[p.id] = crypto.randomUUID();

  // ─── Phase 2 : Remapping des références croisées ──────
  const newProfileId = idMap[input.profile.id];

  const profile: Profile = { ...input.profile, id: newProfileId };

  const sessions: Session[] = input.sessions.map((s) => ({
    ...s,
    id: idMap[s.id],
    profileId: newProfileId,
  }));

  const notes: MedicalNote[] = input.notes.map((n) => ({
    ...n,
    id: idMap[n.id],
    profileId: newProfileId,
    sessionId: remap(idMap, n.sessionId),
  }));

  const protocols: SessionProtocol[] = input.protocols.map((p) => ({
    ...p,
    id: idMap[p.id],
    patientId: newProfileId,
  }));

  const progress: Progress | null = input.progress
    ? { ...input.progress, profileId: newProfileId }
    : null;

  return { profile, sessions, notes, protocols, progress };
}

export async function importPatientFromJson(json: string): Promise<string> {
  const raw = JSON.parse(json) as PatientExport;
  if (raw.schemaVersion !== 1 || raw.kind !== 'patient') {
    throw new Error('Fichier invalide : ce n\'est pas un dossier patient MomTyping');
  }

  // Revivre les Date
  const typed: PatientExport = {
    ...raw,
    profile: reviveProfile(raw.profile),
    sessions: raw.sessions.map(reviveSession),
    notes: raw.notes.map(reviveNote),
    protocols: raw.protocols.map(reviveProtocol),
    progress: raw.progress ? reviveProgress(raw.progress) : null,
  };

  const remapped = remapPatientImport(typed);

  // Écritures Dexie
  await createProfile(remapped.profile);
  for (const s of remapped.sessions) await saveSession(s);
  for (const n of remapped.notes) await addMedicalNote(n);
  for (const p of remapped.protocols) await createProtocol(p);
  if (remapped.progress) await upsertProgress(remapped.progress);

  return remapped.profile.id;
}

// ─── Backup complet ───────────────────────────────────────

export async function buildFullBackup(): Promise<FullBackupExport> {
  const [profiles, sessions, notes, protocols, progress] = await Promise.all([
    db.profiles.toArray(),
    db.sessions.toArray(),
    db.medicalNotes.toArray(),
    db.protocols.toArray(),
    db.progress.toArray(),
  ]);

  return {
    schemaVersion: 1,
    kind: 'full-backup',
    exportedAt: new Date().toISOString(),
    profiles,
    sessions,
    notes,
    protocols,
    progress,
  };
}

export async function exportFullBackupToFile(): Promise<void> {
  const payload = await buildFullBackup();
  const date = new Date().toISOString().slice(0, 10);
  downloadJson(`momtyping-backup-${date}.mtp.json`, payload);
}

export async function importFullBackup(json: string): Promise<void> {
  const raw = JSON.parse(json) as FullBackupExport;
  if (raw.schemaVersion !== 1 || raw.kind !== 'full-backup') {
    throw new Error('Fichier invalide : ce n\'est pas un backup complet MomTyping');
  }
  // Même stratégie : on génère de nouveaux IDs pour tout et on remap profile-par-profile.
  for (const profile of raw.profiles) {
    const patientExport: PatientExport = {
      schemaVersion: 1,
      kind: 'patient',
      exportedAt: raw.exportedAt,
      profile: reviveProfile(profile),
      sessions: raw.sessions
        .filter((s) => s.profileId === profile.id)
        .map(reviveSession),
      notes: raw.notes
        .filter((n) => n.profileId === profile.id)
        .map(reviveNote),
      protocols: raw.protocols
        .filter((p) => p.patientId === profile.id)
        .map(reviveProtocol),
      progress: (() => {
        const p = raw.progress.find((pp) => pp.profileId === profile.id);
        return p ? reviveProgress(p) : null;
      })(),
    };

    const remapped = remapPatientImport(patientExport);
    await createProfile(remapped.profile);
    for (const s of remapped.sessions) await saveSession(s);
    for (const n of remapped.notes) await addMedicalNote(n);
    for (const p of remapped.protocols) await createProtocol(p);
    if (remapped.progress) await upsertProgress(remapped.progress);
  }
}

// ─── Déclencheur <input type=file> ────────────────────────

export function pickFile(accept = '.json,.mtp.json,application/json'): Promise<string> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        reject(new Error('Aucun fichier sélectionné'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error ?? new Error('Lecture impossible'));
      reader.readAsText(file);
    };
    input.click();
  });
}

// ─── Reset (Paramètres → Gestion des données) ────────────

export async function resetDatabase(): Promise<void> {
  await db.transaction(
    'rw',
    db.profiles,
    db.sessions,
    db.medicalNotes,
    db.protocols,
    db.progress,
    async () => {
      await db.profiles.clear();
      await db.sessions.clear();
      await db.medicalNotes.clear();
      await db.protocols.clear();
      await db.progress.clear();
    },
  );
}
