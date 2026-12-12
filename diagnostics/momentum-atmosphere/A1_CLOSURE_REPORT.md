# A1 — Rapport de clôture Atmosphere

**Date :** 2026-12-11  
**Référentiel :** `Momentum_Atmosphere_SPEC_V1.md`  
**Amont :** GO conditionnel A0 → A1  
**Export :** `proof/a1_diagnostic_export.json`

---

## Verdicts

### Verdict technique A1 — **GO conditionnel A2 (socle musical)**

Validé :

- Media Bridge GSMTC réel branché à React (WS + REST).
- Métadonnées Spotify Desktop + multi-sessions + sélection préférant Spotify.
- Pochettes GSMTC décodées (data URL) → lecteur + palette.
- Commandes pause/play avec consentement + observation post-commande (**verified**).
- Kill-switch / consentement / loopback+Origin.
- Lab immersif (chrome escamotable), 3 compositions, horloges, lecteurs, edge styles, Cover Flow, paroles LRC/LRCLIB opt-in.
- Fonds wallpaper-bank / welcome-videos / AnimatedBackground + politique keep|cover + rotation.

Conditionnel / partiel :

- Timeline GSMTC encore souvent `null` (progression « indisponible » honnête).
- WASAPI réel **non installé** → audio = simulé / tone (blocage documenté).
- Process-loopback MS non branché.
- Mesures perf rudimentaires (compteur FPS lab).
- Extraction frames iBaila : outil navigateur fourni, analyse pixel non complétée.

### Verdict artistique A1 — **GO conditionnel (validation humaine requise)**

Progrès net vs A0 (immersif sans barres HTML permanentes, horloge monumentale, lecteur live, edge multi-styles, asymétrie immersive).  
Reste en deçà d’iBaila : matière lumineuse, Cover Flow encore simple, composition « cover » à peaufiner, paroles non synchronisées sans timeline fiable.

### Proposition A2

**GO conditionnel A2** — Scene Studio / layout libre uniquement après validation visuelle humaine + éventuellement WASAPI si prioritaire.

**Ne pas démarrer A2 sans décision explicite.**

---

## A. Résumé

| Livré | Partiel | Bloqué |
| ----- | ------- | ------ |
| Bridge FastAPI + WS | Timeline | WASAPI capture |
| Pochettes réelles | Perf profiling | — |
| Commands + consent | Edge « matière » iBaila | — |
| Lab immersif + 3 comps | Paroles sync | — |
| Color OKLCH | Frame study iBaila | — |

Différences A0 → A1 : mock React remplacé par live ; crash CoverFlow hooks corrigé ; chrome diagnostic escamotable.

---

## B. Intégration musicale

### Spotify Desktop (GSMTC) — **réel**

| Champ | Résultat |
| ----- | -------- |
| Métadonnées | titre/artiste/album (ex. Cristales / Morad) |
| Pochette | data URL ~130kB |
| Timeline | souvent null → `timelineReliable: false` |
| État | playing/paused mappés |
| Commandes | pause→paused, play→playing (**verified** 2026-12-11) |
| Multi-sessions | Spotify scorée même si Windows `current` ≠ Spotify |

### Autre session (`308046B0AF4A39CB`)

Détectée ; sélection manuelle via panneau Sessions.

### Mock

Uniquement si `Force mock` — badge distinct. Pas de bascule silencieuse.

Preuve : `proof/gsmtc_bridge_a1.json`, captures `atmosphere-a1-immersive-live.png`.

---

## C. Audio

| Item | Statut |
| ---- | ------ |
| Méthode | simulé (lab) + `audio_fft_probe` tone |
| WASAPI | `pyaudiowpatch_not_installed` — `proof/wasapi_probe_a1.json` |
| Consentement | prévu UI ; capture réelle non activée |
| Arrêt | N/A (pas de stream ouvert) |

---

## D. Recherche / réutilisation

| Source | Licence | Décision |
| ------ | ------- | -------- |
| PyWinRT GSMTC | MIT | réutiliser API / bridge maison |
| LRCLIB | service gratuit | opt-in client `Lrclib-Client` |
| PyAudioWPatch | Other | pas installé A1 |
| Lively | GPL | pas de code |
| Oswald / Barlow / Bodoni | OFL | fonts lab |

