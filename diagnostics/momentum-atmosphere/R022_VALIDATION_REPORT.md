# R022 — Fluidité Scene Studio, inspecteurs, Lyrics, portes A3/A4

**Révision :** Atmosphere Lab · R022  
**Date :** 2026-12-12  
**A3 :** ouverte (NO-GO global — vertical Sport/QQ incomplet)  
**A4 :** expérimentale seulement (parcours boot / PERF-01 non rejoués)  
**Commits :** aucun

Export : `proof/r022_diagnostic_export.json`  
Preuves Studio : `proof/r022_studio_edit.png`, `proof/r022_immersive_after_save.png`  
Mutation : `proof/r022_mutation_vertical.json`

Vidéo reprise : `C:\Users\zinga\Videos\Enregistrements d'écran\Enregistrement de l'écran 2026-12-12 232434.mp4` (~8 min 12 s)

---

## Synthèse

| Lot | Résultat |
|---|---|
| A — Fluidité + WYSIWYG auto + inspecteur + Compact | **Progrès réel observé Chromium** |
| B — Lyrics auto / contraste / polices | **Code livré** ; Chromium partiel (CTA) ; contraste adaptatif / fonts incomplets |
| C — Identité test + vertical Sport/QQ | **Gate isolation GO** ; vertical **NO-GO** (`INVALID_CREDENTIALS`) |
| D — Boot A4 + U10 + PERF-01 + WS | **Non exécuté** cette mission |

Acquis R021 conservés : viewport logique, Smart Guides, périodes 4/6/8, persistance IDB éphémère.

---

## LOT A — Scene Studio

### A1 STUDIO-03 — Manipulation naturelle

**Correctifs :**

- Seuil clic vs drag (`DRAG_ACTIVATE_PX`) : mouvement < seuil = sélection seule.
- Drag depuis surface non interactive ; poignée `∷` conservée.
- Conversion mouvement / zoom via bounding rect du stage.
- Flush géométrie en `requestAnimationFrame` (pas de commitPack à chaque pixel).
- Smart Guides : seuil assoupli (~5 px visuels), Alt suspend, pas d’aimantation bord-à-bord agressive.

**Chromium (observé) :**

| Assertion | Résultat |
|---|---|
| `midUnchanged` sous seuil (~2 px) | **true** |
| Déplacement après seuil (~48 px) | **true** (`clock` 4%→8.99% / 8%→14.78%) |
| Badge lab | R022 |

### A2 STUDIO-04 — WYSIWYG automatique

- Défaut : `data-studio-preview=faithful`, libellé **Édition fidèle**.
- Simulation Responsive reléguée (détails / secondaire).
- Scale mesuré ≈ **0.684** (viewport logique inchangé).

**Géométries `%` style (hors Cover Flow masqué si historique ≤1) :**

| Comparaison | Items | Match |
|---|---|---|
| Studio → Enregistrer et fermer | 7 | **allMatch true** |
| Immersif → reload | 7 | **allMatch true** |

Preuves : `r022_studio_edit.png`, `r022_immersive_after_save.png`.

### A3 INSPECTOR-01 — Inspecteur contextuel

- Sélection → onglet **Inspecteur** automatique.
- Calendrier : sections repliables Apparence & densité / Composition / Contenu & source.
- Lecteur / Paroles : réglages contextualisés + CTA sync (voir LOT B).
- Connexion musicale rappelée comme globale (indépendante de l’enregistrement scène).

### A4 UX-REV-01 / CAL-32 — Réversibilité Compact

Cycle Chromium sur `cal-a33` via `[data-testid=atm-cal-header-mode]` :

1. Compact → contrôle **toujours présent**
2. Standard
3. Détaillé → `final=detailed`, widget `data-header=detailed`

Le contrôle n’est plus dans le chrome compact du widget seul : il reste dans l’inspecteur.

Collisions : `contentInset` pour réduire les faux positifs de grands cadres ; messages résiduels clock/date et paroles/calendrier encore listés (chevauchements de composition réels ou cadres encore larges).

---

## LOT B — Lyrics Studio

| Ticket | Code | Unité | Chromium | Parcours complet |
|---|---|---|---|---|
| LYRICS-02 | CTA « Rechercher et synchroniser » + statuts | non dédié | **CTA observé** sur inspecteur paroles | non (pas de track live prouvée) |
| LYRICS-03 | auto-search LRCLIB/LRC sur `trackKey`, `autoSync` | non | non (pas de changement de morceau mesuré) | non |
| LYRICS-04 | apparence / surface / modes contraste / catalogue fonts | non | non | **partiel** : polices listées mais plusieurs non chargées ; contraste adaptatif sans échantillonnage fond réel |

