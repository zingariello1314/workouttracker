# R028 — Achèvement des parcours réels

**Commits :** aucun · **Prod Atmosphere :** non activée · **Compte personnel :** aucune écriture test  
**Modularisation :** MOD-01 conservée (pas de nouvelle refonte).

Export : `proof/r028_diagnostic_export.json`  
Références : SPEC V1, complément adaptatif R018, matrice cumulative R021–R027, `ATMOSPHERE_CODE_MAP.md`.

Backend : uvicorn **:8000** PID 6712 (rechargé, moteur `seq`/`signal` chargé). **:8001** et Vite **:3001** non arrêtés.

---

## Synthèse

| Axe | Fermé cette passe | Encore ouvert |
|---|---|---|
| 1 Calendrier / métier | CAL-33/34/35 **Chromium auth isolé** · mois 1/2/3/4/6/8 | Familles détaillé vs Sport (kinds `intensity`) · save widget / séries / exceptionnels / Défis / GTG / XP (héritage R025, non rejoués) |
| 2 App Lock / A4 | Matrice **13/13** dont `serverLogin` et retour contexte | Canal e-mail isolé non envoyé |
| 3 Audio / art | **AUDIO-HIT-01 GO** (clic sans `force`) | **AUDIO-REAL** : 0 trame WASAPI — Spotify absent · moteurs artistiques héritage R025 DOM |
| 4 Perf / sécu | **PERF-02** interprétation corrigée · WS **27/0** · redact uvicorn **live** | Soak 30 min immersif natif |

Aucun GO global artificiel : les acquis locaux (calendrier, lock, WS) ne sont **pas** présentés comme recette audio native.

---

## AXE 1 — Parité calendrier

**Méthode :** `register+login` isolé (`r028_cal_*@r028.local`) · `saveAggregate` / `saveProgramContext` canoniques · scène **Training** · pas de bars démo · pas de compte personnel.

Preuve : `proof/r028_calendar_auth.json` + `r028_cal_{compact,standard,detailed}.png`.

| Id | Résultat |
|---|---|
| Identité | GO — `serverManaged`, scope `user-…` |
| Source | `data-source=canonical` · `sportMode=canonical-readonly` · séance **Triceps- Épaules** |
| CAL-33 | `markersMode` compact/standard/detailed **indépendant** de `header=standard` · compact=`thin-stripe` · standard/détaillé=`stripes` |
| CAL-34 | `.atm-cal-month-sport-stats` présent (1 par mois affiché) |
| CAL-35 | `dayConsult=false` (aucun tiroir jour) |
| Jours | 31 cellules, 31 numéros lisibles |
| Périodes | 1/2/3/4/6/8 mois rendus = demandés |

**Limite démontrée :** kinds observés `empty | intensity | future` — pas de familles complémentaires nommées (type Sport détaillé) sur ce jeu de 2 exercices. Pas d’invention de catégories.

VERT-PERSIST / SESSION-DATE / QuietQuest : **non réouverts**, hérités R025 GO.

---

## AXE 2 — App Lock et A4

Preuve : `proof/r028_applock_matrix.json` — Chromium éphémère, `__P8_AUTH__.register+login`, `:3001`.

| Cas | Verdict |
|---|---|
| identity server | PASS |
| no-code | PASS |
| pin4 / pin6 / alphanumeric | PASS (mauvais code rejeté, bon code déverrouille) |
| error / lockout | PASS |
| **recovery `serverLogin`** | **PASS** — mauvais MDP → `Mot de passe du compte incorrect.` · bon MDP → dialog fermé, PIN conservé, déverrouillé |
| emergency avec / sans code | PASS |
| privacy (jeton MI, epoch, lockNow) | PASS |
| auto-lock idle | PASS |
| **return-previous-screen** | **PASS** — tab `today`, scroll ~320 restaurés |

**13 PASS / 0 FAIL.** Pas de mélange local+serveur pour forcer un GO.

Canal e-mail récupération : **OPEN** (infra isolée, aucun envoi). U01–U10 / L01–L07 / boot expérimental : héritage, non cassés par cette matrice.

---

## AXE 3 — AUDIO-HIT + AUDIO-REAL

### A. AUDIO-HIT-01 — **GO (correction + preuve)**

**Cause démontrée :** chrome immersif avait `pointer-events: none` tant que non survolé → le clic Playwright/utilisateur traversait vers le canvas Edge plein écran.

**Correction :** `lab-shell.css` — chrome immersif reste `pointer-events: auto` (estompé visuellement). Edge : `pointer-events: none` hors Studio (`AtmosphereStage` + `stage-interactions.css`).

**Preuve :** `proof/r028_audio_native.json` — `click force:false` · `elementFromPoint` = `BUTTON#atm-audio-toggle` · `pointer-events: auto`.

### B. AUDIO-REAL — **NO-GO (absence de trames, pas un timestamp maquillé)**

Moteur rechargé (`seq`, `signal`, reset `last_features`, `set_main_loop`, watchdog). Distinctions : `off` / `stopped` / `stalled` / `silence` / `active` / `frames` / `error`. **Aucun rafraîchissement artificiel de `ts`.**

| Frontière | Observé |
|---|---|
| 1 PID / session musicale | **Aucune** — CSPA apps : Lively (audio actif, exclu), python 6712, firefox. `spotifyCandidates: []` |
| 2 Démarrage capture | consent 200, `running=true`, `threadAlive=true`, `mode=loopback` |
| 3 Callbacks | **non** — `frames=0`, `seq=0`, `lastBlockAgeMs=null` |
| 4–10 Buffers → Edge | **non** — `signal=stalled`, `sourceLabel=waiting`, `native.fresh=false`, `nativeGo=false` |