Outil frames : `tools/extract_video_frames.html` (navigateur, sans ffmpeg).

---

## E. Preuves artistiques

| Fichier | Contenu |
| ------- | ------- |
| `proof/atmosphere-a1-immersive-live.png` | Composition immersive + Spotify live |
| `proof/atmosphere-a1-comp-minimal.png` | Minimal |
| `proof/atmosphere-a1-comp-momentum.png` | Momentum (cover) |

Mode immersif : chrome masqué (hover / Ctrl+. / crayon).

---

## F. Comparaison iBaila (critique)

| Domaine | Atmosphere A1 | Écart |
| ------- | ------------ | ----- |
| Typo horloge | Oswald condensé | glyphes custom absents |
| Composition | 3 presets | Scene Studio non fait |
| Lumières | 6 styles canvas | matière moins organique |
| Lecteur | 3 layouts + live | Cover Flow / glass iBaila plus abouti |
| Couleurs | OKLCH image | stabilisation vidéo absente |
| Paroles | LRC + LRCLIB opt-in | sync limitée sans timeline |
| Fonds | banque Momentum | pas Canvas Spotify (volontaire) |

Avis : **socle crédible pour itérer**, pas encore « digne d’iBaila » au sens produit fini.

---

## G. Perf & sécurité

- FPS lab affiché ~temps réel (captures ~60 côté user / ~compteur rAF).
- Long Tasks / GPU / VRAM : **not_tested**.
- Loopback + Origin allowlist ; pas d’auth Bearer (lab hors App) — documenté.
- App Lock / Welcome Gate non modifiés.
- Kill-switch API + fermeture WS à la sortie du lab.

---

## H. Traçabilité (extrait)

| Exigence | Fichier | Preuve | Statut |
| -------- | ------- | ------ | ------ |
| Bridge React | `api_v1_atmosphere.py`, `mediaBridgeClient.js` | live badge + snapshot | verified |
| Pochettes | `atmosphere_media_bridge.py` | dataurl_bytes | verified |
| Commands | bridge `execute_command` | pause/play observed | verified |
| Multi-session | scoring + prefer | snapshot 2 sessions | verified |
| WASAPI | `wasapi_probe.py` | proof json | blocked |
| Immersif UI | `AtmosphereLabRoot.jsx` | screenshots | verified |
| CoverFlow hooks | `CoverFlow.jsx` | lab monte | verified |
| Paroles | `LyricsPanel.jsx` | code + LRCLIB docs | partial |
| Non-régression App Lock | — | non modifié | verified |

---

## I. Instructions utilisateur

1. Backend : `npm run dev:backend` (ou uvicorn `zlib_server:app` port **8000**).  
2. Frontend : `npm run dev` → `http://127.0.0.1:3001/?atmosphereLab=1`  
3. Lancer Spotify Desktop.  
4. Vérifier badge **Media Bridge live**.  
5. **Commandes ON** (confirm) puis play/pause/next.  
6. Sessions : panneau ✎ → choisir source.  
7. Compositions / horloges / edge dans ✎.  
8. LRCLIB : opt-in explicite.  
9. Frames iBaila : ouvrir `diagnostics/momentum-atmosphere/tools/extract_video_frames.html`.  
10. Quitter → lien Quitter / `/`.

### Actions utilisateur encore utiles

- Valider artistiquement les 3 compositions.  
- Installer `PyAudioWPatch` **si** vous acceptez la licence, puis retester WASAPI.  
- Extraire frames iBaila via l’outil HTML et les déposer dans `proof/`.

---

## Réserves transférables → A2 / suite

- Timeline GSMTC nulls.  
- WASAPI.  
- Qualité edge / Cover Flow.  
- Scene Studio.  
- Perf profiling Chrome complet.

## Blocages non transférables

Aucun bloquant absolu du socle bridge+UI (hors choix humain esthétique / audio hardware).

---

**Crash corrigé cette session :** `CoverFlow` — hooks après `return null` → Rules of Hooks ; lab blanc résolu.