Fichiers : `LyricsPanel.jsx`, `lyricsStylePrefs.js`, `SceneStudio.jsx`, `atmosphereLab.css`.

**Premier blocage validation artistique :** pas de session Media Bridge + paroles synchronisées observée dans cette fenêtre Chromium Lab.

---

## LOT C — Portes métier A3

### Isolation / wipe (contradiction R021)

Preuve `r022_mutation_vertical.json` :

- Sans flag userDataDir éphémère : `ok=false`, `wipeAllowed=false` (jamais query-string seule).
- Avec profil éphémère vérifié : `ok=true`, `wipeAllowed=true`, `ephemeralProfileVerified=true`.
- `productionAuthTouched: false`, `personalProfileTouched: false`.
- Persistance IDB scope `atm-iso-r022` : coche / reps `8` / poids `20` après reload probe **OK**.

### Vertical Sport UI + QuietQuest

| Étape | État |
|---|---|
| Seed identité légitime | **NO-GO** — `__P8_AUTH__.login` → `INVALID_CREDENTIALS` (AUTH_MODE=server strict) |
| `__P8_RECIPE__` / Sport produit | absent du Lab |
| `useQuietQuestEngine` monté | non (bridge XP isolé seulement) |
| PROG-05 équivalence + sans F5 | **ouvert** |
| Calendrier « indisponible » R021 | immersif R022 montre Calendrier Sport canonique + Programme Cycle 3+1 (session locale) — distinct de l’échec auth seed |

**Premier blocage précis :** authentification serveur refuse l’identité créée localement → pas de surface Sport/QQ produit sur la même identité.

---

## LOT D — A4 / garanties

| Item | État | Tentatives |
|---|---|---|
| Boot Démarrage → Loading → Atmosphere → unlock → accueil | **non rejoué** | Non lancé bout-en-bout cette mission (priorité LOT A preuves + rapport) |
| U10 vs module historique | **ouvert** | Pas de capture comparative nouvelle |
| PERF-01 30 min hors HMR | **non exécuté** | Pas de runner 30 min démarré |
| Campagne WebSocket négative | **ouverte** | Non rejouée |

---

## Registre (ajouts R022, sans doublons)

| ID | Statut | Observation |
|---|---|---|
| STUDIO-03 | mitigé observé Chromium | seuil drag + rAF + guides assouplis |
| STUDIO-04 | mitigé observé Chromium | fidèle défaut ; geom Studio/immersif/reload |
| INSPECTOR-01 | mitigé partiel | inspect auto + sections modules ; pas exhaustif tous widgets |
| LYRICS-02 | mitigé code + CTA observé | sync 1 clic présente |
| LYRICS-03 | mitigé code | auto-search câblé ; pas prouvé live |
| LYRICS-04 | ouvert partiel | contraste/fonts incomplets |
| UX-REV-01 | mitigé observé Chromium | réglages restent dans inspecteur |
| CAL-32 | mitigé observé Chromium | Compact→Standard→Détaillé |

Réserves ouvertes conservées : PROG-05, MUT-04…08 (partiel), UNLOCK-30/31, PERF-01, SPORT-LAYOUT-04, etc.

---

## Distinctions de preuve

| Niveau | Contenu R022 |
|---|---|
| Implémenté | drag seuil, fidèle auto, inspecteur, headerMode inspecteur, lyrics CTA/autoSync, gate wipe éphémère |
| Testé unité | acquis R021 guides/calendrier (non rejoués ici) |
| Observé Chromium Lab | drag, fidèle, geom match, Compact cycle, CTA paroles, calendrier détaillé immersif |
| Parcours complet | IDB éphémère coche/reps/poids ; **pas** Sport UI / QQ / boot A4 / PERF |
| Validation utilisateur | non recueillie cette mission |

---

## Prochaine porte prioritaire

1. Identité de test acceptée par le mode auth réel du projet (local-first ou compte seed serveur isolé) → vertical Atmosphere→Sport→QQ.
2. Preuve Lyrics live : changement de morceau → auto-sync + lisibilité multi-fonds.
3. PERF-01 30 min build stable ; U10 capture côte-à-côte ; campagne WS.
4. Affiner collisions contenu vs cadre et overflow calendrier (« Composition plus haute que le cadre »).

**Principe :** les fondations Studio tiennent ; il reste à franchir les portes identité / A4, pas à réarchitecturer.
