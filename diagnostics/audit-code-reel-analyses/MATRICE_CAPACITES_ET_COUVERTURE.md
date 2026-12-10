# Matrice capacités × couverture

**Révision :** `3e8cf38f`  
**Source kinds :** `INVENTAIRE_MOTEURS_ET_PRODUCTEURS.json` (117 littéraux, 11 familles) + `ANNEXE_V1_1_PRODUCTEURS_PAR_DOMAINE.md` (~160 émis/dynamiques).  
**Sources données :** `ANNEXE_V1_1_SOURCES_SNAPSHOT_ET_PROVENANCE.md`.

Légende état : **A** actif chemin produit · **C** conditionnel (données/voice) · **P** partiel · **I** inactif suspecté · **?** non vérifié profondeur algo

| Famille | Kinds (N) | Code producteur | Chemin actif | Données critiques | Souvent publié | Traces | Notes |
|---|---|---|---|---|---|---|---|
| milestones | 28 | `detectRecapMilestones` + append | A/C | catalog, runs Garmin, setLogs | C | claims | 50/250 km indéterminés si activities absentes |
| sleep | 21 | sleep correlation + detect | A/C | garmin sleep/nights | C | limitations association | Pas causal |
| volume_trajectory | 18 | detect + trajectory | A | reps, setLogs | A | mechanism metrics | Cœur visible 7d/30d |
| context_calendar | 15 | detect | A/C | calendar, pending | C | | rest_day si empty |
| program | 11 | structural / adherence | C | activeProgram schedule | C | | Sans programme → abstention / insuffisance |
| collective_composition | 6 | ledger + parallel + composed | A | multi-exercise | A | hierarchyLink | Parent/enfants |
| p7_layer | 6 | p7 modules | C/P | insights post | C | | Pas toujours prioritaire |
| muscle_structure | 5 | muscle engines / th_* | C | muscle map | C | | |
| gtg | 3 | gtg summaries + detect | C | enduranceData.gtg | C | | |
| endurance_run | 3 | run timeline | C | activities/running | C | | |
| other | 1 | — | ? | — | ? | | Reclasser au besoin |

### Lecture pour une absence de carte

| Question | Si oui |
|---|---|
| Kind existe dans inventaire ? | Capacité potentielle OK |
| Sources présentes dans fingerprint/LIVE ? | Sinon → limitation **données** |
| Voice/horizon éligible ? | Sinon → limitation **activation** |
| Présent dans registry raw puis dropped/fused ? | Filtrage P6 / consolidation |
| En réserve seulement ? | Choix éditorial, pas absence moteur |
| Absent partout malgré sources ? | Investiguer seuil / bug (**ne pas conclure trop vite**) |

### Horizons

Tous les kinds ne sont **pas** éligibles sur tous les voiceKey (jalons `eligible`, caps sélection longs, empty today). Matrice fine kind×horizon : **PARTIEL** — dérivable par rejeu 8 périodes + filtre `kind` dans cardRegistry.
