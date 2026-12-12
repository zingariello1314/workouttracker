# Préflight A — Compteurs 805 → 788 / parallèles 52 → 53

## Faits

| Lot | Fin fenêtre | Digest | Cartes | Parallèles |
|-----|-------------|--------|--------|------------|
| vague-2c | **2026-12-10** | a58e35de | **805** | **52** |
| Q02 / Q04 | **2026-12-11** | a58e35de | **788** | **53** |

Sources identiques (LIVE_INPUTS + challenges backup). Digest inchangé. **La date de fin a glissé d’un jour** → toutes les fenêtres `windowFor` glissent.

Q04 = Q02 sur les compteurs publiés (mêmes `periodSummaries`).

## Δ −17 : pas des « pertes Q04 »

Somme des Δ par horizon (publiés) :

| Horizon | v2c | Q04 | Δ |
|---------|-----|-----|---|
| today | 13 | 15 | +2 |
| 7d | 64 | 60 | −4 |
| 30d | 109 | 101 | −8 |
| 3m | 120 | 120 | 0 |
| 6m | 127 | 126 | −1 |
| 1y | 126 | 124 | −2 |
| 2y | 122 | 120 | −2 |
| all | 124 | 122 | −2 |
| **Σ** | **805** | **788** | **−17** |

## Δ par kind (audit v2c vs Q04)

Principaux mouvements (somme = −17) :

- `disc_emergence` −9
- `disc_structural_memory` −6
- `disc_format_consolidation` −5
- `disc_family_fade` −3
- `disc_p7_adaptive_regularity` +3
- `disc_composed_parallel_trajectories` **+1** (52→53)
- divers ±1 (`rest_day`, `pending_*`, `steps_level`, …)

Lecture : glissement calendaire (séances qui entrent/sortent des fenêtres courtes) + redistributions éditoriales, **pas** suppression par Q04.

## Parallèles 52 → 53

Une carte parallèle **supplémentaire** sur end=11, pas une perte. Q04 n’ajoute pas de producteur ; le +1 est un effet de fenêtre / composition stable.

## Critères de comptage

- `cardCount` / `claimCount` = cartes du `cardRegistry` audit (priority+reserve publiées agrégées).
- Même digeste ≠ mêmes horizons si `end` diffère.
- Q02 avait déjà classé `counters774vs805: EXPLAINED_NOT_ANOMALY` (historique voisin).

## Verdict préflight A

**EXPLAINED** — écart 805↔788 = décalage de fin 10→11 décembre, pas une anomalie Q04. Ne pas inventer 17 pertes.
