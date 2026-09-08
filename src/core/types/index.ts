// ─── Rôles & Profils ──────────────────────────────────────

export type Role = 'child' | 'parent' | 'therapist';
export type AgeGroup = '4-7' | '7-12';
export type SessionType = 'exercise' | 'minigame' | 'rehab';
export type Laterality = 'gaucher' | 'droitier' | 'non-etabli';
export type SoundProfile = 'standard' | 'doux' | 'minimal';

export interface AvatarConfig {
  character: string;
  color: string;
  accessories: string[];
}

export interface UserSettings {
  soundEnabled: boolean;
  soundVolume: number; // 0-1
  soundProfile: SoundProfile;
  keyboardVisible: boolean;
  dailyTimeLimit: number; // minutes, 0 = no limit
  postureReminderInterval: number; // minutes
  eyeRestEnabled: boolean; // 20-20-20 rule
}

export const DEFAULT_SETTINGS: UserSettings = {
  soundEnabled: true,
  soundVolume: 0.5,
  soundProfile: 'standard',
  keyboardVisible: true,
  dailyTimeLimit: 30,
  postureReminderInterval: 15,
  eyeRestEnabled: true,
};

// ─── Bornes par groupe d'âge pour les paramètres profil ───
// Source de vérité partagée entre l'UI Settings et la validation Dexie.
export interface SettingBounds {
  dailyTimeLimit: { min: number; max: number; default: number };
  postureReminderInterval: { min: number; max: number; default: number };
  soundVolumeMax: number;
}

export const SETTINGS_BOUNDS: Record<AgeGroup, SettingBounds> = {
  '4-7': {
    dailyTimeLimit: { min: 5, max: 20, default: 15 },
    postureReminderInterval: { min: 5, max: 15, default: 10 },
    soundVolumeMax: 0.7,
  },
  '7-12': {
    dailyTimeLimit: { min: 10, max: 60, default: 30 },
    postureReminderInterval: { min: 10, max: 30, default: 15 },
    soundVolumeMax: 1.0,
  },
};

export interface Profile {
  id: string;
  name: string;
  age: number;
  role: Role;
  ageGroup: AgeGroup;
  laterality: Laterality;
  avatar: AvatarConfig;
  settings: UserSettings;
  parentId?: string;
  therapistId?: string;
  pin?: string; // parent PIN
  password?: string; // therapist password (hashed)
  createdAt: Date;
  archived?: boolean; // soft-delete pour historique clinique
  clinicalTags?: ClinicalTag[]; // tags saisis à la création côté thérapeute
}

// ─── Moteur de frappe ─────────────────────────────────────

export type Finger =
  | 'left-pinky'
  | 'left-ring'
  | 'left-middle'
  | 'left-index'
  | 'right-index'
  | 'right-middle'
  | 'right-ring'
  | 'right-pinky'
  | 'thumb';

export type ErrorType = 'substitution' | 'omission' | 'insertion' | 'inversion';

export interface KeystrokeData {
  key: string;
  expectedKey: string;
  finger: Finger;
  timestamp: number;
  correct: boolean;
  reactionTime: number; // ms since character was displayed
  pressDuration?: number; // ms keydown→keyup, undefined if keyup not captured
}

export interface SessionMetrics {
  wpm: number;
  lpm: number; // letters per minute (for 4-7)
  accuracy: number; // 0-100
  errorsByType: Record<ErrorType, number>;
  fatigueScore: number; // 0-100, higher = more tired
  weakKeys: string[];
  averageReactionTime: number;
  totalKeystrokes: number;
  correctKeystrokes: number;
  averagePressDuration: number; // ms moyen d'appui par touche
  pressDurationVariability: number; // écart-type durée d'appui (ms)
  rhythmRegularity: number; // écart-type intervalles inter-touches (ms)
}

export interface Session {
  id: string;
  profileId: string;
  type: SessionType;
  exerciseId: string;
  startedAt: Date;
  duration: number; // ms
  metrics: SessionMetrics;
  keystrokes: KeystrokeData[];
  stars: 0 | 1 | 2 | 3;
  endedByFatigue?: boolean;
}

// ─── Gamification ─────────────────────────────────────────

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  condition: BadgeCondition;
}

export interface BadgeCondition {
  type: 'accuracy-key' | 'speed' | 'streak' | 'level' | 'sessions';
  key?: string; // for accuracy-key type
  threshold: number;
}

// ─── Mascotte ─────────────────────────────────────────────

export type MascotType = 'cat' | 'robot' | 'dragon' | 'owl' | 'bunny';
export type MascotMood = 'idle' | 'happy' | 'cheer' | 'encourage' | 'sleepy' | 'celebrate';

export interface MascotConfig {
  type: MascotType;
  name: string;
  level: number; // mascot evolves with player level
}

