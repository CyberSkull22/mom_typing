# MomTyping — Design Spec

Application éducative, ludique et médicale pour apprendre aux enfants (4-12 ans) à bien taper au clavier. Combine rééducation motrice fine et prévention ergonomique dans un univers gamifié.

## Contexte

Les enfants utilisent de plus en plus les ordinateurs mais apprennent rarement à taper correctement. Les enfants avec des difficultés motrices (dyspraxie, hémiplégie) n'ont pas d'outils adaptés. MomTyping comble ce manque avec une app ludique utilisable en autonomie à la maison ou encadrée par un professionnel de santé.

## Utilisateurs

| Rôle | Accès | Besoin principal |
|------|-------|------------------|
| **Enfant** (4-7 / 7-12 ans) | Interface ludique | Apprendre à taper en s'amusant |
| **Parent** | Dashboard simplifié | Suivre la progression, contrôler le temps d'écran |
| **Thérapeute** | Dashboard clinique | Configurer des exercices ciblés, suivre l'évolution motrice, exporter des rapports |

## Architecture

**Monolithe modulaire** — une seule app React avec des modules bien séparés.

**Stack technique :**
- React 18 + TypeScript
- Vite + vite-plugin-pwa (PWA installable, mode hors-ligne)
- Zustand (state management léger, un store par module)
- Dexie.js (IndexedDB — stockage local-first)
- Tailwind CSS (styles utilitaires)
- Framer Motion (animations enfants)
- React Router v7 (routing par rôle)
- Vitest + Testing Library (tests)

**Plateforme :** App web + PWA (fonctionne hors-ligne, installable sur desktop).

**Données :** Local-first (IndexedDB). La sync cloud est prévue en Phase 2 mais n'est pas dans le scope initial.

## Structure du projet

```
src/
├── core/
│   ├── engine/        # Capture clavier, scoring, feedback temps réel
│   ├── metrics/       # Calcul WPM, précision, analyse par doigt, fatigue
│   └── types/         # Types TypeScript partagés (Session, Profile, etc.)
├── features/
│   ├── child/         # Interface enfant — exercices, parcours adaptatif
│   ├── parent/        # Dashboard parent — progression, contrôles
│   ├── therapist/     # Dashboard thérapeute — patients, rapports, config
│   ├── gamification/  # Aventure, badges, mini-jeux, avatar, XP
│   └── medical/       # Ergonomie, rééducation, alertes, pauses
├── data/
│   ├── db.ts          # Schéma Dexie.js, migrations
│   └── stores/        # Zustand stores (un par domaine)
├── ui/                # Composants partagés (clavier visuel, boutons, modals)
├── hooks/             # Hooks React réutilisables
└── assets/            # Images, sons, animations
```

## Module 1 — Moteur de frappe (`core/engine`)

Le cœur technique de l'application.

**Métriques captées en temps réel par session :**

| Métrique | Description | Utilisation |
|----------|-------------|-------------|
| Vitesse | WPM (7-12 ans) ou lettres/min (4-7 ans) | Score, progression |
| Précision | % touches correctes + classification d'erreurs (substitution, omission, inversion) | Score, zones faibles |
| Doigts | Doigt attendu vs timing réel (heuristique) | Rééducation, feedback visuel |
| Temps de réaction | Délai affichage → frappe par touche | Indicateur fluidité |
| Fatigue | Détection baisse perf sur fenêtre glissante | Suggestion de pause |
| Zones faibles | Touches avec taux d'erreur élevé | Exercices ciblés automatiques |

**Keystroke brut stocké :** `{ key, expectedKey, finger, timestamp, correct }` — permet au thérapeute de "rejouer" une session.

## Module 2 — Interface enfant (`features/child`)

**Parcours adaptatif par tranche d'âge :**

| Aspect | 4-7 ans | 7-12 ans |
|--------|---------|----------|
| Contenu | Lettres → syllabes | Mots → phrases → textes |
| Clavier visuel | Toujours visible, géant, coloré par doigt | Optionnel, masquable |
| Guidance | Audio (pas besoin de lire) | Textuelle + visuelle |
| Sessions | 3-5 min | 5-15 min |
| Feedback | Jamais négatif, encouragement constant | Score détaillé, combos, défis |

**Clavier visuel AZERTY :** Chaque touche colorée par zone de doigt (auriculaire = rouge, annulaire = orange, majeur = vert, index = bleu). La touche active s'illumine. Le doigt à utiliser est indiqué visuellement.

## Module 3 — Gamification (`features/gamification`)

Trois piliers motivationnels combinés :

### Aventure narrative
- Monde à explorer (forêt, océan, espace…)
- Compagnon animal qui évolue avec la progression
- Chapitres débloqués en atteignant des paliers
- L'enfant tape les dialogues pour avancer dans l'histoire

### Collection & récompenses
- Étoiles par exercice (1-3 selon performance)
- Badges de maîtrise (ex: "Roi du E" après 95% précision)
- Personnalisation avatar et compagnon (objets débloqués)
- Streak quotidien/hebdo

