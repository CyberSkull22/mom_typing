/**
 * Contenu français du jeu. Le jeu ne choisit jamais ces mots « à la main » :
 * il filtre automatiquement ceux qui ne contiennent que des touches déjà découvertes.
 * Ajouter un mot ici suffit donc à l'intégrer au bon moment de la progression.
 *
 * Contenu sous licence CC BY-SA 4.0 (voir README).
 */

const RAW = `
le la les un une des de du et il elle ils elles on je tu nous vous me te se sa son ses ma mon mes ta ton tes
ce cette ces qui que quoi quand comment pourquoi oui non ne pas plus bien mal avec sans pour par sur sous dans
chez vers entre mais ou donc car si est as es a ai suis sont

sel selle salle sale lasse fa elles dame dames malade salade lame femme flamme dalle malle fade jade
fil file lime midi lui sud mule dessus ami amie amis salut samedi jeudi film jeu feu lu su seul seule milieu jus
famille fille aile ailes amuse mille sali fuseau

rat rue tard tire dire mari rire terre mur dur lire tasse mardi tarte lettre mettre frite fruit tirer rester
dessert mer utile fleur sueur ruelle allumer mur stade radis rideau tissu astre futur satellite

nom note rond monde moto dos nord notre donner sonner dormir jour joue jouer journal fou roue route tout soir noir
sol soleil lune matin main lion ours souris lundi forte rose tomate foot nuit nid animal tortue an fin enfant
dent danser manteau moulin sirène mouton dinosaure fantôme

chat chien cheval canard classe école cuisine citron carotte chocolat sucre court calme lac ciel nuage cinq cent
pain papa père petit poule poisson pomme poire porte pont pied pouce pluie printemps page phrase piano pirate
patate pizza propre plein parler prendre porter planète place parc copain capitaine secret carte

bébé été école idée année étoile fée zéro léopard éléphant téléphone vélo forêt fusée comète trésor épée café
mère père frère rivière lumière règle zèbre crème mystère planète sorcière

vache vent vert violet vite vide ville village voir venir vouloir savoir avoir avion vague voyage
bleu blanc bon bonne beau belle bras bouche banane beurre bonbon ballon balle bus bateau boire robot arbre
grand gros gris glace garçon girafe singe tigre jambe orage neige montagne magie dragon galaxie manga gomme
hibou chouette hiver heure huit histoire cahier herbe haut

quatre musique quel quelle quinze
six dix deux yeux voix noix taxi exemple
yaourt yoga stylo crayon pays noyau
nez douze onze treize assez gaz zoo pizza
kiwi koala ski kayak judo kilo karaté
wagon web wifi kiwi

où là déjà voilà ça leçon façon glaçon français reçu maçon

lapin renard loup baleine dauphin fourmi abeille papillon luciole oiseau
maison jardin chemin plage route toit lit table chaise lampe salon
lait eau riz soupe fromage miel fraise cerise orange crêpe
doigt ventre oreille cheveux
rouge jaune marron joli long chaud froid doux lent fort faible neuf vieux jeune sage
semaine mois minute automne étoile
trois sept vingt
aller faire pouvoir écrire taper courir sauter chanter manger rire écouter regarder aimer ouvrir fermer
livre cartable clavier touche écran mot image dessin jouet train auto ninja

être tête fête bête fenêtre rêve même prêt forêt
âge gâteau pâtes château
île dîner
drôle hôtel côté bientôt
sûr août goûter
`;

/** Petits groupes de mots : utiles pour l'espace, la virgule, l'apostrophe, les majuscules. */
const PHRASES = [
  'le sel',
  'la salle',
  'elle a',
  'la fée',
  'il a',
  'il est',
  'tu as',
  'je suis',
  'le chat',
  'la lune',
  'un ami',
  'une amie',
  'mon ami',
  'à la mer',
  'à midi',
  'à toi',
  'où ça',
  "l'ami",
  "l'eau",
  "l'île",
  "j'ai",
  "j'aime",
  "c'est",
  "c'est ça",
  "d'accord",
  "aujourd'hui",
  "l'école",
  "n'est-ce pas",
  'oui, non',
  'un, deux, trois',
  'bleu, blanc, rouge',
  'lundi, mardi',
  'ici, là',
  'toi, moi',
  'arc-en-ciel',
  'grand-père',
  'grand-mère',
  'peut-être',
  'est-ce que',
  'où vas-tu',
  'Oui.',
  'Non.',
  'Et toi ?',
  'Qui ?',
  'Où ?',
  'Ah bon ?',
  'Salut Léo.',
  'Paris',
  'Lyon',
  'Lille',
  'Nice',
  'France',
  'Europe',
  'Terre',
  'Mars',
  'Marie',
  'Léo',
  'Zoé',
  'Emma',
  'Hugo',
  'Lina',
  'Noé',
  'Jade',
  'Louis',
  'Alice',
  'Adam',
  'Inès',
];

export const WORDS: string[] = [...new Set([...RAW.split(/\s+/).filter(Boolean), ...PHRASES])];

/**
 * Phrases complètes. Avant l'étape des majuscules, elles sont proposées en minuscules
 * et sans ponctuation finale (voir prepareSentence).
 */
export const SENTENCES: string[] = [
  'La lune est ronde.',
  'Elle a une amie.',
  'Il note un mot.',
  'Tout est en ordre.',
  'La terre est ronde.',
  'La souris sort de son trou.',
  'Nous sommes sur la route.',
  'Le soleil se montre.',
  'Une nuit sans lune.',
  'Tu as un ami formidable.',
  'Le lion dort.',
  'Le chat dort sur le lit.',
  'Une luciole danse dans la nuit.',
  'Mon ami a un vélo rouge.',
  'Il pleut sur le jardin.',
  'Le pirate cache une carte.',
  'Le train part à midi.',
  'La fusée monte vers les étoiles.',
  'Le robot range sa chambre.',
  'Je tape sans regarder mes mains.',
  'Les lucioles éclairent le chemin.',
  'Il y a un trésor sous le pont.',
  'Papa prépare une tarte aux pommes.',
  'Le hibou regarde la lune.',
  'La tortue avance sans se presser.',
  'Le vent pousse les nuages gris.',
  'Mes doigts connaissent le chemin.',
  'Chaque touche a sa lumière.',
  'Le koala dort dans son arbre.',
  'Zoé joue du piano.',
  'Le ninja saute sans un bruit.',
  'La comète file dans le ciel noir.',
  'Je suis fier de mes progrès.',
  'Nous allons à la plage samedi.',
  'Tu as vu le dragon ?',
  'Où est passé mon stylo ?',
  'Quel est ton animal favori ?',
  "J'aime lire le soir.",
  "C'est un secret, ne le dis à personne.",
  'Demain, nous irons voir la mer.',
  'La nuit, tout le clavier brille.',
  'Un petit pas, puis un autre.',
  'Le lion a faim, il cherche son repas.',
  'Lundi, il y a sport.',
  "Aujourd'hui, j'écris sans regarder.",
  'Le renard court dans la forêt.',
  'Le château est caché sur une île.',
  'Ce soir, on fête la fin de la nuit.',
  "J'ai rêvé d'une forêt de lucioles.",
];
