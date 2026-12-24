# R034-ACT — Matrice des exigences

| ID | Exigence | Statut | Preuve |
|---|---|---|---|
| ACT-01 | Accessible depuis paramètres réels | PASS | `r034_act_01` / `02` |
| ACT-02 | Sélection persistante | PASS | localStorage + reload |
| ACT-03 | Scène active | PASS | recette |
| ACT-04 | Studio depuis Momentum | PASS | `r034_act_03` |
| ACT-05 | Modif sauvegardée | PASS | pack compte |
| ACT-06 | Lock Accueil | PASS | `r034_act_04` |
| ACT-07 | Lock Sport | PASS | `r034_act_07` |
| ACT-08 | Lock auto | PARTIAL | mécanismes App Lock inchangés ; idle 5 min non attendu |
| ACT-09 | Unlock valide | PASS | `r034_act_06` |
| ACT-10 | Code incorrect | PASS | `r034_act_05` |
| ACT-11 | Retour onglet | PASS | même libellé d’onglet |
| ACT-12 | Séance en cours | PARTIAL | overlay, providers montés ; pas de séance live isolée |
| ACT-13 | Reload pendant lock | PASS | `r034_act_08` |
| ACT-14 | Préférence après reload | PASS | recette |
| ACT-15 | Migration pack historique | PASS | claim + global conservé |
| ACT-16 | Fidélité scène | PASS | nom migré identique |
| ACT-17 | Pas de contournement | PASS | inert + overlay |
| ACT-18 | Isolation comptes | PASS unit + clé user | 2e compte non rejoué navigateur |
| ACT-19 | Fallback graphique | PARTIAL | code + boundary ; crash non injecté |
| ACT-20 | Retour historique | PASS | `r034_act_09` |
| ACT-21 | Cycles sans fuite overlay | PASS | 4 cycles, hosts=0 |
| ACT-22 | Non-régression Edge R034 | PARTIAL | moteur non modifié ; 18/18 non rejoué ici |
| ACT-23 | Moteurs métier | PASS code | aucun moteur modifié ; recette métier non rejouée |
| ACT-24 | Pas de mutation perso | PASS | compte `r034_act_*` |
| ACT-25 | Sans Lab | PASS | URL `/` sans `atmosphereLab` |