export const MASCOT_EMOJIS: Record<MascotType, string[]> = {
  cat: ['🐱', '😺', '😸', '🙀', '😽', '🎉'],
  robot: ['🤖', '🤖', '🤖', '🤖', '🤖', '🎉'],
  dragon: ['🐉', '🐲', '🐲', '🐲', '🐲', '🎉'],
  owl: ['🦉', '🦉', '🦉', '🦉', '🦉', '🎉'],
  bunny: ['🐰', '🐰', '😊', '🐰', '🐰', '🎉'],
};

// ─── Carte d'aventure ─────────────────────────────────────

export type ZoneId =
  // Young path (4-7)
  | 'foret-voyelles'
  | 'colline-homerow'
  | 'village-syllabes'
  // Older path (7-12)
  | 'plaine-touches'
  | 'riviere-mots'
  | 'montagne-phrases'
  | 'chateau-paragraphes';

export interface AdventureZone {
  id: ZoneId;
  name: string;
  description: string;
  icon: string;
  color: string;
  ageGroup: AgeGroup; // zones are age-scoped; each age has its own progression path
  requiredStars: number; // total stars needed from previous zone to unlock
  exerciseIds: string[];
}

// ─── Boutique & Monnaie ───────────────────────────────────

export type ShopCategory = 'hat' | 'color' | 'accessory' | 'keyboard-skin' | 'background';

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  category: ShopCategory;
  icon: string;
  price: number; // in coins
  requiredLevel?: number;
  requiredBadge?: string;
}

// ─── Récompense quotidienne ───────────────────────────────

export interface DailyRewardState {
  lastClaimedDate: string; // ISO date string YYYY-MM-DD
  currentDay: number; // 1-28 cycle
  claimed: boolean;
}

// ─── Progression ──────────────────────────────────────────

export interface Progress {
  profileId: string;
  level: number;
  xp: number;
  coins: number;
  storyChapter: number;
  badges: string[]; // badge IDs
  unlockedItems: string[];
  weeklyStreak: number;
  lastPlayedAt: Date;
  weakKeys: string[];
  mascot: MascotConfig;
  dailyReward: DailyRewardState;
  completedExercises: Record<string, number>; // exerciseId → best star count
  zoneProgress: Record<string, number>; // zoneId → total stars earned in zone
}

// ─── Module médical ───────────────────────────────────────

export type ClinicalTag =
  | 'dyspraxie'
  | 'hemiplegie'
  | 'retard-moteur'
  | 'trouble-coordination'
  | 'autre';

export interface MedicalNote {
  id: string;
  profileId: string;
  therapistId: string;
  sessionId?: string;
  tags: ClinicalTag[];
  note: string;
  createdAt: Date;
}

export interface RehabConfig {
  targetFingers: Finger[];
  targetHand: 'left' | 'right' | 'both';
  maxSpeed: boolean; // false = no time pressure
  customKeys: string[];
  difficultyLevel: 1 | 2 | 3 | 4 | 5;
  clinicalMode: boolean; // masque gamification (badges, XP, étoiles, célébrations)
  autoStopOnFatigue: boolean; // arrête la session si fatigueScore >= 70
  dominantHandRatio?: number; // 0-100, % d'exercice sur main dominante
}

export interface NormativeData {
  ageGroup: AgeGroup;
  age: number;
  percentiles: { p25: number; p50: number; p75: number; p90: number }; // WPM
}

// ─── Exercices ────────────────────────────────────────────

export type ExerciseLevel =
  | 'letters-single'
  | 'letters-homerow'
  | 'letters-all'
  | 'syllables'
  | 'words-simple'
  | 'words-complex'
  | 'sentences'
  | 'paragraphs';

export interface Exercise {
  id: string;
  level: ExerciseLevel;
  ageGroup: AgeGroup;
  title: string;
  content: string; // the text to type
  description?: string;
}

// ─── Clavier AZERTY ───────────────────────────────────────

export interface KeyConfig {
  key: string;
  finger: Finger;
  row: number;
  col: number;
}

// ─── Protocoles de séance (modèles cliniques) ────────────

export interface SessionProtocol {
  id: string;
  patientId: string;
  therapistId: string;
  name: string;
  description?: string;
  rehabConfig: RehabConfig;
  exerciseIds: string[];
  createdAt: Date;
  updatedAt: Date;
  lastRunAt?: Date;
  runCount: number;
  archived?: boolean;
}

// ─── Préférences application (localStorage) ──────────────

export type Theme = 'light' | 'dark' | 'auto';
export type Language = 'fr' | 'en';

export interface AppSettings {
  theme: Theme;
  language: Language;
  defaultProfileId?: string;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: 'dark',
  language: 'fr',
};

// ─── Format d'export/import (schéma versionné) ───────────

export interface PatientExport {
  schemaVersion: 1;
  kind: 'patient';
  exportedAt: string; // ISO
  profile: Profile;
  sessions: Session[];
  notes: MedicalNote[];
  protocols: SessionProtocol[];
  progress: Progress | null;
}

export interface FullBackupExport {
  schemaVersion: 1;
  kind: 'full-backup';
  exportedAt: string;
  profiles: Profile[];
  sessions: Session[];
  notes: MedicalNote[];
  protocols: SessionProtocol[];
  progress: Progress[];
}
