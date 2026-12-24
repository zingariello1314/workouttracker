# R035-ACT — Matrice des exigences

| ID | Exigence | Statut | Preuve |
|---|---|---|---|
| ACT-01 | Paramètres réels sans Lab | PASS | recette + UI quotidienne |
| ACT-02 | Sélection persistante | PASS isolé | `r035_act_recipe.json` |
| ACT-03 | Scène active | PASS code / pack compte | store + settings |
| ACT-04 | Studio depuis Momentum | PASS | `r035_act_03_studio.png` |
| ACT-05 | Modif Studio | PARTIAL | Studio ouvert ; rename non rejoué ici |
| ACT-06 | Lock réel Atmosphere | PASS isolé | `r035_act_04_lock.png` |
| ACT-07 | Lock Sport | PARTIAL | non rejoué dans R035-ACT |
| ACT-08 | Lock auto | PARTIAL | mécanismes App Lock inchangés |
| ACT-09 | Unlock valide | PASS | recette |
| ACT-10 | Code incorrect | PASS | recette |
| ACT-11 | Retour onglet | PARTIAL | non rejoué ici |
| ACT-13 | Reload pendant lock | PASS | `r035_act_06_reload_locked.png` |
| ACT-14 | Préférence après reload | PASS isolé | R034-ACT + statut UI |
| ACT-15/16 | Scène personnelle | PASS lecture | pack `scene-music-mxjvjhfc` intact |
| ACT-17 | Pas de contournement | PASS R034-ACT | non régressé volontairement |
| ACT-18 | Isolation comptes | PASS unit | `sceneStore.userScope.test.js` |
| ACT-19 | Fallback graphique | PARTIAL | stratégie en place, crash non injecté |
| ACT-20 | Retour historique | PASS | `r035_act_07_historical.png` |
| ACT-22 | Edge 18/18 | PASS | `r035_act_edge_verify.json` 3001 ; `r035_act_edge_4173.json` 4173 ; baselines R034/R035 intactes |
| ACT-24 | Pas de mutation perso | PASS | lecture seule |
| ACT-25 | Sans Lab | PASS | URL `/` |
| ENV-01 | Origines cartographiées | PASS | `R035_ACT_ENVIRONMENT_DIFF.md` |
| ENV-02 | Transfert non destructif | PASS UI | sauvegarde / import / récupérer |
| WP-01 | Fonds personnels lisibles | PASS lecture | 6 refs banque taguées `Mes fonds` |
| WP-02 | Fond Atmosphere ≠ accueil | PASS code | catalogue partagé, mediaIds de scène indépendants |
| PIN-01 | Clic sans code expliqué | PASS | bandeau + message |
