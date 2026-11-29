# MA1 — Clôture

Date : 28 novembre 2026.  
Périmètre : `assistant/` + ce document. Aucune modification de `src/`, `backend/`, ni de `npm run dev`.

## Verdict

**MA1 GO.**

Le service démarre, répond sur `127.0.0.1` avec jeton, refuse le second exemplaire, récupère après crash, s’arrête, libère le port, et les 31 tests automatisés passent. Mesures publiées ci-dessous. Aucune dépendance lourde. Aucune donnée Momentum touchée.

## Arborescence livrée

```text
assistant/
  .gitignore
  pyproject.toml          # dependencies = []
  README.md
  .ma1-measurements.json  # résultat des mesures (généré)
  .venv/                  # virtualenv dédié, hors git
  momentum_assistant/
    __init__.py           # version, codes de sortie
    __main__.py           # CLI
    atomic.py
    config.py
    diagnostics.py
    journal.py
    lock.py               # verrou msvcrt + identité
    paths.py
    process_info.py
    protocol.py           # contrat v1 + types réservés
    security.py
    server.py             # HTTP stdlib
    service.py            # cycle de vie
    state.py
    tokenstore.py
  scripts/measure_ma1.py
  tests/
    support.py
    test_config.py
    test_security.py
    test_state_token_lock.py
    test_integration.py
    test_isolation.py
```

## Dépendances

| Dépendance | Justification |
|---|---|
| Aucune (runtime) | Stdlib uniquement : `http.server`, `json`, `msvcrt`, `ctypes`, `logging` |
| `setuptools` (venv) | Installation éditable du paquet local |
| Python ≥ 3.11 | Testé avec le venv `assistant/.venv` (3.13) |

## Commandes

```powershell
cd assistant
.\.venv\Scripts\python.exe -m pip install -e .

# profil isolé recommandé pour les essais
$env:MA_HOME = "$env:TEMP\ma-demo"
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME start

# autre terminal
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME health
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME status
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME diagnostics
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME doctor
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME token show
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME stop

.\.venv\Scripts\python.exe -m unittest discover -s tests -v
.\.venv\Scripts\python.exe scripts\measure_ma1.py
```

Profil par défaut hors `--home` : `%LOCALAPPDATA%\MomentumAssistant`.

## Contrat de communication (v1)

Protocole : `momentum.assistant.v1` (`protocolVersion: 1`).

Enveloppe commune (`protocol.envelope`) : `protocol`, `protocolVersion`, `compatible`, `requestId`, `sessionId`, `conversationId`, `type`, `timestamp`, `ok`, `result`, `error`.

Routes MA1 :

| Méthode | Chemin | Auth | Effet |
|---|---|---|---|
| GET | `/v1/health` | Bearer | Santé |
| GET | `/v1/status` | Bearer | État |
| GET | `/v1/diagnostics` | Bearer | Diagnostic non sensible |
| POST | `/v1/shutdown` | Bearer | Arrêt ordonné |
| POST | `/v1/token/rotate` | Bearer | Rotation ; le nouveau jeton n’est **pas** renvoyé dans le corps |

Types réservés (non traités) : `text.delta`, `text.done`, `transcript`, `tool.call`, `tool.result`, `confirmation.*`, `speech`, `notice`, `progress`, `state`, `cancel`.

## Sécurité — modèle de menace

**Protège contre :** page web malveillante (DNS rebinding / Origin), requêtes sans jeton, en-têtes proxy, bind hors loopback, double instance.

**Ne protège pas contre :** un processus du même utilisateur Windows qui lit le fichier `token` (ACL utilisateur) ou qui parle déjà en loopback avec le jeton. Documenté explicitement.

Association navigateur future (non implémentée) : le navigateur ne peut pas lire le fichier. Options retenues pour MA3 :

1. **Appairage explicite** — le CLI affiche un code court à usage unique ; l’UI le saisit une fois ; le service émet un jeton de session navigateur distinct, révocable.
2. **Superviseur local** — petit lanceur déjà authentifié qui démarre le service et injecte le jeton dans une API chrome privée (hors bundle Vite public).

Le jeton n’est jamais dans le code, les logs, les URL, ni un `.env` Vite.

## Tests exécutés

```text
31 tests, OK, ~13,5 s
```

Couverture : config (atome, illisible), sécurité (Host/Origin/proxy/jeton), états, verrou obsolète/invalide, intégration réelle (start/stop, double start, simultané, crash, port occupé, logs sans secret), isolation (pas de deps lourdes, pas de littéraux IndexedDB).

Démonstration manuelle : health OK, status `idle`, diagnostics, jeton invalide → `401 unauthorized`, stop → exit 0.

## Mesures (3 runs, profil temporaire)

Fichier : `assistant/.ma1-measurements.json`.

| Métrique | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| Démarrage → health (s) | 0,96 | 0,62 | 0,62 |
| Arrêt (s) | 0,72 | 0,69 | 0,69 |
| Δ CPU sur 15 s (s) | 0,0 | 0,0 | 0,0 |
| RSS (Mo approx.) | 4,0 | 4,0 | 4,0 |
| Threads | 2 | 2 | 2 |
| Latence status médiane (s) | 0,12 | 0,13 | 0,11 |
| Sightings non-loopback | 0 | 0 | 0 |
| Port ouvert après stop | non | non | non |
| Processus vivant après stop | non | non | non |

Observation réseau via `netstat -ano` rattaché au PID : uniquement du loopback pendant les 15 s.

Baseline Momentum (`perf:baseline`) : **non produite** ici. Aucun outil n’a été lancé contre l’historique personnel. Elle reste **obligatoire avant MA3** (premier import UI).

## Isolation

- Virtualenv : `assistant/.venv`, distinct de `backend/.venv`.
- Aucun import FastAPI, Whisper, Ollama, torch, openwakeword, etc.
- Aucune ouverture de micro, aucun modèle.
- Aucune référence code à `WorkoutTrackerDB` / `GarminDataDB` / `QuietQuestDB`.
- Travaux préexistants (P7, `SettingsTab`, `auth_server.db`, etc.) non touchés.

## Écarts avec MA0

| Point MA0 | MA1 |
|---|---|
| FastAPI envisagé plus tard | HTTP stdlib, interface remplaçable |
| Dossiers `providers/`, `audio/`, `tools/`, `memory/` | Non créés vides ; frontières documentées |
| Copie de `http_local.py` Jarvis | Code original inspiré des mêmes contrôles |
| Seuil 15 % non-régression | Mesures absolues MA1 publiées ; seuil UI reporté à MA3 |

## Retour arrière

Supprimer `assistant/` (sauf si vous conservez la doc). Retirer `docs/momentum-assistant/MA1-*.md` si besoin. Aucun autre fichier Momentum n’est couplé.

## Prérequis MA2

Voir [MA1-MA2-PREP.md](MA1-MA2-PREP.md). Ne pas commencer sans validation explicite.
