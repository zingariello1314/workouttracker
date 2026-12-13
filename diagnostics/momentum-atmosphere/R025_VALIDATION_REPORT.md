# R025 — Convergence produit, intégration verticale et finalisation artistique

**Révision :** Atmosphere Lab · R025  
**Date :** 2026-12-13  
**A3 :** **largement fermée** (VERT-PERSIST + QQ XP + SESSION-DATE save + calendrier barres démo)  
**A4 :** expérimentale (**transversal PASS** · **settings PASS** · App Lock **11/2** auth serveur — non activé en prod)  
**AXE3 artistique :** Lyrics/Color, Edge, Wallpaper, Cover, Selects — **GO** (preuves Chromium)  
**Commits :** aucun

Export : `proof/r025_diagnostic_export.json`  
Références : SPEC V1, R018 §20, R021–R024 (conservés).

---

## Synthèse par axe

| Axe | Résultat |
|---|---|
| 1 — A3 métier | **VERT-PERSIST GO** · **QQ XP GO** · **SESSION-DATE save GO** · calendrier densités **GO (démo)** |
| 2 — A4 expérimental | Transversal **PASS** (Sport+Analyse) · Settings **PASS** (prefs+panneau) · App Lock **11/2** (`:3001` server) |
| 3 — Art + ergonomie | Selects **GO** · vertical contain/ambient **GO** · Edge ambient/pulse/liquid-wave **GO** · Wallpaper **GO** · Cover Flow **GO** · Lyrics/Color **GO** |
| 4 — Garanties | App Lock **11 PASS / 2 FAIL** (`:3001` server) · PERF **ouvert** · WS **27/0** acquis R024 |

---

## AXE 1 — Parcours métier A3

### VERT-PERSIST-01 + QuietQuest

| Élément | Statut | Preuve |
|---|---|---|
| Abort R024 (stdout vide) | **Cause connue** | fonts DCL + redirect 127→localhost + kill avant step/finally |
| Smoke R025 | `commit` + fonts abort + `localhost` + `atmosphereOrigin=keep` | `r025_vert_persist_smoke.mjs` |
| Register+login | **GO** | `r025_vert_persist.json` |
| Mutation Lab | **GO** | coche/reps/poids |
| Shell hydrate | **GO** (~42 s puis ~30 s QQ) | `loading:false`, checked |
| Sport Aujourd’hui / Calendrier | **GO** | equivalence |
| QuietQuest XP `updateUserXP` | **GO** | `r025_quietquest.json` — XP 0→10, engine live + IDB |
| Compte personnel | **Non** | — |

### SESSION-DATE rétroactif

| Cas | Statut | Preuve |
|---|---|---|
| Séance veille + afterMidnight | **GO** | `r025_session_date_save.json` |
| Agrégat conserve check veille | **GO** | — |
| Nav Hier/Aujourd’hui | **GO** R024 | `r024_session_date.json` |

### Calendrier modes + barres

Correctifs : CSS absolute Lab · stripes démo · `layoutDemo` prime URL · fallback activity-mark · `resolveMarkerMode(headerMode)`.

| Densité | Mode | barVisible |
|---|---|---|
| Standard | stripes | **83** |
| Détaillé | stripes | **83** |
| Compact | thin-stripe | **83** (condensé) |

Preuves : `r025_calendar_selects_player.json`, `r025_calendar_bars_standard.png`.  
Limite : démo URL, pas séances Sport auth live ; audit 1–8 mois multi-tailles **partiel**.

---

## AXE 2 — A4 expérimental

| Élément | Statut | Preuve |
|---|---|---|
| Prefs expérimentales (écran/loading/bouton/pin/quick/shortcut) | **GO** | `r025_settings.json` |
| U01–U10 / L01–L07 / U10 / L07 | **GO** | idem |
| Boundaries Welcome ≠ App Lock ≠ transversal | **GO** | idem |
| Panneau Settings Momentum UI | **GO** | `settings-panel` + composant câblé |
| Transversal Sport/Analyse → retour exact | **PASS** | `r025_transversal.json` + 6 PNG (`:3012`, z-index 9990, timeout 60 s) |
| Entry hors auth/pricing | **GO** | `App.jsx` |
| Prod Atmosphere | **Non** | — |

---

## AXE 3 — Artistique et ergonomie

### Selects

