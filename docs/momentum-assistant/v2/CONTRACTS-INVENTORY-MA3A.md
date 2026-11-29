# Inventaire des contrats MA3-A (exploitable MA3-B)

Auth : **master** = fichier token CLI · **session** = Bearer après redeem · **anonymous** = redeem seul.

| Méthode | Route | Auth | États / erreurs | Dispo | Notes |
|---------|-------|------|-----------------|-------|-------|
| GET | `/v1/health` | master\|session | 200 / 401 | oui | |
| GET | `/v1/status` | master\|session | 200 | oui | lifecycle + capabilities |
| GET | `/v1/diagnostics` | master\|session | 200 | oui | sans secrets |
| GET | `/v1/provider` | master\|session | 200 / 503 | oui | |
| GET | `/v1/capabilities` | master\|session | 200 | oui | maturité≠dispo |
| GET | `/v1/events` | master\|session | 200 | oui | ring borné |
| GET | `/v1/pair/sessions` | master\|session | 200 | oui | métadonnées sans tokens |
| GET | `/v1/conversations/{id}` | master\|session owner | 200 / 404 | oui | cloisonnement owner_key |
| POST | `/v1/pair/challenge` | **master** | 200 / 403 | oui | code ~60 s |
| POST | `/v1/pair/redeem` | anonymous+Origin | 200 / 401 / 429 | oui | one-shot |
| POST | `/v1/pair/revoke` | session ou master | 200 | oui | |
| POST | `/v1/conversations` | master\|session | 201 | oui | owner tagué |
| POST | `/v1/conversations/{id}/messages` | owner | SSE | oui | requestId client |
| POST | `/v1/conversations/{id}/cancel` | owner | 200 | oui | |
| POST | `/v1/conversations/{id}/reset` | owner | 200 | oui | |
| POST | `/v1/shutdown` | **master only** | 202 / 403 | oui | |
| POST | `/v1/token/rotate` | **master only** | 200 / 403 | oui | révoque sessions |

## Ce que les 7 espaces peuvent déjà exploiter

| Espace | Raccordable maintenant | Préparable UI | Non dispo |
|--------|------------------------|---------------|-----------|
| Accueil | health / capabilities (honnête) | CTA conversation | démarrage process depuis UI |
| Dashboard | capabilities | cartes statut | analytique |
| Workspace | chat SSE + cancel + conversations | layout 3 zones | travaux persistants |
| Activité | events (techniques) | liste | proactivité métier |
| Mémoire | — | stubs | MA8 |
| Laboratoire | — | stubs | voix / perso |
| Système | status, diagnostics, pair sessions, lifecycle prefs | panneaux | superviseur UI (MA3-C) |

## Menaces hors modèle

- Processus même utilisateur lisant `token`.
- Garantie hors-ligne exhaustive (R-MA2-04).
- Abort runner Ollama (R-MA2-01).
