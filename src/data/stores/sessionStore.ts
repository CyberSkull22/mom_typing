import { create } from 'zustand';
import type { Session, Profile } from '../../core/types';
import { saveSession, getSessionsForProfile } from '../db';

interface SessionStore {
  currentSession: Session | null;
  recentSessions: Session[];
  loading: boolean;

  setCurrentSession: (session: Session | null) => void;
  saveAndClearSession: () => Promise<void>;
  loadSessions: (profileId: string) => Promise<void>;
}

export const useSessionStore = create<SessionStore>((set, get) => ({
  currentSession: null,
  recentSessions: [],
  loading: false,

  setCurrentSession: (session) => set({ currentSession: session }),

  saveAndClearSession: async () => {
    const { currentSession } = get();
    if (!currentSession) return;
    await saveSession(currentSession);
    set((state) => ({
      currentSession: null,
      recentSessions: [...state.recentSessions, currentSession],
    }));
  },

  loadSessions: async (profileId) => {
    set({ loading: true });
    const sessions = await getSessionsForProfile(profileId);
    set({ recentSessions: sessions, loading: false });
  },
}));

// ─── Profile Store ────────────────────────────────────────

interface ProfileStore {
  currentProfile: Profile | null;
  profiles: Profile[];
  setCurrentProfile: (profile: Profile | null) => void;
  setProfiles: (profiles: Profile[]) => void;
}

export const useProfileStore = create<ProfileStore>((set) => ({
  currentProfile: null,
  profiles: [],
  setCurrentProfile: (profile) => set({ currentProfile: profile }),
  setProfiles: (profiles) => set({ profiles }),
}));
