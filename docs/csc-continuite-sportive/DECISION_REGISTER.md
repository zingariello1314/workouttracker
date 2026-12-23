# DECISION_REGISTER

**Date :** 2026-12-23

## Exigences utilisateur fermes (cadrage)

- P01 patrimoine séances intact  
- P02 faits non réécrits par le contexte  
- P03 inconnu ≠ zéro  
- P04 autorité utilisateur  
- P08 réversibilité  
- P09 pas de réécriture rétroactive par le programme actuel  
- P10 pas de diagnostic médical  
- P12 hypothèse ≠ preuve  
- Audit lecture seule jusqu’à validation explicite  

## Décisions antérieures confirmées dans le code

- Cinq motifs dont `pas_le_temps` et `repos`  
- Garmin passif n’empêche pas `isDayWithoutActivity`  
- P35 : vide ≠ repos  
- GTG distinct  
- Snapshots P3.3 immuables  
- Justification manuelle par date  

## Propositions issues du cadrage (non validées)

- Modèle D1–D8  
- Épisodes  
- Adhérence contextualisée 17/19  
- Résolution de cycle ABC  
- Analyses de reprise  
- Phases CSC-0…8  

## Propositions Cursor après audit

- CSC-1 d’abord : persistance + dump + cache Récap + `hasWorkoutContent`  
- Ne pas auto-écrire des `repos` historiques avant règles et mesure  
- Réutiliser P3.3/P3.4/swaps plutôt qu’un second modèle de repos  
- Brancher P7 sur `dayJustifications`  
- Migration douce `createdAt`  
- Distinguer résolution dérivée et justification manuelle  

## Arbitrages ouverts (validation utilisateur)

| ID | Question |
|---|---|
| A1 | Un repos planifié doit-il préserver le streak sans justification manuelle ? |
| A2 | Auto-résolution : écrire `dayJustifications` ou seulement un état dérivé ? |
| A3 | Maladie : exclusion du dénominateur contextualisé ? |
| A4 | Conserver le libellé « Flemme » ? |
| A5 | Justification + séance le même jour : coexistence ou remplacement ? |
| A6 | Le swap doit-il encore supprimer la justif `repos` ? |
| A7 | Créer des motifs blessure / fatigue / pause, ou enrichir l’existant ? |
| A8 | Autoriser un dump IDB lecture seule pour la récupération historique ? |
| A9 | Ordre CSC-1 puis CSC-2, ou brancher d’abord P7/P35 sans nouveau modèle ? |
| A10 | Parité mobile dans le premier lot ou plus tard ? |

## Décisions nécessitant validation avant tout code

Toutes les lignes A1–A10.  
Le verdict CSC-0 n’autorise pas l’implémentation.
