# Q03 — Prescrit × réalisé

**Édition** : `a58e35de` · **Q02** : GO avec réserves (clos) · **M3** : non rouverte · **Commit** : aucun

---

## Verdicts séparés

| Domaine | Verdict |
|---|---|
| Sources & provenance | **GO** |
| Logique sportive | **GO** |
| Publication | **PARTIAL** |
| Narration | **PARTIAL** |
| Non-régression | **GO** |
| Q04 conception | **partielle** |
| Q05 conception | **partielle** |

Pas de GO global : la publication live reste bornée par l’absence de plans figés.

---

## Synthèse

1. **Audit code** : moteurs complets (P33 snapshots, P34 journal, matrix, `assessPlannedVsPerformed`, pending≠repos). Voir `RAPPORT_AUDIT_SOURCES_CODE.md`.
2. **LIVE** : 0 snapshots, 0 journal → conformité historique = abstention (**G**), déjà visible (`disc_plan_data_insufficient`).
3. **975 Dips** : **légitimes** — 21× fenêtre 6m = 975 ; parallèle obs. = 612/13 ; arc = 8×48. Voir `DIAGNOSTIC_DIPS_975.json`. Correctif fingerprints (effectif explicite vs dates tronquées).
4. **Implémentation** : contrat A–H `q03PrescribedRealizedContract.js` + tests 11/11 — **pas** de second producteur.
5. **Q04/Q05** : conceptions fondées sur le code (`Q04_*.md`, `Q05_*.md`) — non implémentés.

---

## Changements code

| Fichier | Rôle |
|---|---|
| `src/utils/sport/q03PrescribedRealizedContract.js` | Classification A–H |
| `src/utils/sport/__tests__/q03PrescribedRealizedContract.test.js` | Discriminants + 975 |
| `src/utils/sport/recapMetricContract.js` | Fix population tronquée vs sessionCount |

---

## Suite proposée (périmètre réduit)

Sans inventer d’historique :

1. Activer/assurer la **capture de plans figés** et le **journal de révisions** à l’usage (déjà dans le produit) pour peupler les populations A/B/E/F.
2. Puis enchaîner **Q04** (cycle × prescriptions démontrables).
3. **Q05** ensuite sur charges comparables uniquement.

Ne pas signer M3. Ne pas créer de mission générale.
