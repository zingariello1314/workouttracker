# R027 — Rapport de validation

**Commits :** aucun · **Prod Atmosphere :** non activée · **Compte personnel :** aucune écriture test  
**Modularisation :** pas de nouvelle refonte — MOD-01 conservée.

---

## 0. Modularisation (post R026)

| Preuve | Résultat |
|---|---|
| `npm run build` | **GO** — built in 2m 49s (`AtmosphereLabRoot` 285.60 kB gzip 87.25 kB) |
| Imports CSS ordre | **GO** — 21 modules, ordre historique inchangé |
| Sélecteurs / @media / @keyframes | **GO avec insert CAL-34** — 477 bak vs 478 mod ; extra unique `.atm-cal-month-sport-stats` ; 0 manquant ; @media 3/3 ; @keyframes 6/6 ; déclarations +9 |
| Unitaires Atmosphere | **GO** — 55/55 (`layout`, gateway, programme, guides, clock, bootFlags) |
| Smoke Chromium Lab | **GO** — `lab-mounted`, 0 pageerror (`proof/r027_lab_smoke.json`) |
| SPA `GET /` | **GO** — HTML 200 ; `Accept: application/json` et fichier inexistant et `/api/*` → **404 non-HTML** (`proof/r027_spa_fallback.json`) |

Cascade : `proof/r027_mod01_css_cascade.json`.

Régressions R026 corrigées plus tôt (hors R027 mais conservées) : `buildCanonicalChallenges` import local ; séance live vs snapshot repos.

---

## AXE 1 — Parité calendrier / métier

**Code : GO · Chromium parité Sport authentifiée : OPEN**

| Id | Code | Chromium |
|---|---|---|
| CAL-33 `markersMode` ≠ `headerMode` | inspecteur + widget + layout engine | Harnais headless **sans auth** → widget calendrier absent (scène / IDB utilisateur non injectés) |
| CAL-34 stats mois | `AtmosphereMonthSportStats` + insert CSS | même limite |
| CAL-35 pas de tiroir jour | `onClick` jour retiré ; pas de `DayConsult` | structure OK dans le code |

Référence exclusive Sport → Calendrier. Barres démo **non** utilisées comme preuve.

Unitaires layout : PASS. Recette visuelle compact/standard/détaillé + lisibilité numéro : **à jouer sur Lab authentifié** (même origine que l’utilisateur), pas via compte personnel scripté.

Acquis VERT-PERSIST / SESSION-DATE / QuietQuest : **non réouverts**, hérités R025 GO.

---

## AXE 2 — Intégration

| Sujet | Statut |
|---|---|
| SPA fallback borné HTML racine | **GO** (mesure live :3001) |
| App Lock `serverLogin` si pas de hash IDB | **code GO** (R026) — matrice Chromium register+login **non rejouée** cette session (quota temps ; R025 PARTIAL conservé) |
| Mauvais / bon mot de passe serveur | **à rejouer** sous auth serveur isolé après redémarrage backend si besoin |
| Transversal / U10 / Welcome | **héritage R024/R025** — pas de régression ciblée |
| Récup e-mail | **non testé** (infra isolée non lancée ici) |

---

## AXE 3 — AUDIO-REAL

### Divergence tracée (Audio ON → lumière)

1. Clic Audio OFF→ON (intercepté par calque Edge en Playwright — `force: true`) → consentement OK.  
2. `sourceLabel` **n’est plus `real` sur seul consentement** → `waiting` tant que features WASAPI **fraîches**.  
3. API `:8000` : consent + start **running**, `source=wasapi_process`, mais **`ts` figé** (`1797139894`) et `energy=0` / `silence=true` — **pas de trame neuve**.  
4. Chromium : `allowed=true`, `status=wasapi_process`, `sourceLabel=waiting`, `native.fresh=false`, `nativeGo=false`.

**Cause :** `last_features` stale (thread capture ne republie pas) + Edge plein écran masque le bouton. WS sans features neuves ; poll HTTP relit le même snapshot.

