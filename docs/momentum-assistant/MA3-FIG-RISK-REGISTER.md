# Registre des risques MA3 FIG

## Bloquants pour clôture définitive MA3

| ID | Risque | Statut |
|----|--------|--------|
| FIG-1-E2E | Parcours Chromium verrouillage 17 étapes non exécuté | Ouvert |
| FIG-5 | Cohabitation Sport+génération non mesurée | Ouvert |

## Acceptables sous justification

| ID | Risque | Justification |
|----|--------|---------------|
| Qwen-sem | Faiblesses sémantiques ponctuelles | Infra prouvée ; FIG-2 a réussi un cas naturel |
| GPU-abort | Arrêt GPU non instrumenté | Flux/droits maîtrisés |
| DPAPI-title | Titres SQLite potentiellement en clair | Documenté ; messages chiffrés |
| WAL-SHM | Fichiers WAL/SHM variables | Pas de claim forensique |
| Art-F3 | Direction artistique | Registre indépendant |

## Hors modèle de menace retenu

- Isolation absolue réseau / pare-feu durable
- Protection contre tous processus du même compte Windows (DPAPI CurrentUser)
- Effacement forensique
