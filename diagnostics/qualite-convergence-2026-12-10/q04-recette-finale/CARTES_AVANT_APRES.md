# Q04 — Cartes modifiées avant / après (textes intégraux)

Comparaison **observationnelle** sur mêmes sources et même digest `a58e35de` (fin 2026-12-11), audit Q02 `ANALYTICAL_AUDIT_END11.json` vs recette Q04.

`changedCount = 2` · titres inchangés · priorités / réserves inchangées · pas de nouvelle carte.

---

## 1. Dips · 3m

**Titre (inchangé)**  
`Dips : deux occurrences distinctes à comparer (8 et 11 séances)`

### Avant (Q02)
```
Les deux créneaux de Dips restent dans une fourchette proche (384 et 360 répétitions ; écart maximal d’environ 7 %) entre le 2026-10-02 et le 2026-12-04. occurrence du vendredi : total de fenêtre 384 répétitions sur 8 séances ; occurrence du lundi : total de fenêtre 360 répétitions sur 11 séances. 6 paires lundi–vendredi entièrement observées. Le lundi 2026-10-19 n’est pas apparié à un vendredi dans cette fenêtre. Les deux occurrences restent des historiques distincts : on compare leur réalisation, sans fusionner leurs trajectoires. Les preuves détaillées (séries, prescriptions, dates) restent dans l’inspection.
```

### Après (Q04)
```
Les deux créneaux de Dips restent dans une fourchette proche (384 et 360 répétitions ; écart maximal d’environ 7 %) entre le 2026-10-02 et le 2026-12-04. La proximité des totaux (384 et 360) ne reflète pas le même niveau moyen par séance (48 vs 32.7) : fréquence et contenu par séance restent distincts. occurrence du vendredi : total de fenêtre 384 répétitions sur 8 séances ; occurrence du lundi : total de fenêtre 360 répétitions sur 11 séances. 6 paires lundi–vendredi entièrement observées. Le lundi 2026-10-19 n’est pas apparié à un vendredi dans cette fenêtre. Les deux occurrences restent des historiques distincts : on compare leur réalisation, sans fusionner leurs trajectoires. Les preuves détaillées (séries, prescriptions, dates) restent dans l’inspection.
```

**Claims / OV** : moyens et totaux déjà présents (`slotMeanPerSession` 48 / 32.7, `slotWindowTotal` 384 / 360). Q04 **utilise** ces preuves dans la narration ; ne crée pas de claim contradictoire.

**Sélection** : lane `consolidated` inchangée ; `autoPriorityBonus=false`.

---

## 2. Dips · 6m

**Titre (inchangé)**  
`Dips : deux occurrences distinctes à comparer (13 et 19 séances)`

### Avant (Q02)
```
Les deux créneaux de Dips restent dans une fourchette proche (612 et 660 répétitions ; écart maximal d’environ 8 %) entre le 2026-08-10 et le 2026-12-04. occurrence du vendredi : total de fenêtre 612 répétitions sur 13 séances ; occurrence du lundi : total de fenêtre 660 répétitions sur 19 séances. 10 paires lundi–vendredi entièrement observées. Le lundi 2026-08-17 n’est pas apparié à un vendredi dans cette fenêtre. Chacun progresse en niveau par séance par rapport à sa propre moitié antérieure d’historique. Cette lecture s’appuie sur une fenêtre d’observation (2026-08-10 → 2026-12-04) ; elle ne résume pas à elle seule l’horizon affiché. Les deux occurrences restent des historiques distincts : on compare leur réalisation, sans fusionner leurs trajectoires. Les preuves détaillées (séries, prescriptions, dates) restent dans l’inspection.
```

### Après (Q04)
```
Les deux créneaux de Dips restent dans une fourchette proche (612 et 660 répétitions ; écart maximal d’environ 8 %) entre le 2026-08-10 et le 2026-12-04. La proximité des totaux (612 et 660) ne reflète pas le même niveau moyen par séance (47.1 vs 34.7) : fréquence et contenu par séance restent distincts. occurrence du vendredi : total de fenêtre 612 répétitions sur 13 séances ; occurrence du lundi : total de fenêtre 660 répétitions sur 19 séances. 10 paires lundi–vendredi entièrement observées. Le lundi 2026-08-17 n’est pas apparié à un vendredi dans cette fenêtre. Chacun progresse en niveau par séance par rapport à sa propre moitié antérieure d’historique. Cette lecture s’appuie sur une fenêtre d’observation (2026-08-10 → 2026-12-04) ; elle ne résume pas à elle seule l’horizon affiché. Les deux occurrences restent des historiques distincts : on compare leur réalisation, sans fusionner leurs trajectoires. Les preuves détaillées (séries, prescriptions, dates) restent dans l’inspection.
```

---

## Calculé vs utilisé

| Élément | Statut |
|---------|--------|
| `metrics.cycleRelation` (runtime composition) | Calculé + attaché à la carte avant slim |
| `proseHint` dans le corps | **Utilisé** (2 cartes Dips) |
| Changement de *kind* / titre de thèse | Non — correction narrative de la thèse de proximité |
| `metrics.cycleRelation` dans `ANALYTICAL_AUDIT` | **Absent** (`slimCard` retire le champ) — écart d’observabilité audit, pas d’absence produit |
| Bonus priorité / flood | Non |
