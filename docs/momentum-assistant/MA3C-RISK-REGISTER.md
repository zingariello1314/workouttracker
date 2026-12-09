# MA3-C — Registre des risques techniques

| ID | Risque | Sévérité | Statut | Mitigation / preuve |
|----|--------|----------|--------|---------------------|
| R-OLLAMA-01 | Démon Ollama arrêté / PID périmé | Haute | Mitigé session | `daemon_stopped_stale_pid` ; start via `ollama_portable` + host start |
| R-CANCEL-01 | Annulation n’arrête pas le runner GPU | Moyenne | Ouvert | `inferenceAbortProven: false` ; transportClosed démontré |
| R-BUSY-01 | Nouvelle génération pendant lock | Moyenne | Mitigé | `abort_active` + attente idle avant reprise |
| R-HOST-01 | Pont hôte sans auth | Haute | Mitigé | Bearer + Origin/Host + rate-limit ; matrice 6/6 |
| R-PAIR-01 | pair-challenge sans auth | Haute | Mitigé | 401 sans Bearer |
| R-MEM-01 | Conversations volatiles | Moyenne | Accepté MA3-C | MA3 bis |
| R-UI-PAIR-01 | UI permanente non appairée | Moyenne | Ouvert usage | Appairage manuel utilisateur |
| R-PERF-01 | Bancs Node ≠ navigateur GPU | Basse | Documenté | mesures séparées ; pas de Worker imposé |
| R-ART-01 | Confusion réserve artistique / blocage | Basse | Règle | registre AR-* distinct |
