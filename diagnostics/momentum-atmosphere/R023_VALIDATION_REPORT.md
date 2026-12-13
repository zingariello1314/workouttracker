# R023 — Intégration verticale, commandes musicales, Color Engine

**Révision :** Atmosphere Lab · R023  
**Date :** 2026-12-13  
**A3 :** ouverte (auth débloquée ; vertical Sport UI incomplet)  
**A4 :** expérimentale (boot/U10 partiels)  
**Commits :** aucun

Export : `proof/r023_diagnostic_export.json`  
Références conservées : SPEC V1, R018 §20, R020–R022.

---

## Synthèse par axe

| Axe | Résultat |
|---|---|
| 1 — A3 auth + vertical | **Progrès majeur auth** ; mutation Lab OK ; **persistance shell NO-GO** |
| 2 — A4 boot / U10 | **Partiel** — captures U10 vs historique ; unlock expérimental non abouti au home |
| 3 — Musique / Color / paroles | **Seek Spotify prouvé** ; consent mémorisé ; Color Engine tokens paroles ; auto-sync non rejoué live |
| 4 — PERF / WS | **PERF en cours / HMR** ; WS négatifs **16 PASS / 4 FAIL** puis correctif §16 query token |

---

## AXE 1 — A3

### Déblocage auth

**Cause R022 :** `createUser` local + `login` sous `AUTH_MODE=server` → `INVALID_CREDENTIALS`.

**Correctif parcours :** `__P8_AUTH__.register` (→ `serverRegister`) puis `login`.  
**Pont Lab :** montage `QuietQuestProvider` + `WorkoutProvider` + `__P8_RECIPE_ENABLE__` si profil éphémère.

Preuve : `proof/r023_vertical_auth.json`

| Étape | Statut |
|---|---|
| Register+login serveur | **GO** (`via: register+login`, userId serveur) |
| `__P8_RECIPE__` dans Lab | **GO** |
| Mutation `updateData` (coche/reps/poids) | **GO** (reps 10, weight 40) |
| Navigation shell + persistance coche | **NO-GO** — `isWorkoutDataLoading` reste true / checked false |
| QuietQuest UI produit | **NO-GO** — module chargé, engine global absent |
| productionAuthTouched | false |

**Premier blocage vertical :** après Lab → `/`, hydratation workout shell ne retrouve pas la mutation (`Sport reload persistence`).

Sécurité mutations personnelles : portes isolées / wipe éphémère préservées (non régressées).

---

## AXE 2 — A4

Preuve : `proof/r023_a4_boot_u10.json` + captures `r023_*u10*`, `r023_welcome_gate_full.png`, `r023_home_after_unlock.png`.  
Agent : [R023 AXE 2](a54d2b4a-fe68-452d-9c7c-e55e3b592bf9).

| Item | Statut |
|---|---|
| Lab U10 → unlock canonique → accueil (éphémère) | **GO partiel** après correctif handoff |
| Handoff Atmosphere → Home | **corrigé** — `atmosphereHandoffConsumer.js` + `HomePage` consomme une fois (plus de Welcome Gate rejoué à tort) |
| U10 bouton Lab visible | observé |
| Welcome Gate historique | capturé |
| Fidélité visuelle U10 vs historique | **écart** (Lab cyan plein vs verre ardoise historique) |
| Start → Loading Studio → Atmosphere | **non câblé** (entrée Lab toujours manuelle) |
| PIN configuré | non rejoué |
| Swap production | **non effectué** |

---

## AXE 3 — Musique & artistique

### A. Commandes / seek

Capacités Spotify observées : `pause/next/previous/seek=true`, `play=false` pendant lecture (normal).

Preuve seek natif : `proof/r023_seek_spotify.json`

- `nativeAccepted: true`, position 55987 → 84318 ms, titre « Laisse » / album « Le monde Chico ».

UI : barre avec prévisualisation drag → commit au pointerup ; erreurs explicites si capacité absente / consentement / session.

### B. Consentement mémorisé

`mediaControlPrefs.js` — préférence hors scène ; restauration automatique au bridge live ; révocation immédiate via API.

### C. Color Engine paroles

`enrichLyricsTokens` : `lyricsActive/Previous/Next/Highlight/Shadow` dérivés OKLCH de la pochette.  
Modes : palette / adaptive / manual / bw. CSS vars `--atm-lyrics-*`.  
Couleurs Sport canoniques non touchées.

