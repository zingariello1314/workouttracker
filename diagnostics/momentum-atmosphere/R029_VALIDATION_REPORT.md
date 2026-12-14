# R029 — Achèvement fonctionnel (preuves réelles)

**Commits :** aucun · **Prod Atmosphere :** non activée · **Compte personnel :** aucune écriture  
**Acquis conservés :** MOD-01, 55 unitaires, SPA, App Lock 13/13, WS 27/0, logs redact, AUDIO-HIT-01 (rejoué).

Export : `proof/r029_diagnostic_export.json`

---

## Synthèse

| Axe | Fermé | Ouvert |
|---|---|---|
| 1 Calendrier | Familles de **barres** Sport (workout/course orange `#ff5c00`, GTG `#16a34a`, étirements `#ec4899` en détaillé), stats chiffrées, 31 numéros sans overlap, pas de tiroir | `data-kind=rest` non observé (repos → `empty`) |
| 1 Métier | Coche + **Enregistrer** widget → IDB `atm-iso-r017` ; XP dédup 1=1 | GTG bouton absent en densité compacte ; défi manuel IDB partiel |
| 2 A4 | Identité identique avant/après `serverLogin` ; mauvais MDP rejeté ; fetch coupé géré | E-mail non envoyé |
| 3 Audio | **WASAPI loopback vivant** : seq/ts/énergie/Edge variables ; Audio OFF → idle | Processus Spotify absent de CSPA |
| 4 Perf | Garmin : invalidation seulement si cache non vide | Soak 30 min non joué |

---

## AXE 1 — Calendrier

Preuve : `proof/r029_calendar_parity.json` + `r029_cal_{compact,standard,detailed}.png`.

Compte isolé `r029_cal_*`. Agrégat canonique : séance, repos justifié, étirements, course manuelle, GTG.

Moteur Sport `buildCalendarDayAllStripes` (mêmes couleurs) :

| Jour | kinds attendus |
|---|---|
| workout | `workout` `#ff5c00` |
| stretch | `stretch` `#ec4899` |
| run | `momentumRun` `#ff5c00` (même teinte physique) |
| gtg | `gtg` `#16a34a` |
| mixte | workout + stretch |

DOM Atmosphere :

- Compact/standard : barres orange + vert (physicalOnly masque l’étirement — **comme Sport vue condensée**).
- Détaillé : + rose étirement.
- Stats : `2 séances · 3 j. entraî. · 64 reps` (valeurs, pas seulement le composant).
- Compact `thin-stripe` ≠ header `standard` (CAL-33).
- CAL-35 : pas de tiroir.

`data-kind` reste `empty|intensity|future` : le repos justifié n’a **pas** produit `rest`. Preuve familles = **stripes**, pas les kinds de cellule.

---

## AXE 1 — Métier widget

Preuve : `proof/r029_metier_widget.json`. Host `?atmosphereMutateIdb=1`, scope **`atm-iso-r017` uniquement**.

| Action | Résultat |
|---|---|
| Coche 101 | clic réel, `aria-pressed=true` |
| Enregistrer | notice `Enregistré · séance du 2026-12-13` |
| IDB | `checkedExercises['2026-12-13_101']=true` |
| Exceptionnel | bouton cliqué (harness `addExceptional`) |
| XP | `noteSessionXp` ×2 → **1 entrée** |
| GTG + Passage | **non cliqué** (contrôle absent en densité compacte) |
| Défi +1 | clic `man-1` ; IDB `auto-1` aussi modifié — **fidélité auto/manuel partielle** |

Correction code : persistance widget → harness isolé ; lecture bundle `forceScopeKey=atm-iso-*` (jamais le programme du compte courant).

---

## AXE 2 — A4

Matrice 13/13 **non rejouée**. Complément : `proof/r029_a4_session.json`.

- Même `userId` avant / après mauvais MDP / après bon MDP.
- Mauvais mot de passe rejeté.
- `Failed to fetch` sur login → erreur, session inchangée.
- **Scroll 320 vs 388 :** le snapshot stocke `document.scrollingElement.top=320` ; après retour, `window.scrollY=388` (chrome transversal / reflow). Critère R028 : écart &lt; 80. R029 : restore 2 rAF + html/body.

