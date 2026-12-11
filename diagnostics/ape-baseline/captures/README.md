# Captures Flight Recorder — baseline pré-APE

Déposer ici les exports navigateur (profil de **test** uniquement) :

- `baseline-pre-ape-YYYYMMDD-cold.json`
- `baseline-pre-ape-YYYYMMDD-warm.json`
- `post-ape-YYYYMMDD-warm.json` (après branchement post-save)

Protocole : `../APE_TODAY_PERF_BASELINE_PROTOCOL.md`

Résumé local (sans données personnelles) :

```bash
node diagnostics/ape-baseline/summarize-today-flight.mjs diagnostics/ape-baseline/captures/baseline-pre-ape-….json
```
