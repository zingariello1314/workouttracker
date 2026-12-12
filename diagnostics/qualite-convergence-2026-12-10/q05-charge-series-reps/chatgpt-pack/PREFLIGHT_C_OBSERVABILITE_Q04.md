# Préflight C — Perte `metrics.cycleRelation` dans `slimCard` (piste Q08)

## Où

`src/utils/sport/evaluation/buildAnalyticalAudit.js` · `slimCard` (≈ L29–162).

Le bloc `metrics:` est une **whitelist explicite** (fenêtre, reps, mechanism, contributionRegistry, factRegistry, memory, …).

`cycleRelation` **n’y figure pas** → retiré à l’export audit même s’il est attaché runtime sur la carte composition.

## Effet

- Runtime / narration : Q04 **utilise** `proseHint` (prouvé Dips 3m/6m).
- Audit / rejeu stats : `withCycleRelation: 0` si on ne lit que l’audit slim.

## Option Q08 (ne pas faire maintenant)

Exposer un **résumé compact** non cassant, par ex. :

```js
cycleRelationSummary: m.cycleRelation
  ? {
      schema: m.cycleRelation.schema || null,
      primaryReading: m.cycleRelation.primaryReading || null,
      publishAsPrimaryThesis: m.cycleRelation.publishAsPrimaryThesis === true,
      layerPrescribed: m.cycleRelation.layerPrescribed || null
    }
  : null
```

- N’altère pas les contrats publics UI.
- Reste optionnel (`null` si absent).
- Ne doit **pas** retarder Q05.

## Verdict préflight C

**DOCUMENTÉ → Q08** — pas d’implémentation dans cette vague.