**GO** — scheme dark, options peintes ; Scene Studio menu ouvert (`r025_selects_open.json` + png) ; calendrier (`r025_selects_open_calendar.png`). Unlock/Loading : peu/pas de selects.

### Lecteur vertical

**GO** — `data-art-fit=ambient`, `background-size:contain` (Lab DOM).

### Moteurs artistiques

| Parcours | Statut | Preuve |
|---|---|---|
| Edge ambient / pulse / liquid / liquid-wave | **GO** (sim + envelope attack/release/diffusion/spatial) | `r025_edge_lighting.json` |
| Wallpaper associations/rotations/prefs/revert | **GO** | `r025_wallpaper.json` |
| Cover Flow profondeur/perspective/inertie/fit | **GO** | `r025_cover_flow.json` + png |
| Lyrics + Color 8 styles | **GO** | `r025_lyrics_color.json` — 8 styles, palette cover, LRC+positionMs ; écart soft : `data-seek` caps Spotify |

---

## AXE 4 — Garanties

### App Lock

Rejeu [AXE4 App Lock](dd290b28-b13e-4e2d-ba82-b29f34941ee9) sur `http://127.0.0.1:3001` (`atmosphereOrigin=keep`, `__P8_AUTH__.register+login`, auth **server**) :

| Résultat | Détail |
|---|---|
| **11 PASS** | no-code, pin4, pin6, alphanum, erreur, lockout, secours×2, privacy, auto-lock (+ identity) |
| **2 FAIL** | **recovery** — `NO_ACCOUNT_PASSWORD` (salt/hash locaux vides après register serveur) ; e-mail **OPEN** (proxy `:8000`) |
| | **return-previous-screen** — bouton transversal absent |
| Compte personnel | **Non** |

Preuve courante : `r025_applock_matrix.json` / `r025_applock.json` (`passed: 11`, `failed: 2`).  
Note : un run local antérieur `:3012` avait reporté 13/0 — écrasé par ce rejeu serveur, plus représentatif du mode auth courant.

### PERF

Soak R024 **acquis**. Profiling pics + profils SPEC **ouverts** R025.

### WS

**27/0** acquis R024 — non rejoué (pas de modif WS).

---

## Matrice cumulative (delta R025)

| ID | R024 | R025 |
|---|---|---|
| VERT-PERSIST-01 | code / preuve ouverte | **GO** |
| QuietQuest XP | ouvert | **GO** |
| SESSION-DATE save | ouvert | **GO** |
| Calendrier barres | ouvert | **GO** démo |
| Selects ouverts | ouvert | **GO** |
| Vertical contain/ambient | artRatio | **GO** |
| Edge Pulse/Wave | ambient | **GO** familles |
| Wallpaper / Cover | ouvert | **GO** |
| Lyrics live | ouvert | **GO** (écart soft seek caps) |
| Transversal retour | PARTIAL timeout | **PASS** Sport+Analyse |
| Settings prefs + UI | — | **PASS** |
| App Lock | NO-GO identité | **11/2** serveur (`recovery` + retour écran) |
| PERF profile | soak | ouvert |
| WS | 27/0 | acquis |

---

## Prochaines actions

1. Calendrier barres sur séances Sport auth (hors démo) + exhaustivité mois/tailles.  
2. Seek Spotify caps (`data-seek`) + selects Unlock/Loading in-lab.  
3. PERF profiling pics (longTasks 922) + profils Économie/Équilibré/Qualité/Auto.  
4. Stabiliser SPA `GET /` (404 vs `index.html` 200) pour runners.  
5. App Lock recovery sous auth serveur (salt/hash locaux ou canal e-mail) + cas retour écran / bouton transversal.

---

## Distinction preuves

| Type | Exemples |
|---|---|
| Code | CSS selects/stripes, layoutDemo, art-fit, App.jsx entry home, recipe→updateUserXP |
| DOM Lab | 83 barres, selects dark, vertical ambient |
| Parcours Chromium | VERT-PERSIST, QQ XP, SESSION-DATE, App Lock 11/2 serveur |
| Shots | transversal before/open/back ; selects open ; cover/lyrics |
| API native | WS acquis R024 |
| Validation utilisateur | à confirmer hors démo calendrier / Studio fidèle |

Aucun commit. Aucune écriture compte personnel. Atmosphere non activé en production.
