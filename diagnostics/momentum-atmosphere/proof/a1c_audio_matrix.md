# Matrice comparative Audio (A1 Consolidation)

| Solution | Licence | Capture process | Loopback | PyPI/binaires | FastAPI | Stabilité (lab) | Choix |
|---|---|---|---|---|---|---|---|
| capture-system-or-process-audio 1.4.1 | Apache-2.0 | Oui (annoncé+vérifié Spotify.exe) | Oui | PyPI wheels | Oui (thread) | OK smoke | **Sélectionné** |
| PyAudioWPatch | MIT | Non (WASAPI loopback device) | Oui | PyPI (souvent build) | Possible | Non installé (priorité CSPA) | Fallback doc |
| ProcessAudioCapture (tsubome) | ? | Oui (autre API) | ? | Non prioritaire | ? | Non évalué runtime | Non retenu |
| ApplicationLoopback (MS sample) | MS-PL sample | Oui (C++) | N/A | Pas Python | Binding lourd | Non | Référence native |

Environnement : Windows 10.0.26300 (26H2), Python 3.13.9 64-bit (.venv), CSPA installé et smoke OK.
