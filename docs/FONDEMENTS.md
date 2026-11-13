# Fondements, paris et limites

Ce document sépare trois choses : ce que disent les sources, ce qui est un choix de conception,
et ce qu'on ne sait pas. Il n'a pas été relu par un professionnel de santé.

## 1. Ce que disent les sources

**Le clavier compense la dysgraphie seulement s'il est automatisé.** Si l'enfant doit chercher ses touches,
il reste en double tâche, exactement comme avec le stylo. C'est l'argument central de l'ergothérapeute
C. Le Lostec ([ACFOS](https://www.acfos.org/wp-content/uploads/base_doc/surdite_motricite/revue24_je07_troublesgraphismes_lelostec.pdf)).
→ Le jeu vise la justesse sans regarder, puis la fluidité ; pas le score.

**Taper n'est pas automatiquement plus rapide qu'écrire.** Dans une étude sur 48 élèves de CM1–CM2 dont 17
avec TDC, la frappe était plus lente que l'écriture manuscrite dans les deux groupes, et les auteurs doutent
que le clavier soit une bonne adaptation pour les scripteurs lents
([résumé](https://cris.huji.ac.il/en/publications/keyboarding-and-handwriting-in-school-students-with-developmental/)).
Une étude plus ancienne sur 4 enfants avec TDC trouve davantage de texte produit et plus de motivation, mais
aucun n'atteint sa vitesse manuscrite ([résumé](https://informahealthcare.com/doi/abs/10.1300/J006v28n01_02)).
Les effectifs sont très faibles.
→ L'espace adulte compare la vitesse au clavier à la vitesse **à la main de l'enfant lui-même**. C'est le
seul seuil qui ait un sens ; le jeu n'affiche aucune « norme par âge ».

**Le clavier demande moins de précision motrice que l'écriture, mais l'apprentissage est long** chez l'enfant
avec TDC, et possible dès le CE1–CE2
([CanChild](https://centreconnexions.org/wp-content/uploads/2019/02/DCD_To_Write_Or_To_Type.pdf)).

**Bénéfice sur la frustration** : un cas unique (garçon de 9 ans, TDAH + dysgraphie) montre moins de
frustration et une meilleure attitude face au travail écrit
([PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11665252/)). Un cas, pas une preuve.

**La méthode « dix doigts » n'est pas une condition de la vitesse.** Sur 30 adultes filmés en capture de
mouvement, les autodidactes atteignent des vitesses comparables aux dactylos formés. Ce qui prédit la
performance : une touche toujours frappée par le même doigt, la préparation des frappes suivantes, et peu de
déplacement des mains (Feit, Weir & Oulasvirta, CHI 2016,
[article](https://userinterfaces.aalto.fi/how-we-type/resources/HowWeType_CHI16.pdf)). Ce sont des adultes
sans trouble moteur : l'extrapolation aux enfants est la nôtre.
Un guide de pratique recommande, en cas de difficulté de motricité fine, de privilégier la connaissance de
l'emplacement des lettres plutôt que le bon doigt
([HSN Sudbury](https://hsnsudbury.ca/Portals/2/Adaptations%20de%20l'ordinateur.pdf)).
→ Réglage « doigté libre ». Le jeu ne peut de toute façon pas voir quel doigt appuie.

**Aucune forme de feedback n'a montré sa supériorité dans le TDC**, et la littérature est jugée limitée et de
faible qualité (Welsby et al., 2024,
[Frontiers in Pediatrics](https://frontiersin.org/articles/10.3389/fped.2024.1327445/full)).
→ Le feedback du jeu (note, lueur, aide qui apparaît) est un choix de design, pas une prescription.

**Un espacement large des lettres aide la lecture d'enfants dyslexiques** : 74 enfants de 8 à 14 ans,
précision doublée, vitesse +20 %, sur une séance (Zorzi et al., PNAS 2012,
[compte rendu](https://m.medicalxpress.com/news/2012-06-wider-letter-spacing-dyslexics.html)).
→ Texte espacé par défaut, désactivable. Aucune police « spéciale dys » n'est embarquée.

**Le précédent Poppins.** Poppins est un dispositif médical pour la dyslexie, évalué par essais : l'essai
randomisé de la version précédente (154 enfants) n'a pas atteint la significativité en intention de traiter ;
l'étude de Poppins lui-même (38 enfants, 5 × 20 min par semaine pendant 8 semaines) n'a pas de groupe
contrôle ([JMIR Serious Games](https://games.jmir.org/2025/1/e76435),
[avis UNADREO](https://fno.fr/wp-content/uploads/2024/04/Avis-de-lUNADREO-sur-la-plateforme-POPPINS.pdf)).
Lucioles n'a rien de tout cela. On en retient un format (séances courtes, plusieurs fois par semaine) et
l'idée que la musique porte le geste.

## 2. Paris de conception (non prouvés)

| Choix | Raison | Ce qui le réfuterait |
|---|---|---|
| F et J d'abord | Seules touches reconnaissables au toucher | Les enfants ne sentent pas l'ergot ou s'y perdent |
| Ordre par fréquence des lettres, pas par rangée | De vrais mots dès la zone 3 ; la rangée QSDFGHJKLM n'en permet presque aucun | Trop de déplacements trop tôt pour des enfants avec TDC |
| Erreur bloquante, sans effacement | Pas de punition, pas de double tâche avec la touche Retour arrière | L'enfant n'apprend pas à se corriger, compétence nécessaire en classe |
| Musique menée par l'enfant, pas de tempo imposé | Le TDC s'accompagne souvent de difficultés de synchronisation ; suivre un métronome risque de mettre en échec | Un tempo externe améliore en réalité la régularité |
| Aide qui s'estompe (immédiate, puis après 2 s, puis 4 s) | Guidage sans erreur au début, puis rappel en mémoire | Délais inadaptés : trop d'aide ou trop d'attente |
| Seuils de maîtrise (80 % sur 10 frappes ; 90 % et 1,1 s sur 20) | Arbitraires, regroupés dans `src/core/mastery.ts` | Des enfants bloqués sur une zone, ou qui avancent sans savoir |
| Séances de 10 minutes | Format court et fréquent ; **aucune source trouvée** sur la durée optimale pour le clavier chez l'enfant avec TDC | Données contraires |
| Ni boutique, ni monnaie, ni série quotidienne | La récompense est la carte qui s'allume, donc le progrès réel | Les enfants décrochent faute de carotte |

## 3. Limites connues

- **Jamais testé avec un enfant.** Le plaisir de jeu est une hypothèse.
- Le jeu ne voit ni les doigts ni le regard : il ne peut pas vérifier que l'enfant ne regarde pas ses mains.
- Les phrases sont proposées en minuscules et sans point avant la zone des majuscules : discutable pour des
  enfants qui ont aussi des difficultés d'orthographe.
- Pas de correction (Retour arrière), pas de chiffres, pas de dictée longue, pas de prise de notes : le
  transfert vers le travail scolaire reste à faire hors du jeu.
- AZERTY PC uniquement. Pas de BÉPO, pas de QWERTZ, pas de disposition Mac vérifiée.
- La voix dépend des voix françaises installées sur l'ordinateur.
- Les accents circonflexes reposent sur la touche morte, dont le comportement varie selon navigateur et système.
