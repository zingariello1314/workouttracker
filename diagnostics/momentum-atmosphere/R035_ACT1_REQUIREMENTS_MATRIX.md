# R035-ACT.1 — Matrice

Recette : `scripts/atmosphere/r035_act1_recipe.mjs`  
Preuve : `proof/r035_act1_recipe.json` — `ok: true`  
Entrée : `http://localhost:3001/` sans URL Lab  
Compte : isolé

| ID | Résultat |
|---|---|
| MODE-01 | PASS — Atmosphere sélectionnable sans PIN |
| MODE-02 | PASS — écran immersif sans PIN |
| MODE-03 | PASS — retour sans code |
| MODE-04 | PASS — indication d’absence de protection |
| MODE-05 | PASS — Atmosphere + PIN 4 |
| MODE-06 | PASS — Atmosphere + PIN 6 |
| MODE-07 | PASS — Atmosphere + code texte |
| MODE-08 | PASS — aucun contournement d’App Lock actif |
| MODE-09 | PASS — retrait volontaire du code, Atmosphere conservé |
| MODE-10 | PASS — Loading sans PIN |
| MODE-11 | PASS — Loading avec PIN |
| MODE-12 | PASS — Welcome sans PIN |
| MODE-13 | PASS — Welcome avec protection |
| MODE-14 | PASS — scène commune |
| MODE-15 | PASS — politique scènes distinctes persistée |
| MODE-16 | PASS — persistance après reload |
| MODE-17 | PASS — retour historique, UI alignée |
| MODE-18 | PASS — pack isolé non reconstruit ; scène personnelle non ouverte |
| MODE-19 | PASS — overlay de verrouillage au premier plan |
| MODE-20 | PASS — fallback sans bypass |
| ACT1-03 | PASS |
| ACT1-15 | PASS |
| ACT1-18 | PASS |
| ACT1-20 | PASS |
| ACT1-21 | PASS |
| ACT1-28 | PASS |
| ACT1-35 | PASS |
| ACT1-36 | PASS |
| ACT1-34 Edge 18/18 | acquis campagne précédente, 3001 et 4173 |

Non rejoué dans cette passe : idle chronométré, mutation Studio personnelle, inspection live du pack `scene-music-mxjvjhfc` (interdit d’ouvrir le stockage personnel en écriture ; lecture isolée impossible hors profil utilisateur).