### Procédure d’activation (non exécutée)

1. Flag expérimental App Lock + transversal (prefs existantes U/L).  
2. Vérifier Welcome/LockScreen historiques encore montés (pas de swap).  
3. Activer uniquement après recette boot → Loading → Atmosphere → unlock → accueil.  
4. Retour arrière : retirer les flags `atmosphereExperimentalLock` / transversal LS, sans migration destructive.

E-mail : infra isolée non branchée — **aucun envoi**.

---

## AXE 3 — AUDIO-REAL

### Capture

CSPA 1.4.1 : **pas de Spotify**. Loopback `default_output` produit des trames. Le moteur ne cible plus Firefox/Lively (score ≥ 50 = nom musical). Fallback loopback **explicite**, pas un élargissement silencieux à « n’importe quel process ».

API `a1c_audio_capture_smoke.py` : **GO** `fresh=true`, `seq` 152→302, `signal=active`, révocation + **DELETE session** (pas de kill-switch global).

### Front Chromium

`proof/r029_audio_native.json` : **GO** (`process.exit(1)` si KO).

| Échantillon | seq | energy | edgeLevel | edgeLit |
|---|---|---|---|---|
| 1 | 86 | 0.249 | 0.343 | 995 |
| 2 | 177 | 0.196 | 0.337 | 1143 |
| … | … | … | … | … |
| 6 | 540 | 0.157 | 0.245 | 918 |

`sourceLabel=real`, `data-audio-source=real`, Audio OFF → `idle`. Clic **sans** `force`.

Régression HIT : bannière sport `z-index:40` recouvrait le chrome. Corrigé `z-index:15` + `pointer-events` seulement sur actions.

Label **real** = WASAPI loopback frais, **pas** le process Spotify (absent).

Artistique exhaustif (8 styles, seek, Cover Flow, wallpaper) : **non rejoué** ; héritage R025 DOM. Ne pas le compter comme recette utilisateur.

---

## AXE 4 — Perf / sécu

- Garmin Lab : `loadAllData(true)` ne republie une invalidation que si le cache a des `dailyMetrics`.  
- Soak 30 min immersif : **non exécuté** (script court aborté par le runner). PERF-02 R028 reste la référence d’attribution.  
- WS / redact : héritage R028, non rejoués sans nouveau cas.

---

## Matrice cumulative

| Exigence | R028 | **R029** |
|---|---|---|
| CAL familles Sport | kinds empty/intensity | **barres orange/vert/rose + stats chiffrées** |
| Widget save réel | OPEN | **GO isolé IDB** |
| AUDIO-HIT | GO chrome | **GO + bannière** |
| AUDIO-REAL | 0 trame | **GO loopback échantillons** |
| Spotify process | absent | **toujours absent** |
| App Lock 13/13 | GO | héritage + identité serverLogin |
| Scroll 320/388 | PASS tolérance | **cause documentée** |
| Soak 30 min | OPEN | **OPEN** |
| E-mail lock | OPEN | **OPEN** |

---

## Conditions de livraison définitive (restantes)

1. Spotify (ou app musicale nommée) énuméré par CSPA **ou** acceptation explicite du loopback comme source « real ».  
2. Soak 30 min build preview non-HMR, scène immersive audio+paroles+vidéo+widgets.  
3. Recette GTG/défis aux densités compactes.  
4. Décision d’activation A4 (procédure ci-dessus) — **pas encore**.  
5. Parité `kind=rest` si exigée visuellement côté Sport.

---

## Distinction preuves

| Type | R029 |
|---|---|
| Code | harness persist, scope iso, banner z-index, restoreScroll, WASAPI ranking |
| Chromium | calendrier stripes, widget save, audio samples, serverLogin |
| API native | a1c seq/energy/active |
| Recette complète | **non** (Spotify process, soak, e-mail, artistique exhaustif) |
