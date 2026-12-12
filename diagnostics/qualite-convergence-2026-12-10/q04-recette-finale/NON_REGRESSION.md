# Q04 — Non-régression

## Schéma & intégrité
- `schemaOk: true` · `integrityOk: true` · digest `a58e35de` identique à la référence.
- Sources : `LIVE_INPUTS.json` + backup challenges 2026-12-09 (voir `CODE_AND_SNAPSHOT.json`).

## Populations & contrats
- OV Dips : `occurrence_sessions` / `occurrence_session_sum` pour moyens et totaux — cohérents avec 8/11 et 384/360.
- Hyperextension / Curl : populations `union_sessions_both_slots` pour le modal habituel ; créneaux non fusionnés en trajectoire unique.
- Contrats séries / charges / réalisations : gate P0 **17/17** + Q03 **11/11**.

## Textes & claims
- 2 corps parallèles modifiés (Dips 3m/6m) ; claims non contradictoires avec OV.
- Titres inchangés ; aucune affirmation sans preuve (moyens déjà dans OV).

## Conclusions individuelles
- Préservées : pas de remplacement d’individuelles (`replacesIndividual: false`).
- 53 cartes parallèles avant/après.

## Priorités & réserves
- `autoPriorityBonus: false` — pas de boost éditorial Q04.
- Counts priority/reserve stables par horizon (voir `REPLAY_EIGHT_HORIZONS_SUMMARY.json`).

## Collectives redondantes
- Aucun nouveau producteur ; pas de flood de cartes (`changedCount: 2` corps seulement).

## Traces de raisonnement
- Composition attache `metrics.cycleRelation` runtime.
- **Écart** : `slimCard` / audit normalisé **n’exporte pas** `cycleRelation` → `withCycleRelation: 0` dans le résumé rejeu si on ne lit que l’audit. Preuve produit = corps + tests unitaires.

## Coût de calcul
- Rejeu 8 horizons : **~98 s** total (`elapsedMs ≈ 98100`) — coût CPU instrumented_recompute, **pas** latence UI.
- Navigateur : inspection bloquée par erreur Vite **hors Q04** (`CALENDAR_PHYSICAL_ACTIVITY_COLOR` redéclaré dans `CalendarHeatmap.jsx`) — non imputable à la vague cycle.

## Capture Q03 (P33/P34)
- Fixtures isolées **PASS** (`P33_P34_FIXTURE_VERIFICATION.json`) : freeze, idempotence, refus `historical_immutable`, journal révision — **sans** écriture IndexedDB personnelle.
- Absence de plans historiques sur `a58e35de` = limite de données correcte (`PRESCRIBED_LIVE` / non-preuve historique).