API : `proof/a1c_audio_smoke.json` (consent ON/OFF, révocation `running=false`). Probe : `proof/cspa_probe_a1c.json` (0 samples, 1,2 s, erreur nulle).

**Action utilisateur nécessaire :** lancer **Spotify** (ou une source musicale réelle) en lecture, `simAudio=false`, puis rejouer `a1c_audio_capture_smoke.py` et `r028_audio_native.mjs`. Les autres axes ont continué.

### C–D. Artistique

Non assimilé à une recette exhaustive : **héritage R025 GO DOM** (styles, Cover Flow, Wallpaper, Unlock/Loading). Non rejoué bout-en-bout ici faute de signal natif.

---

## AXE 4 — PERF-02, profils, sécurité

### A. Rectification PERF-02 (**cause d’attribution, pas une nouvelle mesure**)

Source : `proof/r024_perf01.json` relu dans `proof/r028_perf02.json`.

| Affirmation R027 | Correction |
|---|---|
| p95 95,5 ms = R023 HMR | **Faux.** Soak **R024** `http://127.0.0.1:5173/?atmosphereLab=1`, `likelyHmr: false` |
| 922 long tasks = démarrage | **Faux.** Boot : 2 long tasks (max **519 ms**). Cumul **tardif** : min 20 → 19 · 21 → 74 · 23 → 324 · 25 → 730 · 26 → **922**. p95 95,5 ms à `elapsedMin` **26,26** |

Hypothèse (non démontrée par profiler cette passe) : accumulation GC / canvas Edge / timers Lab sur scène preview longue, distincte du pic unique de boot.

### B. Optimisations code (pas encore soak avant/après)

- Garmin : `peekGarminAllDataCache` puis `loadAllData(true)` **en différé** + invalidation — le bundle Lab n’attend plus le forçage (`sportDataGateway.js`).
- Edge : profil `economy` saute 1 frame / 2, DPR plafonné (`EdgeLighting.jsx`).

Soak 30 min immersif (audio natif + paroles + vidéo, build identifié non-HMR) : **non exécuté** (capture native absente). Pas de GO perf inventé.

### C. Sécurité — **GO live après reload uvicorn**

| Campagne | Résultat |
|---|---|
| WS `:8000` `r028_ws_campaign.py` | **27 PASS / 0 FAIL** (+1 INFO `?token=` refusés 403) `proof/r028_ws_campaign.json` |
| Query redact | `token=` / `password=` → `[redacted]` y compris 401/403/404 — secret `R028ForcedSecretTok3nXYZ` **absent** des logs `proof/r028_access_log_redact.json` |
| 1er run WS | 26/1 (kill-switch sans jeton alors que session déjà nulle) · **rejeu 27/0** avec session réelle |

---

## Matrice cumulative (delta, preuves antérieures conservées)

| Exigence | R025 | R026 | R027 | **R028** |
|---|---|---|---|---|
| MOD-01 / build / 55 unitaires / SPA | — | MOD | **GO** | hérités |
| CAL-33/34/35 | démo | code | code, Chromium anonyme OPEN | **GO Chromium auth isolé** |
| App Lock matrice serveur | 11/13 | correctifs | non rejoué | **13/13** |
| AUDIO-HIT-01 | — | — | force:true | **GO clic réel** |
| AUDIO-REAL-01/02 | — | idle | ts figé | **stalled 0 trame** (moteur instrumenté ; source musicale absente) |
| Uvicorn query redact | — | — | code, restart requis | **GO live** |
| WS | 27/0 :8001 | — | héritage | **27/0 :8000 live** |
| PERF-02 | 922 mal lu | — | attribution R023 erronée | **corrigé → R024 late window** |
| PERF soak natif | OPEN | OPEN | OPEN | **OPEN** |
| VERT / QQ / SESSION-DATE | GO | — | hérités | hérités |
| Canal e-mail lock | OPEN | OPEN | OPEN | **OPEN** |

---

## Distinction des preuves

| Type | R028 |
|---|---|
| Hypothèse | long tasks min 20–26 = GC/Edge/timers Lab |
| Cause démontrée | chrome `pointer-events:none` immersif → intercept Audio |
| Correction | CSS chrome + Edge passthrough · Garmin peek · Edge skip-frame · audio seq/signal |
| Unité | héritage 55/55 R027 |
| Build | héritage R027 |
| Chromium | calendrier auth, hit-test Audio, App Lock 13/13 |
| API native | uvicorn :8000 health + audio status + WS + logs |
| Validation finale recette | **non** — AUDIO-REAL et soak immersif ouverts |

---

## Reprise exacte (si quota / musique)

1. Utilisateur : lancer Spotify en lecture (ne pas toucher :8001 ni la session personnelle).  
2. `python scripts/atmosphere/a1c_audio_capture_smoke.py` — exiger `seq` croissant, `signal=active`, `ts` nouveau **sans** le forcer.  
3. `node scripts/atmosphere/r028_audio_native.mjs` — `nativeGo=true`, variation `data-level`.  
4. Soak 30 min non-HMR scène immersive (script PERF existant, pas :3001 HMR).  
5. Canal e-mail App Lock uniquement sur infra isolée.
