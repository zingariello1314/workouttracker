# Trinity Align (dev only)

Environnement Python **isolé** pour produire des timelines JSON TRINITY.

- Ne pas importer depuis le frontend React.
- Ne pas mélanger avec `assistant/` ni son venv.
- Les artefacts JSON vont dans `src/modules/intelligence/trinity/timelines/`.
- Aucun modèle n’est chargé au runtime du didacticiel.

## Setup — énergie (léger, Python 3.14 OK)

```powershell
cd tools/trinity-align
py -3.14 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Setup — alignement lexical (faster-whisper, Python 3.13)

Python 3.14 : wheels Whisper/torch souvent absents. Utiliser **3.13 isolé** :

```powershell
cd tools/trinity-align
C:\Python313\python.exe -m venv .venv313
.\.venv313\Scripts\Activate.ps1
pip install faster-whisper mutagen
```

Décoder l’audio en WAV 16 kHz mono (évite un bug PyAV 19 / `metadata_errors`) :

```powershell
# ffmpeg-static déjà présent sous %TEMP%\ffbin\...
ffmpeg -y -i ..\..\public\trinity-assets\simulation.mp3 -ac 1 -ar 16000 ..\..\artifacts\mi-trinity-diag\simulation.wav
.\.venv313\Scripts\python.exe run_sim_whisper.py
.\.venv313\Scripts\python.exe build_simulation_timeline.py
```

WhisperX complet (torch + alignement phonétique) n’a pas été installé ici :
`faster-whisper` (CTranslate2, CPU INT8) fournit déjà des timestamps mot-à-mot
exploitables, puis un remap manuel conserve les dialogues de référence.

## Usage énergie

```powershell
python align_energy.py --all
```

## Pipeline unique (v3.3)

```powershell
.\.venv313\Scripts\python.exe pipeline_whisper.py --all-priority --write
.\.venv313\Scripts\python.exe pipeline_whisper.py --file hillz-end.mp3 --dry-run
```

- Retry sans VAD si trop peu de mots
- Remap dialogues de référence (jamais d’écrasement du texte)
- Protections (TRINITY S.Pri) + backups `*.pre-v33.bak.json`
- Comparaisons : `artifacts/mi-trinity-diag/compare_*_v33.json`

## Artefacts

- `artifacts/mi-trinity-diag/whisper_*.json` — sortie ASR brute
- `artifacts/mi-trinity-diag/timeline_*_whisper.json` — preview
- `src/.../timelines/*.pre-v33.bak.json` — backups avant v3.3
- `src/.../timelines/simulation.v31-energy.bak.json` — backup v3.1
