# Matrice de maturité — MA3 bis

| Capacité | Avant | Après | Preuve |
|----------|-------|-------|--------|
| Cycle de vie Ollama propriétaire | Défaillant (ok:false ports) | Démontré | bis0-lifecycle + host-stop |
| Conversations durables | Mémoire processus | SQLite + DPAPI | campagne ABC |
| Identité durable | Session hash | Momentum user id lié au pair | pairing + host |
| Isolation comptes | owner_key session | owner_id + 401 foreign | campagne B |
| Gestion travaux | Brouillons locaux | list/search/pin/archive/delete/export | API + Workspace F1 |
| Reprise contexte | Perdue au restart | Historique exact ; modèle parfois refuse | ABC T4 |
| Perf bibliothèque | N/A | list/search ms @ 25k msgs | bis-perf-synthetic |
| Artefacts MA5+ | Absents | Table stub | schema |
| Accès métier MA4 | Interdit | Toujours interdit | hors périmètre |
