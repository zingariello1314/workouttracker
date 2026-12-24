# CSC-1 — Verdict final

**Date :** 2026-12-23  
**Révision :** `b6a0a497da9be533dd9a938cd6b4d5ea43e72d17`  
**CSC-2 :** non démarré  
**Commit / push :** aucun

---

## A. Verdict général

**GO conditionnel.**

Verdict isolé technique : architecture et recette isolée démontrées.  
Verdict déploiement patrimoine réel : **non validé**. Flag off, store dédié absent du profil réel, aucune migration réelle.

| Sous-phase | Verdict |
|---|---|
| CSC-1.0 | GO |
| CSC-1.1 | GO |
| CSC-1.2 | GO conditionnel |
| CSC-1.3 | GO |
| CSC-1.4 | GO conditionnel |
| CSC-1.5 | GO conditionnel |
| CSC-1.6 | GO conditionnel |
| CSC-1.7 | GO conditionnel |
| CSC-1.8 | GO conditionnel |

---

## B. Blocages CSC-0.1

| Blocage | Levée | Preuve |
|---|---|---|
| UI-02 DOM justifications | oui, profil isolé + overlay + `__P8_AUTH__.register` | PRE_FIX_DOM, RECETTE |
| UI-03 cache Recap | navigation oui ; invalidation clé après correction | FOLLOWUP, unit fingerprint |
| UI-04 swap | mutation produit oui ; UI Today non | POST_FIX_LEGACY |
| PERF-01 | mesures Sport isolées | PRE_FIX_DOM, PERF_BASELINE |
| HIST-01 | non, hors CSC-1 | handoff |

Le « verrou » CSC-0.1 était l’overlay d’accueil, distinct d’un PIN, plus une init stores incomplète.

---

## C. Architecture implémentée

- Source de vérité après activation : `MomentumDayJustificationDB`
- Service : `dayJustificationService`
- Projection : `dayJustifications` reconstructible
- Consommateurs : UI calendrier, streak, Recap, export
- Écriture UI : JustificationModal → hook → service si flag
- Flag défaut off

---

## D. Causes initiales

| Cause | Avant | Correction | Après | Preuve | Résiduel |
|---|---|---|---|---|---|
| clean createdAt | drop | conserve + unknown | conservé | CJ-03, legacy | flag réel off |
| saveToDB {} | champ absent → vide | conserve existant / projette store | plus d’écrasement vide | code + empty reload | todayRepository |
| hasWorkoutContent | justifs seules ignorées au load | hasJustificationHeritage | persist justifs seules | EMPTY_RELOAD | sémantique HW inchangée |
| swap delete repos | suppression | conserve + conflit | déclaration reste | POST_FIX_LEGACY | UI Today |
| cache Recap | clé sans justifs | fingerprint justifs | clé change | unit | formules inchangées |
| strip activité | fonction destructive | non branchée | coexistence | graft | fonction encore destructive |

---

## E. Résultats navigateur

Parcours 24 étapes isolé flag on : `RECETTE.json`.  
Pré-fix : perte reload patrimoine vide.  
Post-fix : conservation, modification, réouverture, suppression, non-résurrection.  
Captures sous `.local/csc-1/dumps/`.

---

## F. Tests

Prévus 78, exécutés 70, réussis 69, échoués 1, bloqués 0, non exécutés 8.  
L’échec HER-MONTH porte sur les snapshots mensuels du patrimoine réel (12 → 0), pas sur les cartes de séances.  
Détail : `CSC_1_TEST_RESULTS.json`.  
Les 61 unitaires de clôture ont réussi. Les 8 non exécutés incluent activation/migration/recette réelle interdites, swap Today, multi-onglets, quota, export DOM, HIST-01.

---

## G. Intégrité

Séances / occurrences / jours : empreinte `dbc0fccdf916eb0ac790ac0bdb72c1370d7f70a8e23a7cc138bf22a09dd52878` identique CSC-0.1 copie et clôture. 138 séances, 39 334 reps, 0 justification.

Écart : snapshots mensuels 12 → 0. Snapshots journaliers 17 inchangés.  
`lastSaved` réel : `2026-12-23T22:37:30.355Z`.  
Aucune restauration.

---

## H. Performance

Ajout isolé 612 → 654 ms. Autres marques post-fix documentées. Baseline pré-fix complète incomplète après écrasement de fichier. Pas de régression d’ajout majeure observée.

---

## I. Code

Voir `CSC_1_CHANGED_FILES.md`. Persistance `workoutSessions` non modifiée.

---

## J. Déploiement

| Étape | État |
|---|---|
| Code implémenté | oui, working tree, non commité |
| Tests isolés | oui |
| Migration simulée | oui, fixtures |
| Activation réelle | non |
| Migration réelle | non |
| Recette utilisateur réelle | non |

---

## K. Risques résiduels

Voir registre. Principaux : flag off, snapshots mensuels, journal P8, todayRepository, multi-onglets, UI sans expectedRevision.

---

## L. CSC-2

Voir `CSC_1_CSC2_HANDOFF.md`. Dépendances P3.3/P3.4 : 17 snapshots journaliers, 0 révision, couverture historique non déductible de ces compteurs. Abstention si incertitude. Aucun snapshot rétroactif.
