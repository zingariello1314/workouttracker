# RAPPORT P7 V5.2 — Langage humain et clôture

**Édition :** `p7-open-v5.2` · `p7: human-language-closure-v5.2`  
**Base :** `p7-open-v5.1` + export réel dossier 8 périodes  
**P6 clôturée · P7 clôturée · P8 non ouverte · aucun commit Git.**

---

## Correctifs effectués

1. **Jargon utilisateur** — titres, résumés, L1/L2, graphiques et pieds de carte : formulations naturelles (évolution du volume, part liée aux journées, répétitions non rattachées, fréquence habituelle « entre X et Y »). Notations techniques conservées en L3 / inspecteur / export.
2. **Sens tranché** — plus de « hausse (ou baisse) » quand le Δ est démontré ; `directionWord` = hausse | baisse | évolution.
3. **Relations volume total ↔ familles** — textes **orientés** (`editorialFromTotal` / `editorialFromClassic`), non dupliqués.
4. **Footer familles** — « Principales contributions » + une ligne par famille (`whitespace-pre-line`), labels éditoriaux sans `(+n)` opaque, contributions négatives conservées.
5. **Absence ≠ abandon** — répertoire / parts musculaires / catalogue long : absence d’enregistrement explicitée, sans certitude d’abandon réel.
6. **crossHorizon** — `phenomenonKey` = code + identité de phénomène ; `periods` uniques.
7. **Cas C régularité** — titre « creux » uniquement si `observedTrough` (fréquence actuelle sous la moyenne − seuil) ; sinon rythme dans la variabilité.

---

## Tests exécutés

- `p7HumanLanguageClosure.test.js` (relation orientée, jargon, footer, creux, crossHorizon)
- `p7ClosureGuarantees.test.js` (non-régression v5.1)
- `p7ExplanatoryExport.test.js` (L1/L2 humains, relations, export)

---

## Garanties vérifiées vs limites acceptées

| Garantie | Statut |
|----------|--------|
| Relations éditoriales orientées | Vérifiée (unit) |
| Jargon absent en 1ʳᵉ lecture | Vérifiée (unit + revue code) |
| Technique conservée en approfondissement | Vérifiée |
| Footer familles lisible | Vérifiée (structure evidence) |
| Absence d’enregistrement ≠ abandon | Vérifiée (copy) |
| Horizons uniques / phénomène | Vérifiée (unit) |
| Titre « creux » justifié | Vérifiée (unit) |
| passGate / couches P7 / outlier / axes homogènes | Conservés (v5.1) |
| Horizons non observés dans le navigateur | **Limite acceptée** — non bloquante |
| Visual Insight Engine (futures finitions) | **Hors clôture P7** — chantier ultérieur |

---

## Décision

**P7 est clôturée.**

Les garanties essentielles de restitution et de cohérence tiennent. Les horizons non vus en DOM et les améliorations futures du Visual Insight Engine ne bloquent pas la clôture.

**P8** peut être préparée comme prochaine phase, **sans être ouverte** tant qu’une décision explicite d’ouverture n’est pas actée.
