import type { Exercise, AgeGroup, ExerciseLevel, AdventureZone, ZoneId } from '../../core/types';

// ─── Exercise Bank ────────────────────────────────────────

const exercises: Exercise[] = [
  // ── 4-7 ans : Lettres individuelles ──
  {
    id: 'young-homerow-1',
    level: 'letters-homerow',
    ageGroup: '4-7',
    title: 'Les doigts au repos',
    content: 'f f f j j j f j f j',
    description: 'Découvre les touches F et J — tes index se posent ici !',
  },
  {
    id: 'young-homerow-2',
    level: 'letters-homerow',
    ageGroup: '4-7',
    title: 'Main gauche',
    content: 'f d s q f d s q f d',
    description: 'Entraîne ta main gauche sur la rangée du milieu',
  },
  {
    id: 'young-homerow-3',
    level: 'letters-homerow',
    ageGroup: '4-7',
    title: 'Main droite',
    content: 'j k l m j k l m j k',
    description: 'Entraîne ta main droite sur la rangée du milieu',
  },
  {
    id: 'young-letters-1',
    level: 'letters-single',
    ageGroup: '4-7',
    title: 'Les voyelles',
    content: 'a e i o u a e i o u',
    description: 'Tape les voyelles une par une',
  },
  {
    id: 'young-syllables-1',
    level: 'syllables',
    ageGroup: '4-7',
    title: 'Syllabes simples',
    content: 'fa fe fi fo fu sa se si so su',
    description: 'Combine une consonne et une voyelle',
  },
  {
    id: 'young-words-1',
    level: 'words-simple',
    ageGroup: '4-7',
    title: 'Premiers mots',
    content: 'le la il elle de du',
    description: 'Des petits mots que tu connais déjà !',
  },

  // ── 7-12 ans : Mots et phrases ──
  {
    id: 'older-homerow-1',
    level: 'letters-homerow',
    ageGroup: '7-12',
    title: 'Rangée de repos',
    content: 'fjdk slmq fjdk slmq ghjf ghjf',
    description: 'Maîtrise la rangée principale du clavier AZERTY',
  },
  {
    id: 'older-words-1',
    level: 'words-simple',
    ageGroup: '7-12',
    title: 'Mots courants',
    content: 'le chat est sur le tapis',
    description: 'Tape des mots simples du quotidien',
  },
  {
    id: 'older-words-2',
    level: 'words-simple',
    ageGroup: '7-12',
    title: 'Les animaux',
    content: 'chat chien lapin souris oiseau poisson',
    description: 'Tape les noms des animaux',
  },
  {
    id: 'older-words-3',
    level: 'words-complex',
    ageGroup: '7-12',
    title: 'Mots plus longs',
    content: 'papillon elephant ordinateur chocolat bibliotheque',
    description: 'Des mots avec plus de lettres',
  },
  {
    id: 'older-sentences-1',
    level: 'sentences',
    ageGroup: '7-12',
    title: 'Phrases simples',
    content: 'je suis content de jouer avec toi',
    description: 'Tape une phrase complète',
  },
  {
    id: 'older-sentences-2',
    level: 'sentences',
    ageGroup: '7-12',
    title: 'La nature',
    content: 'les fleurs poussent dans le jardin au printemps',
    description: 'Une phrase sur la nature',
  },
  {
    id: 'older-paragraphs-1',
    level: 'paragraphs',
    ageGroup: '7-12',
    title: 'Petit texte',
    content:
      'il etait une fois un petit chat qui aimait se promener dans le jardin il jouait avec les papillons',
    description: 'Un petit texte à taper en entier',
  },
];

// ─── Adventure Zones ──────────────────────────────────────
// Narrative progression: each zone groups exercises thematically.
// Zones unlock by accumulating stars in the previous zone.
//
// Zones are age-scoped: each age group has its own path with
// progression thresholds tuned to the stars reachable from prior zones.
// Young path max reach: 6+6+6 = 18 ⭐
// Older path max reach: 3+9+6+3 = 21 ⭐

const YOUNG_ZONES: AdventureZone[] = [
  {
    id: 'foret-voyelles',
    name: 'La Forêt des Voyelles',
    description: 'Découvre les voyelles parmi les arbres',
    icon: '🌳',
    color: 'from-green-500 to-emerald-700',
    ageGroup: '4-7',
    requiredStars: 0, // starting zone
    exerciseIds: ['young-letters-1', 'young-homerow-1'],
  },
  {
    id: 'colline-homerow',
    name: 'La Colline du Repos',
    description: 'Tes doigts trouvent leur place',
    icon: '⛰️',
    color: 'from-blue-500 to-cyan-700',
    ageGroup: '4-7',
    requiredStars: 3,
    exerciseIds: ['young-homerow-2', 'young-homerow-3'],
  },
  {
    id: 'village-syllabes',
    name: 'Le Village des Syllabes',
    description: 'Assemble les sons',
    icon: '🏘️',
    color: 'from-yellow-500 to-orange-600',
    ageGroup: '4-7',
    requiredStars: 8,
    exerciseIds: ['young-syllables-1', 'young-words-1'],
  },
];