**Correctifs code (redémarrage uvicorn requis pour le moteur) :**

- `sourceLabel=real` seulement si `nativeMeta.fresh` (âge &lt; 4 s, source wasapi_*).
- Poll HTTP si WS muet.
- `set_main_loop` dès `start_capture`.
- Reset `last_features` au (re)démarrage capture.

**API smoke** (`a1c_audio_capture_smoke.py`) : session/consent/start/stop **200**, mais **pas GO natif vivant** (features pas rafraîchies).

Artistique (lyrics auto, seek Spotify, polices, palette, wallpaper, Cover Flow, menus Unlock/Loading) : **héritage R025 GO** — non rejoué bout-en-bout ici.

---

## AXE 4 — Garanties

### Causes (pas d’optimisation cosmétique)

| Symptôme | Cause identifiée |
|---|---|
| Hydratation Sport 30–42 s | `loadAtmosphereSportBundle` → `loadAllData(true)` Garmin forcé si cache vide, **sur le thread UI Lab** |
| 922 long tasks / pic 519 ms | soak R024 preview :5173, **démarrage** (bundle Lab + canvas Edge plein écran + widgets) ; p95 image soak ~18 ms une fois calme |
| P95 95,5 ms (R023 HMR :3001) | **non comparable** au soak preview ; HMR + hydratation Sport |

Profils Économie/Équilibré/Qualité/Auto : **code existant, mesure audio+lyrics+vidéo native OPEN** (capture pas fraîche).

### Logs Uvicorn

Filtre `_UvicornAccessQueryRedact` sur `uvicorn.access` / `uvicorn.error` : `token=` / `password=` / `code=` → `[redacted]` y compris 4xx. Preuve unitaire : `proof/r027_access_log_redact.json` **GO**.  
**Effectif après redémarrage uvicorn.**

WS 27/0 : acquis R024 **conservé** (clients toujours sans `?token=`).

---

## Matrice cumulative (extrait)

| Exigence | R025 | R026 | R027 |
|---|---|---|---|
| MOD-01 CSS ordre | — | 494 sélecteurs naïfs | ordre + @media/@keyframes + insert CAL-34 **GO** |
| Build Vite | — | — | **GO** |
| Lab smoke Chromium | GO | — | **GO** |
| SPA GET / | OPEN 404 | plugin | **GO** borné |
| CAL-33/34/35 | partiel démo | code | code GO, Chromium auth **OPEN** |
| Programme Lab vs Aujourd’hui | — | cassé extract | **corrigé live schedule** |
| App Lock serveur | PARTIAL | serverLogin | code, matrice **OPEN** |
| AUDIO-REAL | — | idle 0 | consent≠real ; **natif frais OPEN** |
| Logs query secrets | OPEN | — | filtre **code GO** |
| VERT-PERSIST / QQ / SESSION-DATE | GO | — | hérités |
| PERF soak native | OPEN | — | causes nommées, soak natif **OPEN** |

---

## Anomalies encore ouvertes

1. Features audio **non rafraîchies** (ts figé) — redémarrer uvicorn puis rejouer `a1c_audio_capture_smoke.py` + `r027_audio_native.mjs` avec Spotify en lecture.  
2. Parité visuelle calendrier **session authentifiée** (pas harnais anonyme).  
3. Matrice App Lock register+login isolé (mauvais/bon MDP, identité, lockout).  
4. Soak PERF avec audio natif + paroles + vidéo.  
5. Seek Spotify / lyrics auto-track : héritage R025, pas rejoué R027.

## Reprise

1. Redémarrer **uniquement** uvicorn `:8000` (filtre logs + reset features). Vite `:3001` déjà OK pour SPA.  
2. Relancer `python scripts/atmosphere/a1c_audio_capture_smoke.py` — exiger `ts` croissant et `energy`/`rmsRaw` si Spotify joue.  
3. Lab authentifié : CAL-33/34 modes + stats mois vs Sport.  
4. `node scripts/atmosphere/r025_applock_matrix.mjs` sur :3001 isolé.
