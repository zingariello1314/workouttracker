# MA3-C — Matrice de maturité

| Porte | Verdict | Preuves principales | Limites |
|-------|---------|---------------------|---------|
| C0 Perf graphique | GO conditionnel | `c0-rebuild-cold-compare.json`, `c0-rebuild-debounce-bench.json`, SoftParticle complexity, streaming counters | GPU/VRAM navigateur / Long Tasks non mesurés exhaustivement |
| C1 Cycle de vie | GO conditionnel | Ollama root cause + `lifecycle-chronology.json` + pont hôte | Chronologie CLI = mêmes modules que pont ; cookie UI start non rejoué dans archive |
| C2 Conversation | GO conditionnel | `conversation-campaign.json` (5 scénarios) | Preuve HTTP équivalente assistantClient ; chat UI permanente après appairage à revalider manuellement |
| C3 Personnalité | GO conditionnel | `personality-matrix.json` | Effet overlay non déterministe |
| C4 Système | GO partiel | SystemSpace raccordé ; export sample ; captures | CPU/GPU/VRAM restent `—` (inconnu, pas zéro) |
| C5 Campagne | GO partiel | `c5-campaign-A-L.json` | H/J non exécutés ; F/G partiels |
| C6 Sécurité pont | GO | `host-security-matrix.json` 6/6 | — |
| C7 Frontend F0–F3 | GO | cartographie PROGRESS + pas F3 | Réserves AR-* ouvertes |
| C8 Clôture docs | GO | ce dossier + archive | Pas de commit de clôture |

**Verdict MA3-C :** GO technique conditionnel (preuves jointes ; pas de GO artistique).  
**Verdict MA3 global :** avancement MA3-C clos documentairement ; MA3 bis/MA4 non ouverts.