const OLDER_ZONES: AdventureZone[] = [
  {
    id: 'plaine-touches',
    name: 'La Plaine des Touches',
    description: 'Pose tes doigts sur la rangée de repos',
    icon: '🌾',
    color: 'from-lime-500 to-green-700',
    ageGroup: '7-12',
    requiredStars: 0, // starting zone
    exerciseIds: ['older-homerow-1'],
  },
  {
    id: 'riviere-mots',
    name: 'La Rivière des Mots',
    description: 'Les mots coulent comme l\'eau',
    icon: '🏞️',
    color: 'from-cyan-500 to-blue-700',
    ageGroup: '7-12',
    requiredStars: 3,
    exerciseIds: ['older-words-1', 'older-words-2', 'older-words-3'],
  },
  {
    id: 'montagne-phrases',
    name: 'La Montagne des Phrases',
    description: 'Grimpe au sommet des phrases',
    icon: '🏔️',
    color: 'from-purple-500 to-indigo-700',
    ageGroup: '7-12',
    requiredStars: 8,
    exerciseIds: ['older-sentences-1', 'older-sentences-2'],
  },
  {
    id: 'chateau-paragraphes',
    name: 'Le Château des Textes',
    description: 'Le défi ultime',
    icon: '🏰',
    color: 'from-pink-500 to-rose-700',
    ageGroup: '7-12',
    requiredStars: 14,
    exerciseIds: ['older-paragraphs-1'],
  },
];

export const ADVENTURE_ZONES: AdventureZone[] = [...YOUNG_ZONES, ...OLDER_ZONES];

// ─── Helpers ──────────────────────────────────────────────

export function getExercisesForAge(ageGroup: AgeGroup): Exercise[] {
  return exercises.filter((e) => e.ageGroup === ageGroup);
}

export function getExercisesByLevel(
  ageGroup: AgeGroup,
  level: ExerciseLevel,
): Exercise[] {
  return exercises.filter((e) => e.ageGroup === ageGroup && e.level === level);
}

export function getExerciseById(id: string): Exercise | undefined {
  return exercises.find((e) => e.id === id);
}

/** Get the adventure zones visible to a given age group. */
export function getZonesForAge(ageGroup: AgeGroup): AdventureZone[] {
  return ADVENTURE_ZONES.filter((z) => z.ageGroup === ageGroup);
}

/** Get the recommended next exercise based on current level */
export function getNextExercise(
  ageGroup: AgeGroup,
  completedIds: string[],
): Exercise | undefined {
  const available = getExercisesForAge(ageGroup);
  return available.find((e) => !completedIds.includes(e.id));
}

/** Find which zone an exercise belongs to */
export function getZoneForExercise(exerciseId: string): AdventureZone | undefined {
  return ADVENTURE_ZONES.find((z) => z.exerciseIds.includes(exerciseId));
}

/** Check if a zone is unlocked given total stars earned so far */
export function isZoneUnlocked(zoneId: ZoneId, totalStars: number): boolean {
  const zone = ADVENTURE_ZONES.find((z) => z.id === zoneId);
  if (!zone) return false;
  return totalStars >= zone.requiredStars;
}

// ─── Adaptive Exercise Generator ──────────────────────────
//
// Construit le contenu d'une « Mission Spéciale » qui cible les touches les plus
// faibles de l'enfant (Progress.weakKeys). Stratégie actuelle : « pattern drilling »
// (alternance touche faible / touche d'ancrage, ex. « kf kf kf »), classique en
// isolation de doigt. Les 3 premières touches faibles sont travaillées.

const ANCHOR_KEYS = ['f', 'j'] as const;

/**
 * @param weakKeys - touches à fort taux d'erreur
 * @param ageGroup - '4-7' (séquences courtes) ou '7-12'
 * @returns un texte utilisable comme Exercise.content
 */
export function generateAdaptiveContent(
  weakKeys: string[],
  ageGroup: AgeGroup,
): string {
  // Aucune touche faible détectée : exercice de repos par défaut
  if (weakKeys.length === 0) {
    return ageGroup === '4-7' ? 'f j f j f j' : 'fjdk slmq fjdk slmq';
  }

  const targetCount = ageGroup === '4-7' ? 5 : 10;
  const parts: string[] = [];
  for (const key of weakKeys.slice(0, 3)) {
    // L'ancre doit différer de la touche travaillée (sinon « ff ff ff »)
    const anchor = ANCHOR_KEYS[ageGroup === '4-7' ? 0 : 1] !== key
      ? ANCHOR_KEYS[ageGroup === '4-7' ? 0 : 1]
      : ANCHOR_KEYS.find((a) => a !== key)!;
    for (let i = 0; i < targetCount; i++) {
      parts.push(`${key}${anchor}`);
    }
  }
  return parts.join(' ');
}

/**
 * Build an Exercise object from the adaptive content generator.
 * Used by PlayScreen to launch a "Mission Spéciale".
 */
export function buildAdaptiveExercise(
  weakKeys: string[],
  ageGroup: AgeGroup,
): Exercise {
  return {
    id: `adaptive-${Date.now()}`,
    level: 'letters-all',
    ageGroup,
    title: '🎯 Mission Spéciale',
    content: generateAdaptiveContent(weakKeys, ageGroup),
    description:
      weakKeys.length > 0
        ? `Entraîne les touches : ${weakKeys.slice(0, 3).join(', ').toUpperCase()}`
        : 'Exercice personnalisé',
  };
}

export { exercises };
