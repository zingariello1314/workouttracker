# ARCHITECTURE-DECISIONS-V2 (MA3-A)

## Décisions prises

| ID | Décision | Justification |
|----|----------|---------------|
| AD-V2-01 | Appairage par **code one-shot** + jeton de **session navigateur** distinct du jeton maître | Le navigateur ne lit pas le fichier `token` ; CORS ≠ auth ; MA1 option 1 retenue comme plus portable sans API Chrome privée |
| AD-V2-02 | Superviseur = CLI Python léger (`momentum_assistant.supervisor`) | Pas d’hébergement permanent dans le backend Momentum ; ownership PID+exe |
| AD-V2-03 | Assistant **désactivé** par défaut ; démarrage **manuel** ; pas de Windows auto ; pas de preload auto | Prudence lifecycle |
| AD-V2-04 | Client React isolé sous `runtime/` ; pas de token dans contexte global Momentum | Éviter rerenders / latences historiques |
| AD-V2-05 | Garde `generationGuard` côté client pour fragments tardifs | R-MA2-02 ; n’affirme pas l’abort runner |
| AD-V2-06 | Sessions révoquées à la rotation du jeton maître | Séparation master/session |
| AD-V2-07 | Préférences lifecycle en localStorage dédié, hors sync distante | Confidentialité |
| AD-V2-08 | Prototypes 7 espaces conservés ; DA non figée en MA3-A | MA3-B |
| AD-V2-09 | Avancement technique **indépendant** de la validation artistique définitive | MA3-C ouverture |
| AD-V2-10 | Classification frontend F0–F3 ; F3 interdit en MA3-C | MA3-C |
| AD-V2-11 | Cycle de vie UI via pont hôte Momentum (`/api/v1/assistant-host/*`) — opérations prédéfinies uniquement ; jeton maître jamais au navigateur | MA3-C.1 |
| AD-V2-12 | Référence MA3-C = dépôt branché + MI-ART v3.1 ; ne pas revenir à MA3-B nu | MA3-C |

## Décisions reportées

| Sujet | Phase |
|-------|-------|
| Direction artistique définitive | MA3-B |
| Persistance travaux | MA3 bis |
| Superviseur graphique / tray | MA3-B/C |
| Abort réel runner Ollama | MA6 / registre R-MA2-01 |
| Porte confidentialité renforcée avant données perso | avant MA4 (R-MA2-04) |
| Timeouts HTTP distincts load vs stream | R-MA2-10 |

## Flux

```
Navigateur --(Origin allowlist + session Bearer)--> Assistant HTTP 127.0.0.1
CLI/Superviseur --(master Bearer)--> Assistant
Assistant --(HTTP loopback)--> Ollama portable (si provider ollama)
Appairage: CLI pair → code → POST /v1/pair/redeem → sessionToken
Cancel: UI cancel → POST .../cancel + generationGuard bloque deltas
Arrêt: superviseur stop → /v1/shutdown (master) → ownership check
```

## Contradictions éventuelles avec l’archi initiale

- Roadmap MA0 présentait MA3 comme « réglages visibles » ; V2 élargit MA3 en environnement produit (A/B/C) + bis. Les anciens documents restent historiques.
- Option superviseur « API chrome privée » (MA1) non retenue pour MA3-A faute de host natif ; reste option future.
