# RISK_REGISTER

**Date :** 2026-12-23  
Probabilités : estimation d’après le code, pas d’après un incident observé en IDB.

| ID | Description | Cause | Périmètre | Gravité | Probabilité | Détection | Prévention | Récupération | Blocage |
|---|---|---|---|---|---|---|---|---|---|
| R1 | Perte de justifications au load | `cleanJustifications` / `createdAt` | historique | Critique | Moyenne-haute si données anciennes | dump brut vs mémoire | migration douce | backup / export | GO CSC-1 bloqué sans dump |
| R2 | Écrasement par save `{}` | champ absent | agrégat | Critique | Moyenne | tests save | ne jamais default `{}` si undefined involontaire | preImport backup | oui |
| R3 | Altération des séances | chantier trop large | P01 | Critique | Faible si P01 tenu | empreintes | hors `workoutSessions` | rollback | oui |
| R4 | Cache Récap périmé | fingerprint incomplet | analyses | Majeure | Haute | test T66 | inclure justifs | reload période | non |
| R5 | Fausse séance manquée | date à date sans swap | Récap | Majeure | Haute | cas R02 | résolution cycle | correction UI | non |
| R6 | Auto-repos massif faux | règles prématurées | historique | Critique | Haute si lancé trop tôt | revue échantillon | pas de backfill avant règles | ne pas écrire | oui pour CSC-2 |
| R7 | Écrasement manuel par auto | P04 | déclarations | Critique | Faible aujourd’hui (pas d’auto) | tests | priorité manuelle | restore | oui |
| R8 | Double vérité P7 / calendrier | deux canaux | analyses | Majeure | Haute | T67 | brancher calendrier | — | non |
| R9 | Conclusion médicale | SmartBalancing / coach | UX | Majeure | Moyenne | revue textes | P10 | reformuler | non |
| R10 | Programme actuel sur le passé | worker / 28 j | P09 | Majeure | Haute | tests historiques | snapshots | — | non |
| R11 | Cloud merge swaps | fusion peu profonde | multi-appareil | Majeure | Faible si flag off | test merge | merge profond | — | non |
| R12 | Mobile divergent | app séparée | cohérence | Majeure | Moyenne | T60/T75 | contrat données | — | non |
| R13 | Strip vs coexistence | politique R06 | justifs | Moyenne | Haute (incohérence UI/code) | T69 | arbitrage | — | non |
| R14 | Données santé en export / logs | P confidentialité | local | Majeure | Moyenne | revue export | pas d’API externe | — | non |
| R15 | Perf recalcul | nouveau contexte | UI | Moyenne | Moyenne | baseline | recalcul ciblé | — | non |
| R16 | Récupération inventée | reconstruction présentée comme retrouvée | confiance | Critique | Moyenne si on backfill | journal | distinguer reconstruit / retrouvé | — | oui |
