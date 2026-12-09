# MA3 bis — Contrats de stockage

**schemaVersion :** 1  
**encryption :** `dpapi_user`  
**chemin :** `%LOCALAPPDATA%\MomentumAssistant\works\works.db`

## Statuts message

| status | Signification |
|--------|----------------|
| `complete` | Réponse ou message utilisateur finalisé |
| `streaming` | En cours d’écriture |
| `cancelled` | Annulé ; contenu partiel conservé |
| `error` | Erreur provider/moteur |
| `uncertain` | Était `streaming` au crash/redémarrage |

## Rôles

- `system` : produit uniquement par le moteur ; stocké en clair technique non exposé UI
- `user` / `assistant` : contenu chiffré DPAPI

## API

| Méthode | Route | Auth |
|---------|-------|------|
| GET | `/v1/works` | session + durable owner |
| GET | `/v1/works/{id}` | idem |
| GET | `/v1/works/{id}/export` | idem |
| POST | `/v1/works/search` | `{ q }` |
| POST | `/v1/works/{id}` | `{ title?, pinned?, archived? }` ou `{ action: "delete" }` |
| POST | `/v1/conversations` | crée work + conversation |
| GET | `/v1/conversations/{id}` | hydrate mémoire depuis SQLite si besoin |

## Export travail

Format `momentum.assistant.work.export` v1 — peut contenir des infos personnelles.

## Diagnostic

Exclut messages, jetons, codes d’appairage, clés (export System existant).

## Checkpoint streaming

Écriture disque regroupée ≈ toutes les 280 caractères + finalisation transactionnelle.
Perte max potentielle au crash ≈ dernier checkpoint incomplet.
