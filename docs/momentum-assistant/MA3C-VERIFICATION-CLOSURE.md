# MA3-C — Clôture de vérification contradictoire

## A. Identification

| Champ | Valeur |
|-------|--------|
| Phase | MA3-C (vérification corrective, pas nouvelle phase majeure) |
| Date | 2026-12-09 |
| Git SHA | `0411784e8ad84d7dd3e4b45ec0d41906fee742b6` |
| Périmètre | Corriger contradictions P0 ; démontrer Trinity depuis UI Momentum ; pas MA3 bis / MA4 ; pas refonte artistique ; pas commit de clôture |
| Preuves antérieures | Conservées (`ma3c-evidence/`, `MA3C-CLOSURE.md`, `historical/`) |

## B. Réalisation

### Implémenté / corrigé dans ce cycle

1. **Lifecycle / ModuleNotFoundError** — cause : import erroné `momentum_assistant.ollama_portable`. Entrée réelle : `assistant/scripts/ollama_portable.py` via superviseur. Scripts de preuve : fail si exit ≠ 0.
2. **Verrou `_gen_lock` sticky** — cause : `yield` dans `finally` de `stream_chat` + abandon client (`GeneratorExit`) → busy permanent. Correctif : libération synchrone sans yield ; `stream.close()` côté serveur.
3. **Brouillons Workspace invisibles** — cause : `draftsRef` non aligné à la création → `patchDraft` no-op. Correctif dans `WorkspaceSpace.jsx`.
4. **Parcours Chromium réel** — auth → unlock → MI → appairage UI (6 chiffres) → Workspace → message → réponse → follow-up → cancel → reprise → stop UI.
5. **Matrice sécurité pont v2** — status/start/stop/pair-challenge ; 16/16 ; pas de fuite master.
6. **SafeMarkdown Chromium** — 8 fixtures exécutées ; `ALLOWED_ATTR=[]` clarifié.
7. **MA3-BIS-PREP** — identité / session / réconciliation / verrouillage / confidentialité.

### Non rejoué complètement (report documenté)

- Comparaisons personnalité mono-dimension.
- GeometryRange Lab Chromium + Sport pendant génération.
- Export diagnostic UI frais (preuve antérieure redacted conservée).

## C. Architecture (écarts utiles)

- Pont hôte ≠ script lifecycle (confirmé par inspection).
- Appairage : challenge maître via pont → redeem navigateur Origin-bound.
- Une génération active ; cancel ferme le transport ; abort runner GPU non prouvé.

## D. Vérifications exécutées

| Commande / scénario | Résultat |
|---------------------|----------|
| `ma3c-verification-workspace-chat.mjs` | Conversation OK ; follow-up OK ; cancel+reprise OK ; assistant stop OK ; Ollama résiduel si hors superviseur |
| `ma3c-host-security-matrix-v2.mjs` | pass 16 / fail 0 |
| `ma3c-safemarkdown-chromium.mjs` | ok true |
| Smoke engine PING-OK | stream 200 ; `activeGeneration=false` |

## E. Preuves fonctionnelles clés

- Capture conversation : `ma3c-verification-evidence/screenshots/04-workspace-conversation.png`
- Journal : `workspace-chromium-chat.json` (`reply_1.ok=true`, `followup.ok=true`, `reprise.ok=true`)
- Host : `host-security-matrix.json`
- SafeMarkdown : `safemarkdown-chromium.json`
- Cancel historique : `cancel-recover-retry-explanation.json`

## F. Performance

Preuves Node (rebuild/cache/streaming) conservées dans `ma3c-evidence/`. Fluidité GeometryRange React + Sport pendant gen : **non re-démontrées** dans ce cycle.

## G. Sécurité

- Matrice pont complète (stop inclus).
- Pas d’injection jeton maître navigateur.
- Origin/Host ≠ substitut d’auth (401 sans Bearer).

## H. Limites résiduelles

- `inferenceAbortProven: false`
- Variabilité / refus Qwen (ex. refus de répéter un mot-code)
- Ownership Ollama si démarré hors superviseur
- Métriques CPU/GPU/VRAM absentes
- P1 perf browser / Sport-during-gen / export UI frais partiels

## I. Portes originales C0–C8

| Porte | Signification | Statut |
|-------|---------------|--------|
| C0 | Validation technique interface | Partiellement démontré |
| C1 | Cycle de vie | Partiellement démontré |
| C2 | Sécurité | **Démontré** |
| C3 | Conversation UI permanente | **Démontré** |
| C4 | Personnalité / modèles | Partiellement démontré |
| C5 | Administration | Partiellement démontré |
| C6 | Performance générale | Partiellement démontré |
| C7 | Préservation / maturité | **Démontré** |
| C8 | Préparation MA3 bis | **Démontré** |

## J. Restitution externe

Lire en priorité : ce fichier, `MA3C-VERIFICATION-EVIDENCE.json`, `workspace-chromium-chat.json`, capture `04-workspace-conversation.png`, `host-security-matrix.json`, `cancel-recover-retry-explanation.json`, `MA3-BIS-PREP.md`.

## K. Verdict

**GO conditionnel** vers la *préparation* MA3 bis (pas d’ouverture automatique).

Conditions précises avant ouverture MA3 bis :

1. Arrêt lifecycle sans ambiguïté ownership (assistant + Ollama propriétaire via superviseur).
2. Aucun défaut critique de sécurité pont (matrice actuelle verte).
3. Conversation réelle depuis Workspace toujours démontrable (preuve 04).
4. Cancel visible + reprise fiables (démontrés ; abort GPU reporté).
5. Contrats MA3-BIS-PREP acceptés pour la persistance future.

Non bloquant : réserves artistiques, métriques matérielles manquantes, variabilité personnalité, optimisations graphiques secondaires.

**Aucune ouverture automatique MA3 bis / MA4. Aucun commit de clôture.**