### D. Paroles sync réelle

CTA + auto-search code (R022) ; **pas de preuve Chromium changement de morceau → sync** cette mission (Spotify live présent mais parcours paroles non instrumenté bout-en-bout).

### E. Edge Lighting

Non priorisé au détriment des portes A3/A4/PERF — acquis conservés, pas de nouvelle famille d’effets.

---

## AXE 4 — Garanties

### PERF-01

Runner : `scripts/atmosphere/r023_perf01_runner.mjs`  
Preuves : `proof/r023_perf01.json`, `proof/r023_perf_environment.json`

- Build preview non-HMR préparé (`dist-r023`, port 5173) — soak aussi lancé sur :3001 (HMR).
- Échantillons frames/long tasks/mémoire écrits progressivement.
- Bug runner `new URL(URL)` corrigé (collision nom) — REST health à rejouer.
- **Si le code change après la mesure :** rejouer soak complet ; seek/auth preuves REST restent valables.

### WebSocket

Preuve : `proof/r023_ws_campaign.json` — 16 PASS / 4 FAIL.

Échecs initiaux ([R023 AXE 4](a88b47e9-387a-479f-8c07-aacda0762765)) :
1. §16 token query accepté  
2. WS ouvert non fermé après revoke  
3. WS ouvert non fermé après kill-switch  
4. Logs contenant `token=`

**Correctifs livrés :**
- refus `?token=` ; auth via Bearer ou sous-protocole `atm.<token>` ; client Lab mis à jour ;
- signal `force_close_subscribers` / `force_close_audio_subscribers` sur DELETE session et kill-switch ; boucles WS ferment si session absente.

PERF-01 : soak toujours **running** (~12 échantillons, URL encore :3001 HMR dans le JSON actif) + preview `:5173` / process runner présents — laisser finir ; rejouer sur preview pour preuve stable.

**À rejouer** campagne WS après redémarrage backend.

---

## Matrice cumulative (extrait)

| Exigence | Impl. | Preuve | Statut | Prochaine action |
|---|---|---|---|---|
| Auth test serveur | register+login | r023_vertical_auth | GO partiel | Fix hydratation shell post-Lab |
| Vertical Sport/QQ | providers Lab | idem | NO-GO | Persistance + UI Sport/QQ |
| Boot A4 | expérimental | r023_a4_boot_u10 | PARTIEL | Finir unlock→accueil |
| U10 compare | captures | r023_u10_*.png | PARTIEL | Validation visuelle user |
| Seek Spotify | bridge+UI | r023_seek_spotify | GO API | Confirmer UI drag en Lab |
| Consent musical mémorisé | prefs | code | IMPL | Observé Chromium |
| Color Engine paroles | tokens | code | IMPL | Preuve multi-pochettes UI |
| Sync paroles auto | R022 code | — | NON PROUVÉ | Track change live |
| PERF-01 30 min | runner | r023_perf01 | EN COURS/HMR | Preview :5173 stable |
| WS négatifs §16 | fix proto | r023_ws_campaign | MITIGÉ code | Rejouer campagne |

---

## Registre (ajouts / mises à jour R023)

| ID | Statut | Note |
|---|---|---|
| AUTH-VERT-01 | mitigé code+preuve | register serveur débloque INVALID_CREDENTIALS |
| VERT-PERSIST-01 | ouvert | mutation Lab absente après shell |
| SEEK-01 | mitigé API | seek Spotify natif confirmé |
| MEDIA-CONSENT-01 | mitigé code | pref hors scène |
| COLOR-LYRICS-01 | mitigé code | tokens paroles pochette |
| WS-§16-01 | mitigé code | query token refusé |
| PERF-01 | en cours | soak runner |
| UNLOCK-31 / U10 | partiel | captures R023 |

---

## Distinctions de preuve

| Niveau | Contenu |
|---|---|
| Implémenté | providers Lab, register seed, seek UI, consent prefs, color tokens, WS §16 |
| Observé Chromium/API | register, recipe Lab, seek Spotify, U10 captures |
| Parcours complet | **non** (Sport UI + QQ + boot A4) |
| Validation utilisateur | non |

**Principe :** parcours principaux avancés sans nouvelle architecture parallèle ; reste à clore persistance shell et garanties longues stables.
