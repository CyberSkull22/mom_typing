import { render, type RenderOptions } from '@testing-library/react';
import { MemoryRouter, type MemoryRouterProps } from 'react-router';
import type { ReactElement } from 'react';
import type { KeystrokeData, Profile, Session, Progress, MascotConfig } from '../core/types';

/** Render un composant dans un MemoryRouter (pour les tests avec routes) */
export function renderWithRouter(
  ui: ReactElement,
  routerProps?: MemoryRouterProps,
  renderOptions?: Omit<RenderOptions, 'wrapper'>,
) {
  return render(ui, {
    wrapper: ({ children }) => (
      <MemoryRouter {...routerProps}>{children}</MemoryRouter>
    ),
    ...renderOptions,
  });
}

/** Factory pour KeystrokeData avec valeurs par défaut */
export function makeKeystroke(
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

/** Factory pour un profil minimal */
export function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: crypto.randomUUID(),
    name: 'Test Enfant',
    age: 8,
    role: 'child',
    ageGroup: '7-12',
    laterality: 'droitier',
    avatar: { character: '🐱', color: '#53a8ff', accessories: [] },
    settings: {
      soundEnabled: true,
      soundVolume: 0.5,
      soundProfile: 'standard',
      keyboardVisible: true,
      dailyTimeLimit: 30,
      postureReminderInterval: 15,
      eyeRestEnabled: true,
    },
    createdAt: new Date(),
    ...overrides,
  };
}

const DEFAULT_MASCOT: MascotConfig = {
  type: 'cat',
  name: 'Minou',
  level: 1,
};

/** Factory pour un objet Progress minimal */
export function makeProgress(overrides: Partial<Progress> = {}): Progress {
  return {
    profileId: crypto.randomUUID(),
    level: 1,
    xp: 0,
    coins: 0,
    storyChapter: 1,
    badges: [],
    unlockedItems: [],
    weeklyStreak: 0,
    lastPlayedAt: new Date(),
    weakKeys: [],
    mascot: DEFAULT_MASCOT,
    dailyReward: { lastClaimedDate: '', currentDay: 1, claimed: false },
    completedExercises: {},
    zoneProgress: {},
    ...overrides,
  };
}

/** Factory pour une Session minimale */
export function makeSession(overrides: Partial<Session> = {}): Session {
  return {
    id: crypto.randomUUID(),
    profileId: crypto.randomUUID(),
    type: 'exercise',
    exerciseId: 'ex-01',
    startedAt: new Date(),
    duration: 60_000,
    metrics: {
      wpm: 20,
      lpm: 40,
      accuracy: 90,
      errorsByType: { substitution: 1, omission: 0, insertion: 0, inversion: 0 },
      fatigueScore: 10,
      weakKeys: [],
      averageReactionTime: 300,
      totalKeystrokes: 50,
      correctKeystrokes: 45,
      averagePressDuration: 120,
      pressDurationVariability: 30,
      rhythmRegularity: 50,
    },
    keystrokes: [],
    stars: 2,
    ...overrides,
  };
}
