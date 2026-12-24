# CSC-1 — Traçabilité des exigences

Les 125 points de `specdebase.md` restent actifs. Aucune exigence historique n’est retirée. CSC-1 ne clôture que le sous-ensemble persistance / propagation des justifications.

| Spec | Sujet | CSC-0 | CSC-0.1 | Correction CSC-1 | Test | Statut |
|---|---|---|---|---|---|---|
| 1–3 | vision / problèmes / objectif | AUDIT_SYNTHESE | EXECUTIVE_SUMMARY | hors formules | — | ouvert, phases suivantes |
| 4 P01 | patrimoine séances | PERSISTENCE_AUDIT | HERITAGE | isolation store dédié ; pas de bump WorkoutTrackerDB | empreintes | GO séances ; écart snapshots mensuels |
| 4 P02 | faits ≠ contexte | ANALYTICS | CONSUMER_UPDATE | formules inchangées | CA / recap | reporté CSC-4 |
| 4 P03 | inconnu ≠ 0 | GAP | HISTORICAL_PROGRAM | `createdAtKnown: false` | CJ-03/04, legacy isolé | GO CSC-1 |
| 4 P04 | autorité utilisateur | REST | REST | déclaration conservée au swap | POST_FIX_LEGACY | GO donnée ; résolution CSC-2 |
| 4 P05 | traçabilité | ARCHITECTURE | TARGET | révision, provenance, tombstone | store tests | GO isolé |
| 4 P06 | pas de double comptage | ANALYTICS | CONSUMER | inchangé | — | CSC-6 |
| 4 P07 | cohérence transversale | DATA_PROPAGATION | CACHE | clé Récap + justifs | fingerprint Recap | GO cache ; P7 CSC-4 |
| 4 P08 | réversibilité | UX | A2/A6 | suppression tombstone | recette 19–23 | GO isolé |
| 4 P09 | historique programme | PROGRAM_HISTORY | HISTORICAL | non corrigé | dump 0 révision | CSC-2 |
| 4 P10 | pas de diagnostic | POLICY | inchangé | inchangé | — | CSC-4/7 |
| 4 P11 | pas de duplication | ARCHITECTURE | OPTIONS C | store unique + projection | architecture | GO isolé |
| 4 P12 | hypothèse ≠ preuve | CSC-0 | preuves partielles | preuves DOM isolées | recette | GO isolé |
| 5 | mission audit | CSC-0 | CSC-0.1 | implémentation autorisée CSC-1 | — | fait |
| 6 | inventaire justifs | INVENTORY | 0 réelle | fixtures historiques | legacy | GO fixtures |
| 7 / 7.1 / 7.2 | persistance / comparaison / récupération | PERSISTENCE | RUNTIME | store + clean non destructif | recette + unit | GO isolé |
| 8 | repos auto | REST | REST | hors CSC-1 | — | CSC-2 |
| 9 | programme historique | PROGRAM | HISTORICAL | handoff | dump | CSC-2 |
| 10 | consommateurs | ANALYTICS | CONSUMER | projection `dayJustifications` | inventaire | GO compat |
| 11 | propagation | DATA_PROPAGATION | CACHE | version + clé Recap | unit + DOM nav | GO conditionnel |
| 12 | tests existants | TEST_PLAN | 39/44 | reprise UI-02/03/04 PERF | TEST_RESULTS | partiel UI swap Today |
| 13–16 | D1–D8 / taxonomie | TARGET | A7 | motifs inchangés | contrat | CSC-3 |
| 17–21 | R01–R07 | REST | REST | swap non destructif seulement | legacy swap | CSC-2 pour résolution |
| 22–26 | épisodes | TARGET | non commencé | champs extra préservés | CJ-08 | CSC-3 |
| 27–30 | adhérence | GAP | A3 | inchangé | — | CSC-4 |
| 31–34 | contextualisation | ANALYTICS | CONSUMER | inchangé | — | CSC-4 |
| 35 | analyses comportementales | P7 gap | P7-01/02 | P7 inchangé | P7 unit | CSC-4 |
| 36–44 | reprise | userTrainingState | RETURN | inchangé | — | CSC-5 |
| 45–47 | repos extra | GAP | non commencé | inchangé | — | CSC-3/5 |
| 48 | protection séances | P01 | HERITAGE | store séparé | empreintes | GO cartes séances |
| 49–52 | cause / dédup / priorisation | GAP | non commencé | — | — | CSC-6 |
| 53–66 | UX | UX | UI bloquée | confirmation via strict persist | recette DOM | GO minimal |
| 67–70 | périodes | ANALYTICS | non commencé | 8 fenêtres naviguées | UI-03-windows | GO nav ; formules inchangées |
| 71 | source de vérité | ARCHITECTURE | option C | store dédié | architecture | GO isolé, flag off réel |
| 72 | Intelligence | A22 | inchangé | — | — | CSC-4 |
| 73 | GTG | A24 | 8 j | non modifié | dump | GO non-touch |
| 74 | ledger | A10 | conservation | invalidation non globale | matrice cache | GO ciblé documenté |
| 75 | Garmin | CURRENT | hors dump nominatif | inchangé | — | CSC-4 |
| 76 | XP / défis | A20 A21 | inchangé | pas de recalcul forcé | — | non rejoué bout-en-bout |
| 77 | Mobile | R12 | A10 | contrat partageable | DATA_CONTRACT | documenté |
| 78 | conservation | PERSISTENCE | RAW | clean non destructif | CJ + recette | GO isolé |
| 79 | évolution code | — | VERSION | flag activation | boot isolé | GO contrôlé |
| 80 | suppression volontaire | PERSISTENCE | contrat | tombstone | recette 19–23 | GO isolé |
| 81 | récupération anciennes | RECOVERY | 0 réelle | import legacy fixtures | dry-run | GO fixtures |
| 82 | confidentialité | R14 | .local | dumps hors Git | — | tenu |
| 83–86 | perf / recalcul ciblé | R15 | baseline partielle | mesures avant/après partielles | PERF | GO conditionnel |
| 87–89 | scénarios / invariants | TEST_PLAN | partiel | matrice CSC-1 | TEST_RESULTS | GO conditionnel |
| 90–107 | livrables CSC-0 | 20 docs | archivés | non remplacés | — | conservés |
| 108 | CSC-0 | fait | consolidé | — | — | fait |
| 109 | CSC-1 | NEXT_LOT | contrat | cette phase | verdict | GO conditionnel |
| 110–116 | CSC-2…8 | NEXT_LOT | non démarrés | handoff CSC-2 seulement | — | non démarrés |
| 117–120 | clôture globale | — | non atteinte | — | — | CSC-8 |
| 121–125 | exécution / preuves | CSC-0 | FINAL | livrables CSC-1 | A–L | cette clôture |

## Exigences CSC-1 spécifiques

| ID | Exigence | Preuve | Statut |
|---|---|---|---|
| C1-SOT | source unique dédiée après activation | service + flag | GO isolé |
| C1-PROJ | projection dérivée | `projectDayJustifications` | GO |
| C1-IND | sauvegarde séance n’efface pas justif | recette 9–11 | GO isolé |
| C1-CREATED | sans createdAt conservée | CJ-03, POST_FIX_LEGACY | GO |
| C1-SWAP | swap ne détruit pas | POST_FIX_LEGACY | GO mutation ; UI Today non rejouée |
| C1-COEX | séance + justif | recette + strip non branché prod | GO |
| C1-ERR | lecture en échec ≠ save vide | load catch status error | GO code ; quota non simulé |
| C1-REAL | pas de migration réelle | dedicatedDbPresent false | tenu |
