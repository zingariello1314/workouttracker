# Exemples avant / après Q03

## 1. Live a58e35de — plan historique

| | Avant | Après |
|---|---|---|
| Sources | 0 snapshots (déjà) | Inchangé |
| Publication | `disc_plan_data_insufficient` | Inchangé (situation **G** explicite dans le contrat) |
| Risque évité | Appliquer le schedule courant au passé | Toujours interdit (`CURRENT_ONLY`) |

## 2. 11 décembre 2026

| | Avant | Après |
|---|---|---|
| Carte | `disc_pending_session` | Situations **C** (contrat) |
| Non-carte | pas `disc_rest_day` | Confirmé ≠ **D** |

## 3. Dips 975

| Population | Avant (lecture risquée) | Après (preuve) |
|---|---|---|
| Répertoire / progress 6m | « conflit avec 612 » | **975 = 21 séances** fenêtre 6m — légitime |
| Parallèle | 612 / 13 | Autre fenêtre d’observation — légitime |
| Arc 8×48 | Confusion avec window | Sous-ensemble narratif |
| memberFingerprints | mismatch mean×8 vs 975 | Correctif `sessionCount` autoritaire |

## 4. Synthétique (tests) — conformité

`evaluateDayPrescribedRealized` + plan historique + 3×12 réalisé → **A**.  
Partiel / overshoot / repos / unknown → **B/E/D/G** (11 tests).
