# Momentum Assistant — MA1

Socle technique indépendant. Aucune IA, aucun micro, aucune donnée Momentum.

## Environnement

```powershell
cd assistant
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e .
```

Ne pas utiliser `backend/.venv`.

## Commandes

Profil par défaut : `%LOCALAPPDATA%\MomentumAssistant`  
Profil de test : `--home <chemin>` ou `$env:MOMENTUM_ASSISTANT_HOME`.

```powershell
# démarrer (bloque)
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:TEMP\ma-demo start

# dans un autre terminal
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:TEMP\ma-demo health
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:TEMP\ma-demo status
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:TEMP\ma-demo diagnostics
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:TEMP\ma-demo doctor
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:TEMP\ma-demo token show
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:TEMP\ma-demo stop
```

## Tests

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
.\.venv\Scripts\python.exe scripts\measure_ma1.py
```

## Sécurité (rappel)

Écoute `127.0.0.1` uniquement, jeton Bearer, contrôle de `Host` / `Origin`, refus des en-têtes proxy. Le loopback ne protège pas contre un malware du même utilisateur Windows.
