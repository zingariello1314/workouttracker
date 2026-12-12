# A0 — Registre des dépôts étudiés

*Pas de clone massif dans Momentum. Licences et mécanismes inspectés via GitHub API + docs publiques. Décisions = réutiliser concepts / adapter / réimplémenter / écarter.*

---

## Synthèse des décisions

| Priorité Atmosphere | Décision dominante |
| ------------------- | ------------------ |
| Media Bridge | **Réimplémenter** autour de PyWinRT GSMTC (MIT) — déjà prouvé localement |
| Audio Engine | **Adapter** concepts WASAPI loopback (PyAudioWPatch / samples MS) — pas installé en A0 |
| Edge / composition | **Réimplémenter** en Canvas/WebGL dans le lab ; s’inspirer des overlays open source sans copier |
| Paroles | **Service externe gratuit** LRCLIB plus tard ; pas en A0 |
| Scene Studio DnD | **Réutiliser** dnd-kit (MIT) en A2 |
| Lively / wallpaper desktop | **Écarter** (GPL-3, hors périmètre app-in-browser) |

---

## Entrées détaillées

### 1. pywinrt/pywinrt

| Champ | Valeur |
| ----- | ------ |
| URL | https://github.com/pywinrt/pywinrt |
| Révision examinée | `main` (API GitHub 2026-12-11) ; packages PyPI `winrt-runtime 4.2.1` |
| Licence | **MIT** |
| Sources / docs | README, docs readthedocs, stackoverflow GSMTC patterns |
| Mécanismes | Projection WinRT → `GlobalSystemMediaTransportControlsSessionManager` |
| Compat | Python 3.11+ / Windows ; FastAPI peut envelopper le probe |
| Dépendances | `winrt-runtime`, `winrt-Windows.Media.Control`, Foundation/Streams |
| Limites | Events parfois capricieux ; timeline ticks parfois null |
| Coût | Faible (métadonnées) |
| Pertinence | **Critique** |
| Décision | **Réutiliser** l’API ; **réimplémenter** notre bridge (pas copier une lib GPL) |

**Preuve A0 :** `scripts/atmosphere/gsmtc_probe.py` → `proof/gsmtc_probe_a0.json` (`ok: true`, 2 sessions dont Spotify).

### 2. Gyom03/windows-media-sessions

| Champ | Valeur |
| ----- | ------ |
| URL | https://github.com/Gyom03/windows-media-sessions |
| Licence | **MIT** |
| Mécanismes | Sessions média Windows côté TypeScript |
| Décision | **Adapter** idées d’API session ; pas de dépendance obligatoire |

### 3. ABUCKY0/py-now-playing

| Champ | Valeur |
| ----- | ------ |
| URL | https://github.com/ABUCKY0/py-now-playing |
| Licence | **GPL-3.0** |
| Décision | **Écarter** comme dépendance (GPL) ; patterns GSMTC déjà couverts par PyWinRT MIT |

### 4. s0d3s/PyAudioWPatch

| Champ | Valeur |
| ----- | ------ |
| URL | https://github.com/s0d3s/PyAudioWPatch |
| Licence | **Other / NOASSERTION** (fork PortAudio — vérifier notice avant usage) |
| Mécanismes | WASAPI loopback « what you hear » |
| Décision | **Adapter** concept après lecture licence ; capture globale = consentement explicite |

### 5. microsoft/Windows-classic-samples (ApplicationLoopback)

| Champ | Valeur |
| ----- | ------ |
| URL | https://github.com/microsoft/Windows-classic-samples |
| Licence | Samples Microsoft (conditions MS) |
| Mécanismes | Capture ciblée processus |
| Décision | **Réimplémenter** inspiration process-loopback si fiable ; préférable à capture globale |

### 6. lively-community/lively

| Champ | Valeur |
| ----- | ------ |
| URL | https://github.com/lively-community/lively |
| Licence | **GPL-3.0** |
| Mécanismes | Wallpapers animés WinUI3 desktop |
| Décision | **Écarter** (GPL + hors surface navigateur Momentum) ; inspiration UX uniquement |

### 7. MowkE/cadence

| Champ | Valeur |
| ----- | ------ |
| URL | https://github.com/MowkE/cadence |
| Licence | **null** sur GitHub (non établie) |
| Décision | **Écarter** code ; observer UI paroles/thème album seulement |

### 8. george-g-girgis/GMP

| Champ | Valeur |
| ----- | ------ |
| URL | https://github.com/george-g-girgis/GMP |
| Licence | **MIT** |
| Mécanismes | Overlay glass, lyrics, auto-thème |
| Décision | **Adapter** idées de profondeur / theming ; pas de fork monolithique |

### 9. Eternalynx04/walumina, Twaxxr/wynil, shashvat1965/Lirica, Archimetrix/VIVIMUSIC_WEB, pkgFiles/CanvasSync

Inspectés au niveau métadonnées / README publics pour orientation artistique (lyrics overlays, canvas sync). **Aucun code copié.** Décision globale : **inspiration** ; réimplémentation originale dans Atmosphere.

### 10. clauderic/dnd-kit

| Champ | Valeur |
| ----- | ------ |
| URL | https://github.com/clauderic/dnd-kit |
| Licence | **MIT** |
| Décision | **Réutiliser** en A2 Scene Studio |

### 11. google/fonts Oswald (OFL)

| Champ | Valeur |
| ----- | ------ |
| URL | https://github.com/google/fonts/tree/main/ofl/oswald |
| Licence | **OFL** |
| Décision | **Réutiliser** (déjà via Google Fonts CDN dans le lab) |

### 12. LRCLIB

| Champ | Valeur |
| ----- | ------ |
| URL | https://lrclib.net/docs |
| Décision | A1+ paroles sync ; titre/artiste seulement ; pas A0 |

---

## Dépendances introduites en A0 (environnement local)

- `winrt-runtime`, `winrt-Windows.Media.Control`, `winrt-Windows.Foundation` (+ collections/streams) dans `.venv` — **outil de sonde**, pas encore une route FastAPI production.
