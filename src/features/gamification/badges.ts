import type { Badge, Session, Progress } from '../../core/types';

export const BADGES: Badge[] = [
  // ── Accuracy badges per key ──
  ...['a', 'z', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p',
    'q', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm'].map(
    (key): Badge => ({
      id: `master-${key}`,
      name: `Roi du ${key.toUpperCase()}`,
      description: `95% de précision sur la touche ${key.toUpperCase()}`,
      icon: '👑',
      condition: { type: 'accuracy-key', key, threshold: 95 },
    }),
  ),

  // ── Speed badges ──
  {
    id: 'speed-10',
    name: 'Débutant rapide',
    description: 'Atteindre 10 WPM',
    icon: '🐢',
    condition: { type: 'speed', threshold: 10 },
  },
  {
    id: 'speed-20',
    name: 'Bon rythme',
    description: 'Atteindre 20 WPM',
    icon: '🐇',
    condition: { type: 'speed', threshold: 20 },
  },
  {
    id: 'speed-40',
    name: 'Doigts de feu',
    description: 'Atteindre 40 WPM',
    icon: '🔥',
    condition: { type: 'speed', threshold: 40 },
  },

  // ── Streak badges ──
  {
    id: 'streak-3',
    name: 'Régulier',
    description: '3 jours de suite',
    icon: '📅',
    condition: { type: 'streak', threshold: 3 },
  },
  {
    id: 'streak-7',
    name: 'Semaine parfaite',
    description: '7 jours de suite',
    icon: '🌟',
    condition: { type: 'streak', threshold: 7 },
  },

  // ── Level badges ──
  {
    id: 'level-5',
    name: 'Apprenti',
    description: 'Atteindre le niveau 5',
    icon: '🎓',
    condition: { type: 'level', threshold: 5 },
  },
  {
    id: 'level-10',
    name: 'Expert',
    description: 'Atteindre le niveau 10',
    icon: '🏅',
    condition: { type: 'level', threshold: 10 },
  },

  // ── Session count badges ──
  {
    id: 'sessions-10',
    name: 'Persévérant',
    description: '10 exercices complétés',
    icon: '💪',
    condition: { type: 'sessions', threshold: 10 },
  },
  {
    id: 'sessions-50',
    name: 'Infatigable',
    description: '50 exercices complétés',
    icon: '⚡',
    condition: { type: 'sessions', threshold: 50 },
  },
];

/**
 * Check which new badges were earned after a session.
 * Returns badge IDs that are newly earned (not already in progress.badges).
 */
export function checkNewBadges(
  session: Session,
  allSessions: Session[],
  progress: Progress,
): string[] {
  const earned: string[] = [];

  for (const badge of BADGES) {
    // Skip already earned
    if (progress.badges.includes(badge.id)) continue;

    const { condition } = badge;

    switch (condition.type) {
      case 'accuracy-key': {
        // Check if accuracy for this specific key is above threshold
        if (!condition.key) break;
        const keyStrokes = session.keystrokes.filter(
          (k) => k.expectedKey.toLowerCase() === condition.key,
        );
        if (keyStrokes.length >= 5) {
          const accuracy =
            (keyStrokes.filter((k) => k.correct).length / keyStrokes.length) * 100;
          if (accuracy >= condition.threshold) {
            earned.push(badge.id);
          }
        }
        break;
      }
      case 'speed':
        if (session.metrics.wpm >= condition.threshold) {
          earned.push(badge.id);
        }
        break;
      case 'streak':
        if (progress.weeklyStreak >= condition.threshold) {
          earned.push(badge.id);
        }
        break;
      case 'level':
        if (progress.level >= condition.threshold) {
          earned.push(badge.id);
        }
        break;
      case 'sessions':
        if (allSessions.length >= condition.threshold) {
          earned.push(badge.id);
        }
        break;
    }
  }

  return earned;
}

export function getBadgeById(id: string): Badge | undefined {
  return BADGES.find((b) => b.id === id);
}
