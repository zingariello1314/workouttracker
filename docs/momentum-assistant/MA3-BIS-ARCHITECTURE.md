# MA3 bis — Architecture

## Choix du stockage

**SQLite dédié** sous `%LOCALAPPDATA%\MomentumAssistant\works\works.db`.

### Alternatives étudiées

| Option | Pourquoi écartée / limitée |
|--------|----------------------------|
| localStorage unique | Pas transactionnel ; quota ; source de vérité navigateur divergente |
| IndexedDB (sport/livres) | Couplage aux bases métier ; cycle de vie navigateur ; pas propriétaire du service assistant |
| Fichiers JSON par conversation | Concurrence faible ; migrations difficiles |
| SQLCipher / dépendance crypto | Non disponible dans le venv assistant ; DPAPI OS préféré |

### Pourquoi SQLite

- Intégrité transactionnelle (WAL) pour streaming + finalisation
- Survit au redémarrage navigateur **et** service
- Isolation `owner_id` durable
- Migrations versionnées (`schema_meta`)
- Extensible artefacts / générations sans réécriture
- Indépendant des bases sportives Momentum

## Source de vérité

| Entité | Source de vérité | Cache |
|--------|------------------|-------|
| Travaux | SQLite `works` | liste UI bornée |
| Conversations | SQLite `conversations` | `ConversationStore` mémoire processus |
| Messages | SQLite `messages` (contenu DPAPI sauf system) | hydratation à la sélection |
| Générations | SQLite `generations` | — |
| Brouillons UI | localStorage scopé userId | jamais 2e base conversationnelle |
| Préférences MI | localStorage | — |
| Session assistant | mémoire processus PairingStore | sessionStorage token |

## Entités (contrat v1)

- `works` — titre, owner_id, pinned, archived, primary_conversation_id
- `conversations` — work_id, owner_id, state
- `messages` — role, content_enc (DPAPI), ordinal, status
- `generations` — request_id, model, status, timestamps
- `artifacts` — structure préparée, non peuplée analytiquement
- `work_events` — événements durables optionnels

## Flux

1. Appairage hôte authentifié Momentum → `durableOwnerId` dans challenge → session
2. `POST /v1/conversations` → crée work + conversation SQLite + mémoire
3. `POST .../messages` → persist user + assistant streaming ; checkpoints ~280 car. ; finalize
4. Redémarrage service → `mark_streaming_uncertain_on_startup` ; messages rechargés via hydrate
5. Frontend : `listWorks` / merge brouillons (`worksSync.js`) — F1

## Limites

- DPAPI protège contre un autre compte Windows, pas contre un processus même utilisateur
- Recherche contenu = déchiffrement borné temporaire (pas FTS clair)
- Checkpoint : perte max ≈ dernier bloc < 280 caractères si crash brutal
