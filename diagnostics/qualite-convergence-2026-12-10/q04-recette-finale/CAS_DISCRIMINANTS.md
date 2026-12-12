# Q04 — Cas sportifs discriminants (recette finale)

Snapshot : `a58e35de` · fin `2026-12-11` Europe/Paris · rejeu `instrumented_recompute` read-only.

## Positifs (compétence démontrée)

### Hyperextension
- Thèse : niveau habituel **48** reps, **2** exceptions sur **18** séances (horizons 7d→6m stables sur la même lecture).
- OV : `habitualModalLevel=48`, `habitualExceptionCount=2`, populations `union_sessions_both_slots` + créneaux séparés.
- Lecture : stabilité / exception localisée — **pas** confondue avec conformité à un programme historique (aucune preuve P33 sur ce snapshot).
- Occurrences distinctes maintenues (lundi / vendredi).

### Dips (3 mois) — cas critique Q04
| Créneau | Séances | Total fenêtre | Moyenne / séance |
|---------|---------|---------------|------------------|
| Vendredi (`ex:503`) | 8 | 384 | **48** |
| Lundi (`ex:103`) | 11 | 360 | **~32,7** |

- Totaux proches (~7 %) **mais** niveaux moyens distincts.
- **Avant Q02** : corps centré sur la fourchette de totaux seuls.
- **Après Q04** : même titre / même famille de thèse de proximité, **plus** la correction :
  > « La proximité des totaux (384 et 360) ne reflète pas le même niveau moyen par séance (48 vs 32.7) : fréquence et contenu par séance restent distincts. »
- Relation : `TOTALS_NEAR_MEANS_DIVERGE` · `publishAsPrimaryThesis=true` quand `narrativeVolumeBasis=window_total`.
- Même signal sur **6m** (612/660 vs 47,1/34,7).

### Tractions
- Variantes séparées : *Tractions pronation* ≠ *Tractions australiennes — prise serrée supination*.
- Comparaisons intra-variante par créneaux ; pas de fusion d’identités canoniques.

### Curl marteau
- 3m : stabilité 36 sur deux créneaux (6+6).
- 6m / 1y+ : compositions multi-occurrences (ex. 6+11+22) avec thèse habituelle + exception — historiques distincts, pas de fusion de séries.

## Négatifs / abstentions (savoir s’abstenir)

| Cas | Attendu | Preuve |
|-----|---------|--------|
| Totaux **et** moyens alignés | pas de lecture `TOTALS_NEAR_MEANS_DIVERGE` | test holdout 192/192 @ 48/48 |
| Baisses répétées | `DURABLE_TRANSFORM` possible | test `successiveLowCount` |
| Progression / stabilité forte | thèse habituelle ou stabilité, pas correction totaux | Hyper / Curl produits |
| Cycle prescrit **live** | couche `PRESCRIBED_LIVE`, `historicalProof=false` | `buildPrescribedCycleSketch` + warning `current_schedule_not_historical_proof` |
| Prescription historiquement inconnue | pas d’affirmation de conformité historique | `a58e35de` : 0 snapshots jour / pas de journal — traité comme limite de données |
| Même nom sans identité canonique | sujets `storageId` distincts requis pour parallèle | composition refuse `same_storage_subject_not_parallel` |
| Occurrences incomparables | `OCCURRENCES_INCOMPARABLE` si moyens incomplets vs n occurrences | moteur Q04 |

## Synthèse
Les positifs montrent la correction **totaux proches ≠ mêmes moyens**. Les négatifs montrent abstention / rejet de mauvaises lectures (preuve historique absente, identité non démontrée, alignement réel).
