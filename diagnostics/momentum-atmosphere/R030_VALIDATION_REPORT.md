# R030 — Convergence finale (preuves réelles)

**Commits :** aucun · **Prod Atmosphere :** non activée · **Compte personnel :** aucune écriture  
**Acquis conservés :** MOD-01, unitaires Atmosphere, SPA, App Lock 13/13 (héritage), WS 27/0, logs redact, AUDIO loopback R029.

Export : `proof/r030_diagnostic_export.json`  
Matrice : `R030_REQUIREMENTS_MATRIX.md`

---

## Synthèse

| Axe | Fermé | Ouvert / condition livraison |
|---|---|---|
| 1 Calendrier | `data-kind=rest` observé ; stripes Sport ; stats mensuelles chiffrées ; empty ≠ rest | Sommeil Garmin non présent dans le seed (pas inventé) |
| 1 Métier | GTG `+` en densité **compact** + IDB ; man-1↑ / auto-1 inchangé + refuse auto ; XP dédup ; save isolé | Double bump man-1 parfois +2 (auto intact) — à durcir si recette stricte ±1 |
| 2 A4 | Mailbox isolée (exp/usage unique/mauvais code/sans fuite) ; scroll final **320→320** mesuré | Activation Welcome/Lock **non exécutée** (autorisation requise) |
| 3 Audio | Labels `real-loopback` / `output-loopback` / `off` / `sim` ; loopback GO | Spotify non énuméré (CSPA / app absente) — pas d’élargissement auto |
| 3 Artistique | 8 styles lyrics texte ; Edge ambient/pulse/liquid ; wallpaper rotation ; Cover Flow présent ; Studio ouvert | Seek Spotify bridge GSMTC ; pochettes imgCount parfois 0 ; menus Unlock/Loading UI native |
| 4 PERF | Profils economy/balanced/quality/auto **coûts DPR réels** ; soak 30 min **completed** non-HMR | Audio soak resté `idle` (consent loopback non tenu sur preview :4173) — rejouer avec API :8000 si besoin |

---

## AXE 1 — Calendrier

Preuve : `proof/r030_calendar_parity.json` + `r030_cal_{compact,standard,detailed}.png`.

- Justification Sport via `createJustification('repos')` → `createdAt` valide.
- Sémantique : **repos justifié prioritaire** sur quiet-Garmin (`resolveAtmosphereSportCell`).
- DOM : `data-kind` inclut `rest` (1 cellule) + `empty` (absence de données ≠ repos).
- Barres : orange workout/course, vert GTG, rose étirements en détaillé.
- Stats repliées : `2 séances · 3 j. entraî. · 64 reps`.

---

## AXE 1 — Métier widgets

Preuve : `proof/r030_metier_widget.json` — scope **`atm-iso-r017` uniquement**.

| Action | Résultat |
|---|---|
| Coche + Enregistrer | IDB `checkedExercises` persisté |
| GTG compact | bouton `atm-gtg-pass-*` cliqué (`data-density=compact`) → jours GTG IDB |
| Défi man-1 | progress ↑ ; **auto-1 progress=2 mode=auto** inchangé |
| `bumpChallenge(auto-1)` | `challenge_auto_readonly` |
| XP | 1=1 dédup |

---

## AXE 2 — A4

Preuve : `proof/r030_a4_email_scroll.json` · API test `127.0.0.1:8010` · `APP_LOCK_MAILBOX_DIR`.

| Contrôle | Résultat |
|---|---|
| Transport mailbox | OK, code dans `.eml`, **pas de fuite HTTP** |
| Mauvais code | 400 |
| Bon code | resetToken |
| Usage unique | 2ᵉ verify refusé |
| Expiration déclarée | 900 s |
| Scroll après layout | requested 320 / final 320 / delta 0 |
| Filtres / brouillon | restaurés |

Procédure d’activation : **documentée, non exécutée**.

---

## AXE 3 — Audio

Preuve : `proof/r030_audio_sources.json`.

- Capture sortie : `real-loopback` / `wasapi_loopback` / seq croissant / énergie variable.
- OFF → `idle` / `captureKind=off`.
- Process Spotify : **non énuméré** — diagnostic CSPA/app absente ; loopback reste option explicite.

---

## AXE 3 — Artistique

Preuve : `proof/r030_artistic.json`.

- Lyrics : 8/8 styles avec texte LRC local.
- Edge : familles ambient / pulse / liquid (liquid-wave → liquid).
- Wallpaper : rotation `w201` → `w210`.
- Cover Flow : présent ; provenance images partielle (0 img si historique vide).
- Scene Studio : ouvert.

---

## AXE 4 — PERF

### Profils

Preuve : `proof/r030_perf_profiles.json` (DPR forcé 2 en init).

| Profil | DPR canvas | Pixels |
|---|---|---|
| economy | 1 | 921 600 |
| balanced | 1.5 | 2 073 600 |
| quality | 2 | 3 686 400 |
| auto | → quality (fps élevé) | 3 686 400 |

### Soak 30 min non-HMR

Runner : `scripts/atmosphere/r030_perf_soak.mjs`  
URL : `http://127.0.0.1:4173/` (dist, `likelyHmr=false`)  
Export atomique + `proof/r030_soak_samples/` · **status=`completed`** · `pass=true` · 30 échantillons.

| Métrique | Valeur |
|---|---|
| Durée | 30.0 min |
| Long tasks | 1 → 1 (Δ0) — **pas de pic minutes 20–26** (contrairement R024) |
| Heap JS | 98.2 MB stable |
| frame P95 médiane | ~17.8 ms |
| Audio label | `idle` (loopback non accroché sur preview sans consent API) |

Fenêtres 5 min : deltas long-tasks nuls. Ne remplace pas un soak loopback+vidéos actifs — lève la réserve « campagne interrompue / pas de preuve 30 min ».

---

## Conditions restantes avant livraison (liste courte)

1. Activation définitive Welcome/App Lock — **autorisation humaine**.
2. Capture process Spotify (app + GSMTC owner) — optionnelle si loopback accepté en recette.
3. Rejouer soak 30 min avec loopback/paroles/vidéo réellement actifs (API audio).
4. Seek / commandes Spotify authentifiées + Cover Flow pochettes non vides.
5. Durcir bump défi à exactement ±1 (anti double-apply résiduel).
6. Recette Unlock/Loading menus natifs + accessibilité clavier exhaustive hors Lab.

---

## Légende preuves

| Type | Signification |
|---|---|
| Acquisition technique | Code/API branché (ex. mailbox, labels audio) |
| Fonctionnalité démontrée | Preuve Chromium/API dans `proof/r030_*` |
| Recette finale | Activation prod + parcours utilisateur sign-off |
