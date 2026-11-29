# Manifeste de qualité des timelines TRINITY

> Distinctions (v3.3) :
> - **Moteur** respecte les timestamps ≠ timestamps **fidèles** aux paroles.
> - **RMS / énergie** ≠ alignement lexical (faster-whisper).
> - Test Node `snapshotAt` = preuve moteur, **pas** preuve perceptuelle.
> - Repères **protected** (ex. TRINITY S.Pri) ne sont jamais écrasés silencieusement.

Générateur : `tools/trinity-align/pipeline_whisper.py` (venv `.venv313`).

| Fichier | Méthode | Qualité | Lexical | Notes |
|---------|---------|---------|---------|-------|
| simulation.json | whisper + remap manuel v3.2 | lexical-whisper-manual | oui | backup `simulation.v31-energy.bak.json` |
| init.json | whisper remap | lexical-whisper | oui | v3.3 |
| train.json | whisper fenêtre séquentielle | lexical-whisper-partial | partiel | uncertain signalés ; backup `train.pre-v33.bak.json` |
| manuel.json | whisper fenêtre (ASR partiel) | lexical-whisper-partial | partiel | musique/ambiant ; SyncLab |
| trinity-face.json | whisper sans VAD + fenêtre | lexical-whisper-partial | partiel | backup `trinity-face.pre-v33.bak.json` |
| hillz-end.json | énergie + correction manuelle | manual-correction | non | **TRINITY 18680–19120 protégé** |
| welcome / login / interaction / crash | n/a UI | n/a | — | pas de typewriter vocal |

## Protections

- hillz-end : mot `TRINITY` startMs=18680 endMs=19120
- Corrections SyncLab : `timelineOverrides.js` (localStorage)

## Priorité écoute humaine

1. manuel / trinity-face (passages uncertain)
2. train
3. simulation (réglages fins SyncLab)
4. hillz — ne pas écraser TRINITY