### Mini-jeux
- Course de lettres (vitesse)
- Piano à lettres (rythme)
- Mots croisés tapés (vocabulaire)
- Défense de mots (taper avant impact)

**Boucle :** Exercice → Score + Étoiles → XP + Badge → Niveau ↑ → Nouveau contenu/chapitre

## Module 4 — Module médical (`features/medical`)

### Rééducation motrice fine
- Exercices ciblés par doigt ou main spécifique
- Répétition espacée (spaced repetition) sur les touches faibles
- Difficulté ajustable par le thérapeute
- Graphes d'évolution motrice dans le temps
- Tags cliniques : dyspraxie, hémiplégie, retard moteur

### Prévention ergonomique
- Rappels de posture (visuels + audio, périodiques)
- Pauses actives suggérées (mini exercices d'étirement)
- Règle 20-20-20 (repos des yeux toutes les 20 min)
- Détection de fatigue → pause douce automatique
- Limite de temps configurable par parent ou thérapeute

## Module 5 — Dashboard parent (`features/parent`)

- **Vue principale :** résumé hebdomadaire (temps passé, exercices faits, progression vitesse/précision)
- **Contrôles :** limite temps quotidien, activer/désactiver mini-jeux, ajuster difficulté
- **Notifications :** alertes inactivité ("3 jours sans pratique"), badges obtenus, objectifs atteints
- **Multi-enfants :** gérer plusieurs profils enfants depuis un même accès parent

Protégé par un code PIN simple (pas d'auth lourde en local-first).

## Module 6 — Dashboard thérapeute (`features/therapist`)

- **Liste patients :** vue par patient avec tag pathologie, dernière activité, tendance
- **Configuration exercices :** créer des parcours personnalisés, cibler doigts/mains, ajuster difficulté
- **Rapports cliniques :** graphes d'évolution, comparaison inter-sessions, export PDF pour dossier médical
- **Notes & annotations :** annoter les sessions, ajouter des observations cliniques par patient

Protégé par mot de passe. En Phase 2 (sync cloud), le thérapeute accédera aux données de ses patients à distance.

## Modèle de données

4 tables IndexedDB (Dexie.js) :

### `profiles`
```typescript
{
  id: string           // uuid
  name: string
  age: number
  role: 'child' | 'parent' | 'therapist'
  ageGroup: '4-7' | '7-12'
  avatar: AvatarConfig
  settings: UserSettings
  parentId?: string    // FK pour lier enfant → parent
  therapistId?: string // FK pour lier enfant → thérapeute
  createdAt: Date
}
```

### `sessions`
```typescript
{
  id: string           // uuid
  profileId: string    // FK → profiles
  type: 'exercise' | 'minigame' | 'rehab'
  exerciseId: string   // quel exercice/jeu
  startedAt: Date
  duration: number     // ms
  wpm: number
  accuracy: number
  keystrokes: KeystrokeData[]
  fatigueScore: number
  stars: 0 | 1 | 2 | 3
}
```

### `progress`
```typescript
{
  profileId: string    // FK → profiles (unique)
  level: number
  xp: number
  storyChapter: number
  badges: string[]
  unlockedItems: string[]
  weeklyStreak: number
  weakKeys: string[]   // touches à travailler
}
```

### `medicalNotes`
```typescript
{
  id: string           // uuid
  profileId: string    // FK → profiles (patient)
  therapistId: string  // FK → profiles (thérapeute)
  sessionId?: string   // FK → sessions (optionnel)
  tags: string[]       // dyspraxie, hémiplégie, etc.
  note: string
  createdAt: Date
}
```

**Flux de données :** Frappe clavier → Engine (métriques temps réel) → IndexedDB (Dexie.js) → Zustand stores → Composants React

## Phases de livraison

### Phase 1 (MVP)
- Moteur de frappe avec métriques de base (WPM, précision)
- Clavier visuel AZERTY coloré par doigt
- Parcours adaptatif 4-7 / 7-12 ans (exercices de lettres → mots)
- Système de progression basique (étoiles, niveaux, XP)
- Stockage local IndexedDB
- PWA installable

### Phase 2
- Gamification complète (aventure narrative, mini-jeux, badges)
- Module médical (rééducation, alertes ergonomiques, pauses)
- Dashboard parent avec contrôles
- Dashboard thérapeute avec rapports

### Phase 3
- Sync cloud optionnelle
- Export PDF des rapports cliniques
- Compagnon animal évolutif
- Personnalisation avatar avancée

## Vérification

Pour tester les changements end-to-end :

1. `npm run dev` — lancer en local, vérifier que l'app charge
2. Tester le moteur de frappe : taper des lettres, vérifier le feedback visuel et les métriques
3. Tester le parcours adaptatif : vérifier que le contenu s'adapte au profil âge
4. Tester le clavier visuel : vérifier les couleurs par doigt et l'illumination
5. Tester la PWA : build + serve, vérifier le mode hors-ligne
6. `npm run test` — lancer les tests unitaires
7. `npm run build` — vérifier que le build production réussit
