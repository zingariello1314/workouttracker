# Momentum Assistant — MA1 + MA2

Socle technique indépendant (MA1) + moteur conversationnel local (MA2).  
Aucune dépendance pip runtime. Aucun accès aux données Momentum. Aucun provider cloud.

## Environnement

```powershell
cd assistant
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e .
```

Ne pas utiliser `backend/.venv`. Ollama est un **processus externe** (jamais installé dans ce venv).

## Commandes socle (MA1)

Profil par défaut : `%LOCALAPPDATA%\MomentumAssistant`  
Profil de test : `--home <chemin>`.

```powershell
$env:MA_HOME = "$env:TEMP\ma-demo"
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME start

# autre terminal
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME health
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME status
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME provider
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME diagnostics
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME stop
```

## Conversation CLI (MA2)

Le service doit tourner. La CLI parle au service HTTP (pas à Ollama directement).

```powershell
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME chat
```

Commandes dans le chat : `/new` `/reset` `/status` `/cancel` `/quit`

Provider de test sans Ollama :

```powershell
$env:MA_PROVIDER = "fake"
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME start
```

## Tests

```powershell
$env:MA_PROVIDER = "fake"
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
.\.venv\Scripts\python.exe scripts\run_eval_ma2.py
```

## Routes MA2 (authentifiées)

| Méthode | Route | Rôle |
|---------|-------|------|
| GET | `/v1/provider` | État provider / modèle |
| POST | `/v1/conversations` | Créer un fil |
| GET | `/v1/conversations/{id}` | Infos + messages |
| POST | `/v1/conversations/{id}/messages` | SSE `text.delta` / `text.done` |
| POST | `/v1/conversations/{id}/cancel` | Annuler |
| POST | `/v1/conversations/{id}/reset` | Réinitialiser le contexte |

## Sécurité (rappel)

Écoute `127.0.0.1` uniquement, jeton Bearer, contrôle de `Host` / `Origin`, refus des en-têtes proxy, URL Ollama loopback uniquement, `allowModelPull=false`.
