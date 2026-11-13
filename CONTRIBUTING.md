# Contribuer à Lucioles

## Sans écrire de code

- **Vous avez fait jouer un enfant** : ouvrez une issue en décrivant son âge, son profil (sans donnée
  identifiante), ce qui a accroché, ce qui a bloqué. C'est le retour le plus utile au projet.
- **Vous êtes professionnel de santé ou enseignant** : relisez [docs/FONDEMENTS.md](docs/FONDEMENTS.md) et
  contestez ce qui doit l'être, sources à l'appui.
- **Ajouter des mots ou des phrases** : tout est dans `src/core/words.ts`. Le jeu place automatiquement
  chaque mot au bon moment du parcours. Mots courants, orthographe vérifiée, adaptés à des 7–14 ans.

## Avec du code

```bash
npm install
```

```bash
npm test
```

```bash
npm run build
```

Règles :

1. La logique va dans `src/core/`, sans dépendance à React, avec un test.
2. Pas de nouvelle dépendance d'exécution sans discussion : le jeu doit rester léger et auditable.
3. Aucun appel réseau, aucune télémétrie, aucune ressource chargée depuis un CDN.
4. Aucun fichier image, son ou police dont la licence n'est pas compatible et indiquée.
5. Pas de mécanique qui punit (vies, chrono imposé, séries à ne pas casser) ni de monnaie/boutique.
6. Toute affirmation « médicale » dans le jeu ou la documentation doit citer sa source, ou être présentée
   comme un choix de conception.
