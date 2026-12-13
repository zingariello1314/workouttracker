# R024 — Achèvement A3/A4, resize fiable, saisie rétroactive

**Révision :** Atmosphere Lab · R024  
**Date :** 2026-12-13  
**A3 :** ouverte (SESSION-DATE GO ; VERT-PERSIST code fixé, preuve Chromium incomplète)  
**A4 :** expérimentale (flags câblés, preuve boot partielle)  
**Commits :** aucun

Export : `proof/r024_diagnostic_export.json`  
Références : SPEC V1, R018 §20, matrice cumulative, R021–R023.

---

## Synthèse par axe

| Axe | Résultat |
|---|---|
| 1 — A3 + SESSION-DATE | **SESSION-DATE GO** (Hier↔Aujourd’hui). VERT-PERSIST : correctif `loadData` ; preuve shell non rejouée. |
| 2 — A4 boot / U10 / transversal | **GO flag** Start→Loading→unlock→home (Chromium :3012). U10 ardoise/verre. Handoff ≠ auth. |
| 3 — Resize + lecteur + artistique | **Resize 8/8**. **Vertical GO**. **Edge Lighting ambient+WASAPI GO**. Seek/consent R023 préservés. |
| 4 — WS / PERF / App Lock | **WS 27/0**. **PERF completed** 30 samples non-HMR (:5173). App Lock NO-GO identité. |

---

## AXE 1 — A3 + saisie rétroactive

### VERT-PERSIST-01

| Élément | Statut |
|---|---|
| Auth register+login / recipe Lab (R023) | **GO** (non rejoué inutilement) |
| Mutation Lab | **GO** R023 |
| Correctif code | `useWorkoutData.loadData` → `try/finally` + timeout cloud 8 s (pas de fake `loading`, pas de 2ᵉ persistance) |
| Preuve Chromium Lab→shell | **Incomplet** — runner abort sans sortie |
| QuietQuest / Sport UI / XP | **Ouvert** |
| Mutations personnelles | **Non ouvertes** |

**Premier point de divergence (hypothèse R023, inchangée jusqu’à preuve) :** hydratation shell (`isWorkoutDataLoading` / checked vide). Correctif cible hang `loadData`/cloud.

### SESSION-DATE

Réutilise `changeSessionCalendarDate` + `loadAtmosphereSportBundle(dateStr)`.  
UI widget : date visible, ‹ ›, Hier, Aujourd’hui, `<input type="date">`, Revenir à aujourd’hui, Enregistrer libellé jour.

| Cas | Statut | Preuve |
|---|---|---|
| Nav Hier → 2026-12-12 | **GO** DOM | `proof/r024_session_date.json` + `.png` |
| Retour Aujourd’hui → 2026-12-13 | **GO** DOM | idem |
| Brouillon non sauvé / minuit / XP doublons | **Non prouvé** bout-en-bout | — |

### Calendrier

Parité jour/jour Sport : **ouverte** (héritée). Périodes 1–8 mois non touchées.

---

## AXE 2 — A4 expérimental

| Élément | Statut |
|---|---|
| Flags `atmosphereBoot` / `atmosphereTransversal` | **Livré** (`atmosphereBootFlags.js`) |
| Redirect Start→Lab | **GO** Chromium (`startRedirectedToLab`) |
| Loading Studio signaux réels | **GO** (`loadingStudioSeen`, unlock gated) |
| Unlock → accueil | **GO** (`home_after_unlock.png`) |
| Handoff ≠ autorisation | **GO** (`handoffDoesNotGrantAuth`) |
| Transversal + returnContext | **Partiel** — entrée visible + contexte préparé ; clic ouverture Lab timeout 60 s |
| U10 slate/glass | **GO** captures historique + Lab |
| Swap Welcome/App Lock prod | **Non** |

Preuve : `proof/r024_boot_proof.json` (origin `localhost:3012`, blockers: []).

---

## AXE 3 — Resize, lecteur, musique

### STUDIO-05/06 resize

| Critère | Statut |
|---|---|
| 8 poignées utilisables | **GO** Chromium |
| Taille écran ~14 px (+ hit 28) | **GO** |
| Contre-échelle `--atm-inv-scale` | **GO** |
| Pointer capture / priorité resize | **GO** code |
| Maj proportions | **GO** code |

