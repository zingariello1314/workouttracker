# RAPPORT Q05 — Charge × séries × répétitions

## Mandat
Comprendre les interactions charge / séries / reps sans score universel ni producteur concurrent.

## Préflight
- **A** Compteurs 805→788 / 52→53 : expliqués (fin fenêtre 10→11 déc.) — `PREFLIGHT_A_COMPTEURS.md`
- **B** Vite `CALENDAR_PHYSICAL_ACTIVITY_COLOR` : plus de redéclaration ; esbuild OK — `PREFLIGHT_B_VITE.md`
- **C** Observabilité `cycleRelation` → Q08 — `PREFLIGHT_C_OBSERVABILITE_Q04.md`

## Livraison
- Contrat : `COMPARABILITE.md`
- Audit code : `CODE_AUDIT.md`
- Conception : `CONCEPTION_ET_IMPL.md`
- Moteur : `q05LoadSeriesRepsInteraction.js` branché sur trajectoire
- Tests 18 + non-régression P0/Q04/P4
- Rejeu 8 horizons `a58e35de` integrityOk, 788 cartes
- Sonde : 3 `load_up_reps_stable`, 6 abstentions reconstructed, etc.

## Effet produit
- **Calculé + utilisé** en trajectoire (`loadSeriesReps`, positions, prose).
- **Publié** sur certaines cartes (ex. Curl Zottman — abstention charge).
- **Pas** de flood ni boost priorité.
- Métriques absentes de l’audit slim (même classe que Q04 → Q08).
