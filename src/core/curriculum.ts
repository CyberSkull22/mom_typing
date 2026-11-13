import { SHIFT } from './layout';

export interface Stage {
  name: string;
  /** Caractères découverts à cette étape. */
  keys: string[];
  /** Petite phrase d'ambiance affichée à l'arrivée dans la zone. */
  story: string;
}

/**
 * Ordre d'introduction des touches.
 *
 * Choix de conception (voir docs/FONDEMENTS.md) :
 * - F et J d'abord : ce sont les deux seules touches reconnaissables au toucher (ergots),
 *   donc le point d'ancrage pour taper sans regarder ses mains.
 * - Ensuite on suit la fréquence des lettres en français plutôt que les rangées du clavier,
 *   pour taper de vrais mots dès la 3e étape (la rangée « QSDFGHJKLM » ne permet presque aucun mot).
 * - Deux à quatre nouvelles touches par étape, jamais plus de six.
 */
export const STAGES: Stage[] = [
  { name: 'Les deux phares', keys: ['f', 'j', ' '], story: 'Deux touches ont une petite bosse. Ce sont tes phares : tes index y reviennent toujours.' },
  { name: 'Le rivage', keys: ['s', 'l'], story: 'Deux lucioles dorment au bord de l’eau, juste à côté des phares.' },
  { name: 'Les premières voix', keys: ['e', 'a'], story: 'Avec ces deux-là, les lucioles commencent à dire de vrais mots.' },
  { name: 'Le campement', keys: ['d', 'm'], story: 'Le camp s’éclaire. On y voit de plus en plus loin.' },
  { name: 'Les sentiers', keys: ['i', 'u'], story: 'Deux sentiers montent vers la rangée du haut.' },
  { name: 'La rivière', keys: ['r', 't'], story: 'La rivière passe entre tes deux index.' },
  { name: 'La colline', keys: ['n', 'o'], story: 'Depuis la colline, presque tous les mots sont à portée.' },
  { name: 'Le pont', keys: ['c', 'p'], story: 'Un pont relie les deux côtés de l’île.' },
  { name: 'Les accents', keys: ['é', 'è'], story: 'Tout en haut, deux lucioles portent un accent.' },
  { name: 'La forêt', keys: ['v', 'b', 'g', 'h'], story: 'Quatre lucioles se cachent au cœur de la forêt.' },
  { name: 'Les confins', keys: ['q', 'x', 'y', 'z', 'k', 'w'], story: 'Les lucioles les plus rares vivent aux confins de l’île.' },
  { name: 'Les signes', keys: [',', "'", 'à', 'ç', 'ù', '-'], story: 'Virgule, apostrophe, accents : les signes qui font les vraies phrases.' },
  { name: 'Les hauteurs', keys: [SHIFT, '.', '?'], story: 'Avec la touche Majuscule, tu peux tout écrire.' },
  { name: 'Les chapeaux', keys: ['ê', 'â', 'î', 'ô', 'û'], story: 'Une touche pour le chapeau, une pour la lettre : ê, â, î, ô, û.' },
];

/** Tous les caractères disponibles jusqu'à l'étape donnée (incluse). */
export function charsetFor(stage: number): Set<string> {
  const set = new Set<string>();
  for (let i = 0; i <= Math.min(stage, STAGES.length - 1); i++) for (const k of STAGES[i].keys) set.add(k);
  return set;
}

/** Nom prononçable d'une touche, pour la synthèse vocale et les consignes. */
export function keyName(k: string): string {
  if (k === ' ') return 'espace';
  if (k === SHIFT) return 'majuscule';
  if (k === ',') return 'virgule';
  if (k === "'") return 'apostrophe';
  if (k === '-') return 'tiret';
  if (k === '.') return 'point';
  if (k === '?') return "point d'interrogation";
  return k;
}
