# Camp d'hiver

Web app pour téléphone : 9 semaines de préparation physique, du lundi 30 novembre 2026 au dimanche 31 janvier 2027. Muscu, boxe, assiette, pas, sommeil, compléments.

En ligne : https://neutreph.github.io/camp/ (à ajouter sur l'écran d'accueil). Les données restent sur le téléphone (localStorage, photos de bilan dans IndexedDB) ; rien n'est envoyé.

## Ce qu'elle fait

- **Jour** : compte à rebours, score sur 100 (croix sur le mur à 75), séance du jour, pesée, pas, sommeil, eau, compléments, défi de la semaine.
- **Séance** : carnet de muscu (charges conseillées par double progression, chrono de repos, exercices de remplacement), rounds guidés pour shadow, corde, sac et fractionné, journal des cours de boxe, mobilité épaules-coudes-poignets.
- **Assiette** : cibles calculées (Mifflin-St Jeor, déficit selon le point de départ, protéines 2,4 g par kg de masse maigre), plan de 4 repas qui change chaque jour avec les grammes, options « dehors », écarts, boissons et caféine, liste de courses sur 7 jours. Estimation d'un repas en photo via l'app Claude : l'appli copie la demande, on colle la réponse, les chiffres se remplissent.
- **Progrès** : mur des 63 jours, courbe de poids lissée, bilan du dimanche (photos, tour de taille, ajustement automatique des calories), records.
- **Coach** : l'appli prépare un message avec les 7 derniers jours et la question, à coller dans l'app Claude. Journal de ressentis, voyages (les séances passent en version maison sans salle).

## Code

- `src/data/` : exercices, séances, aliments et recettes, textes du programme.
- `src/engine/` : logique pure (planning, nutrition, score, progression, entraînement), testée par `npm test`.
- `src/store/` : données (localStorage) et photos (IndexedDB).
- `src/ui/` : écrans React.
- `src/claude/` : messages préparés pour Claude, et le chemin « artefact » (coach intégré par la capacité `sample`) gardé pour la version Claude.
- `src/lib/sound.js` : sons repris de Top Chrono. `src/sw.js` : hors ligne.

## Commandes

```bash
npm test            # tests du moteur
npm run typecheck   # TypeScript
npm run build       # site/ : la web app
npm run deploy      # tests, construction, envoi de site/ sur la branche gh-pages
npm run icons       # régénère les icônes (Pillow)
```

Aperçu local : `python3 -m http.server 4620 --directory site`. Le service worker est coupé sur localhost (ajouter `?sw` pour le tester). Pour tester une autre date : `localStorage["camp-hiver.date"] = "2026-12-24"`.