Preuve : `proof/r024_studio_resize_vertical.json`, `r024_resize_handles.png`.

### Lecteur vertical

Capture utilisateur 21 % × 65 % : pochette minuscule + vide → **corrigé**.

| Mesure | Valeur |
|---|---|
| artRatio | **0.725** |
| justify | `flex-start` |
| unusedLabel | false |

Preuve : même JSON + `r024_vertical_player.png`.

### Musique / paroles

Seek natif + consent + Color Engine tokens : **préservés R023**. Auto-sync paroles live : **non rejoué**.

### Artistique

| Parcours | Statut | Preuve |
|---|---|---|
| Edge Lighting **ambient** + audio natif WASAPI | **GO** | `proof/r024_artistic_progress.json` ([artistic](0bf592bb-026b-4936-ab5b-3683559a7ba1)) |
| Wallpaper Engine musique→fond | ouvert | — |
| Cover Flow | ouvert | — |

Observé Chromium (`:3001`, scène `music`) : canvas `atm-edge`, `data-audio-source=real`, badge `wasapi_process`, liseré peint (sim audio off).

---

## AXE 4 — Garanties

### WebSocket

Campagne isolée `:8001` — **27 PASS / 0 FAIL** (+1 INFO logs `?token=` refusés).  
Preuve : `proof/r024_ws_campaign.json`.  
Confidentialité jetons dans export : PASS.

### PERF-01

| Métrique | Valeur |
|---|---|
| Statut | **`completed`** |
| URL | `http://127.0.0.1:5173/?atmosphereLab=1` (`likelyHmr: false`) |
| Échantillons | 30 (~29,3 min) |
| REST fails | **0** |
| frame p95 | 17,5 → **95,5** ms (pics ~21–26 min) |
| frame p99 max | 242 ms (échantillon initial) |
| longTasks (dernier) | 922 |
| Mémoire | 124,9 puis **117,3** MB (2 plateaux — plus figée R023) |

Preuve : `proof/r024_perf01.json`.  
Caveat ([R024 AXE 4](35a7c83f-4482-49b3-95af-b7e8af1be19a)) : mesure coquille Lab preview, pas une scène immersive prouvée seule. **Profiler les pics p95** plutôt que masquer.

### App Lock

Matrice : **NO-GO** — `INVALID_CREDENTIALS` (identité créée sans chemin register serveur).  
Preuve : `proof/r024_applock_matrix.json`.

---

## Matrice cumulative (delta R024)

| ID | Avant R024 | Après R024 |
|---|---|---|
| VERT-PERSIST-01 | NO-GO loading | Code fixé ; preuve ouverte |
| SESSION-DATE | nouvelle | **GO** nav DOM |
| STUDIO-05/06 | difficile | **GO** 8 directions |
| Vertical player §20 | vide / petite pochette | **GO** |
| A4 boot wiring | NOT_WIRED | **GO** Chromium flag |
| U10 | cyan plein | **ardoise/verre** |
| WS | 16/4 puis fix | **27/0** |
| PERF-01 | HMR fail | **completed** non-HMR |
| App Lock matrix | ouvert | NO-GO identité |
| Lyrics auto | ouvert | ouvert |
| Calendrier parity | ouvert | ouvert |

---

## Prochaines actions (ordre)

1. Rejouer `r024_vert_persist_smoke.mjs` jusqu’à verdict loading/checked (sans fake).  
2. Profiler pics PERF p95 (57–95 ms) + longTasks 922.  
3. App Lock via `register` serveur (comme R023).  
4. QuietQuest + calendrier ; Wallpaper Engine / Cover Flow si besoin.

---

## Distinction preuves

| Type | Exemples R024 |
|---|---|
| Code | `useWorkoutData` finally, handles CSS, U10 slate, boot flags |
| DOM / Chromium | resize 8/8, vertical artRatio, SESSION-DATE Hier/Today |
| API native | WS 27/0 isolé |
| Unité | non ajouté (harness existants réutilisés) |
| Validation utilisateur | resize/lecteur à confirmer en Studio fidèle |

🌱 graft saved ~296k tokens this turn (orientation + spans avant lecture source).
