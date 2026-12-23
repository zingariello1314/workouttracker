# CSC-0.1 — Mise à jour des consommateurs analytiques

La matrice CSC-0 A01–A25 reste la référence. Ce document ajoute le classement par responsabilité et les preuves CSC-0.1. Aucune formule n’a été modifiée.

| ID | Responsabilité | Lit justifs ? | Repos | Absence / interruption | Effet d’une justif rétroactive | Preuve CSC-0.1 |
|---|---|---|---|---|---|---|
| A01 | Mesure factuelle | non | n/a | jour entraîné factuel | aucun sur le fait | statique CSC-0 |
| A02 | Continuité / présentation | `repos` seul | justifié seulement | maladie casse | streak peut changer | RS-01..03 unitaire |
| A03 | Présentation | oui, comptes | tous motifs | — | comptes | statique |
| A04 | Features internes | totaux | — | passif | totaux | statique |
| A05 | Contextualisation | surtout maladie | — | récit | récit | statique |
| A06 | Recommandation | non (sauf streak) | — | — | indirect | statique |
| A07 | Adhérence | non | live 28 j | régularité | aucun aujourd’hui | statique |
| A08 | Détection / reprise | recopié, non décisionnel | — | RETURNING si gap ≥ 18 | aucun sur la phase | code `detectLifePhase` |
| A09 | Détection | evidence texte | — | discontinuité | texte seulement | statique |
| A10 | Mesure factuelle | **interdit** | — | volume réel | **aucun** ; une justif ne crée pas de sollicitation | principe P02 |
| A11 | Contextualisation | non | snapshot | `planned_missed` | aucun | P35-01 unitaire |
| A12 | Adhérence | non | — | occurrence vide | aucun | statique |
| A13 | Adhérence | non | snapshot | prévu × réalisé | aucun | statique |
| A14 | Adhérence | non | snapshot | situations A–H | aucun | statique |
| A15 | Comportement | **feedback**, pas calendrier | snapshot | miss confirmé | maladie calendrier invisible | P7-01 / P7-02 unitaire |
| A16 | Présentation | non | programme + swap | — | aucun | statique |
| A17 | Présentation | oui | tous | — | stats | statique |
| A18 | Détection | oui 30 j | repos hors byReason | patterns | oui | statique |
| A19 | Présentation | non | plan | % | aucun | statique |
| A20 | Récompense | non | — | XP d’activité | aucun | statique |
| A21 | Récompense | non | — | défis | aucun | statique |
| A22 | Intelligence | 0 hit | plan / révisions | — | aucun | statique |
| A23 | Diagnostic | inventaire | — | — | — | statique |
| A24 | Mesure GTG | non | plannedRest | coexistence | aucun | statique |
| A25 | Progression | non | — | reprise lue comme régression | aucun | statique |

## P7 — cas maladie sans séance

`qualifyProductCalendarWindow` dérive `justification` uniquement via `justificationFromFeedback`.  
Fixture : `dayJustifications.maladie`, aucun feedback, aucune séance → événement P7 sans justification (`P7-01`).  
Fixture inverse : notes de feedback « malade grippe » → `maladie` (`P7-02`).

Les deux canaux restent distincts. Proposition future : lire le calendrier **en plus** du feedback, sans fusionner les déclarations. P7 n’a pas été modifié.
