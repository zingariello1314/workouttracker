# Pack de revue critique — Mission 3 qualitative

Ce pack **ne constitue pas** une validation humaine. Il permet à ChatGPT et à l’utilisateur de confronter faits, textes et décisions.

## Ordre de lecture recommandé

1. `export-fingerprint-matrix.md` — vérifier l’édition (`52cff6af` vs `8e2da9fb` vs `8498d04b`).
2. `case-chronologies.json` — vérité de référence des séances (totaux, schémas, niveaux A–D).
3. `before-correction-cases.json` — textes publiés dans l’audit.
4. `after-correction-cases.json` — textes produits par le moteur corrigé sur LIVE `52cff6af`.
5. Rapport indépendant : `docs/.../RAPPORT_M3_EVALUATION_INDEPENDANTE_ET_CORRECTIONS_QUALITATIVES.md`.
6. **Rapport validation LIVE post-corrections :** `docs/.../RAPPORT_M3_VALIDATION_QUALITATIVE_LIVE_POST_CORRECTIONS.md`.
7. Pack enrichi : `diagnostics/m3-qual-live-post-corrections/chatgpt-pack/`.

## Cas prioritaires à juger

| Cas | ID | Question à trancher |
|---|---|---|
| Face pull | 306 | Hausse 45→60 + format documenté 3×15→4×15 (autorité mixte) ? |
| Élévations latérales | 304 | 3×5 atypique ; weightMode total≠perHand ; contradictions 15/22/07 ? |
| Hyperextension lundi | 703294235 | Exceptions vs déclin ; corps L1 encore dilué ? |
| Hyperextension vendredi | 1979012181 | Reste stable et séparé ? |
| Pseudo-planche 7d | 302 | Hors priorité après gate « suivi hors » ? |
| Curl concentration | parallel | Titre/corps « 7 et 6 » cohérents ? |

## Décisions éditoriales encore ouvertes

- Valider le reclassement 7d (Pseudo-planche déclassée ; proposition Hyperextension exception).
- Différencier davantage 30d / 3m / 1y sans fabriquer de nouveauté ?
- Exiger l’alignement corps L1 Hyperextension sur l’observation composée ?

## Tests exécutés

- `m3QualitativeMechanismFidelity.test.js`
- `m3QualLiveSnapshotReplay.test.js`
- Gate collectif : `ne priorise pas un suivi hors fenêtre` (mission8Reasoning)
- Rejeu P6 8 horizons + refresh 7d (`diagnostics/m3-qual-live-post-corrections/`)

## Non faits

- Pas de commit Git.
- Pas de migration / réécriture d’historique personnel.
- Pas d’évaluation humaine signée.
- Pas de clôture Mission 3.
- C-2 non rejoué.
