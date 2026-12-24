# CSC-1.8 — Recette navigateur isolée

Profil : `.local/csc-1/browser-profile-recette`  
Flag v2 : activé uniquement sur ce profil  
Origine : `http://localhost:3001`  
Actions : DOM. Vérifications stockage : IndexedDB indépendante de l’affichage.  
Artefact : `.local/csc-1/dumps/RECETTE.json`  
Captures : `recette-after-add.png`, `recette-final.png`

| # | Action | Observé |
|---|---|---|
| 1 | ouvrir profil isolé | origine 3001, flag 1 |
| 2 | Sport → Calendrier | calendrier visible |
| 3 | jour non entraîné | 2026-12-21 |
| 4 | maladie + note | mémoire + store dédié `maladie` révision 1 |
| 5 | confirmation persistance | agrégat et store |
| 6–7 | reload | justification conservée |
| 8 | autre onglet | Récap ouvert |
| 9 | séance fixture indépendante | coche fixture |
| 10–11 | retour calendrier | justification conservée |
| 12–13 | modifier motif | `flemme`, révision 2 |
| 14 | Récap | ouvert |
| 15 | propagation | justification toujours présente ; invalidation clé prouvée unitairement, formules inchangées |
| 16–18 | fermer / rouvrir même profil | `flemme` + note conservées, store révision 2 |
| 19 | suppression volontaire | mémoire vide, tombstone |
| 20–21 | reload | suppression effective, tombstone révision 3 |
| 22–23 | ancienne projection injectée | `resurrected: false` |
| 24 | empreintes fixture | coche séance test intacte |

Pré-correctif : ajout DOM OK, reload patrimoine vide perdait la justification.  
Post-correctif flag off : `POST_FIX_EMPTY_RELOAD` conserve.  
Legacy isolé : formats historiques + swap.

Non rejoué en DOM : swap Today, multi-onglets, export Paramètres, 8 fenêtres × justification rétroactive.
