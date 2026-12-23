# CSC-0.1 — Options d’architecture CSC-1

Aucune option n’est implémentée.

## Option A — Renforcer l’agrégat existant

Garder `dayJustifications` dans `workouts`, corriger `cleanJustifications`, `saveToDB`, `hasWorkoutContent`, overlay, cache.

- Robustesse : moyenne, toujours couplée aux réécritures d’agrégat
- Compatibilité historique : haute
- Migration : faible
- Écritures obsolètes : risque inchangé si save complet
- Suppressions volontaires : à distinguer explicitement
- Mobile : simple si le contrat d’agrégat est partagé
- Deux sources de vérité : non
- Complexité : plus faible

## Option B — Store dédié

Nouveau store, garanties inspirées de `workoutSessions`, sans modifier la persistance des séances.

- Robustesse : haute
- Compatibilité : nécessite lecture duale
- Migration : moyenne, risque R3 si mal isolée
- Écritures obsolètes : meilleures si écriture par date
- Mobile : contrat nouveau à partager
- Deux sources : oui pendant la transition
- Complexité : plus haute

## Option C — Store dédié + projection de compatibilité

Source de vérité dédiée ; projection temporaire vers `dayJustifications` pour les consommateurs actuels.

- Robustesse : haute
- Compatibilité consommateurs : haute
- Risque principal : divergence store / projection
- Réversibilité : bonne si journal de migration
- Mobile : peut lire la projection puis le store
- Épisodes futurs : plus naturels sur store dédié

## Option D — Journal append-only + vue matérialisée

Chaque déclaration est un événement ; l’état courant est dérivé. Plus lourd que nécessaire pour CSC-1.

## Comparaison courte

| Critère | A | B | C | D |
|---|---|---|---|---|
| Robustesse | moyenne | haute | haute | très haute |
| Risque migration | faible | moyen | moyen | élevé |
| Compatibilité actuelle | haute | moyenne | haute | moyenne |
| Deux vérités | non | oui transitoire | oui contrôlé | non si vue unique |
| CSC-1 tenable | oui | oui | oui | trop large |

## Recommandation

**Cible : option C.**  
CSC-1 commence par les garanties (écriture confirmée, plus de `{}` silencieux, plus de drop `createdAt`, cache), avec projection `dayJustifications` obligatoire tant que les consommateurs lisent l’agrégat.  
L’option A seule laisse les justifications exposées aux saves complets.  
L’option B sans projection casserait les consommateurs.  
Ne pas copier l’implémentation exacte des séances ; reprendre leurs garanties (écriture par jour, relecture indépendante, pas de nettoyage destructif au load).
