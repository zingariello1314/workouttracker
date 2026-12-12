# Atmosphere — A2C Runtime Validation Report

**Date :** 2026-12-12  
**Vidéo contradictoire :** `Enregistrement de l'écran 2026-12-12 000440.mp4` (~76,93 s) — **accessible**  
**Export :** `proof/a2c_runtime_diagnostic_export.json`  
**Commit Git :** aucun  
**A3 :** NO-GO

---

## N. Instructions utilisateur (rechargement obligatoire)

1. **Hard reload** du lab (Ctrl+Shift+R) : `http://127.0.0.1:3001/?atmosphereLab=1`
2. Vérifier dans le chrome (Ctrl+.) le badge Clock : doit contenir `a2c-runtime-clock-v2`
3. Lancer Spotify (Fournaise / DEADLINE ou tout morceau long)
4. Observer le compteur 1–2 minutes : **ne doit plus** reculer de 2–3 s puis sauter de 4–5 s
5. Diagnostic temporel : bouton **Export clock** (chrome) → un seul JSON de trace  
   ou console : `window.__ATM_CLOCK__.downloadTrace()`
6. Scene Studio : Ctrl+, — styles paroles avec aperçus, collisions en français
7. Redimensionner le widget paroles : la phrase active doit se **réduire**, pas se couper en silence

Frontend Vite doit tourner (`npx vite --port 3001 --host 127.0.0.1`). API déjà OK sur `:8000`.

---

## A. Playback Clock

### Cause exacte des retours arrière (après A2C)

**Hypothèse 2 800 ms : CONFIRMÉE.**

Dans `playbackClock.js` (révision précédente) :

```text
err = native - estimate
if (|err| > 2800) → setAnchor(native)  // « seek »
```

Pendant une lecture continue, GSMTC publie souvent une position **en retard de ~3 s**.  
Estimate ≈ 187 000 ms, native ≈ 184 000 ms → `|err|=3000` → **faux seek arrière** → affichage 3:02→3:00, puis **catch_up** → 3:05.  
Même motif sur DEADLINE (0:03→0:01→0:05).  
Aucun seek volontaire dans la vidéo.

Ce n’était **pas** un problème de bundle non chargé uniquement : le modèle temporel était fautif.  
La révision runtime actuelle est toutefois **vérifiée dans Chromium** : `a2c-runtime-clock-v2` via Playwright + `window.__ATM_CLOCK__`.

### Correctif (ne pas « monter le seuil »)

Réconciliation **asymétrique** (`PLAYBACK_CLOCK_REVISION = a2c-runtime-clock-v2`) :

| Situation | Action |
|---|---|
| Native derrière estimate (lag) | **HOLD** — jamais de snap-back, même si \|err\| > 2,8 s |
| Native devant modérément | catch_up **borné** (pas ≤ 900 ms / tick) |
| Native devant fortement (>2,8 s) | seek_fwd |
| Saut natif arrière ≥ 8 s vs prevNative | seek_back |
| Seek Momentum | `noteSeekIntent` + `seek_intent` |
| Track / session | reset |

Compromis documenté : un seek arrière **externe** de 3–7 s sans intent peut rester en HOLD jusqu’à un signal plus fort (intent, saut ≥8 s, pause/reprise). Latence de détection volontairement préférée aux faux seeks.

### Preuves

| Niveau | Résultat |
|---|---|
| unit_verified | 14/14 PASS `playbackClock.test.js` (lag 3s/5s, Fournaise/DEADLINE, faux seek refusé) |
| controlled graph | `proof/a2c_clock_position_graph.json` + `.svg` — **unjustifiedBacksteps: 0** |
| browser_verified | Playwright `tests/e2e/atmosphere-clock-a2c.spec.js` PASS — révision v2 exposée |
| human_verified Spotify | **not_tested** ce run — à confirmer après hard reload |

### Verdict Clock

**conditionnel** — logique + révision navigateur OK ; **GO runtime complet** seulement après observation Spotify humaine sans retours arrière.

---

## B. Paroles

- Chaîne inchangée : Bridge → Clock partagée → `resolveActiveLyric` → présentation.
- **Text Fit Engine** (`textFit.js`) : dichotomie de taille, priorité phrase active, secondaires masquées si espace insuffisant (`A2C-04` implemented).
- Styles : miniatures + descriptions (`lyricsStylePrefs.js`) ; prefs par style persistées dans `props.stylePrefs`.
- Polices : `@fontsource` Instrument Sans + IBM Plex Mono **locales** ; autres familles via CDN (A2C-08 partial — WOFF2 complet ouvert).
- Source audio contrôlée bout-en-bout : **not_tested** (pas de piste synthétique injectée dans GSMTC ce run).
- Musique réelle : dépend de la validation clock humaine.

---

## C. Scene Studio

| Point | Statut |
|---|---|
| Messages collision humains | implemented (`describeCollision`) |
| Chrome non recouvert | implemented (inset edit) |
| Repair layout | idempotent + ignore `_userEdited` / déjà réparé |
| Miniatures styles | implemented |
| Bloc vs contenu | partial (handles = conteneur ; clock via fontPx) |
| Guides magnétisme | not_tested / non finalisé |
| Export/import aller-retour | not_tested (A2C-13) |
| Captures runtime | `a2c_runtime_studio.png`, `a2c_runtime_immersive.png` |

---

## D. Sécurité

- WS media : token obligatoire (acquis A2C).
- `verify_ws_token(None/invalid) → None` smoke OK.
- Suite négative complète (origin, révocation sockets ouvertes, token query logs) : **partial**.
- Risque résiduel : token en query string (comme audio) — éviter logs d’URL ; jeton éphémère WS non implémenté.

---

## E. Performances

**NO-GO** — profilage 30 min non exécuté.  
Mesure courte antérieure (`a1c_perf.json`) non réutilisée comme preuve de stabilité.

---

## F. Non-régression

Welcome Gate / App Lock : **not_tested** ce run.

---

## G. Registre (extrait A2C + réouvertures)

| ID | Statut précédent | Nouveau | Preuve |
|---|---|---|---|
| VID-01 / A2C-01 | fixed→réouvert | unit_verified | tests + graphe |
| VID-02 / A2-01 | partial | unit_verified / partial acoustique | clock fix |
| A2C-02 | — | unit_verified | catch_up cap |
| A2C-03 | — | unit_verified | asymétrie |
| A2C-04 | — | implemented | textFit |
| A2C-06 / 07 / 09 / 10 | — | implemented | Studio |
| A2C-08 / 11 / 12 | — | partial/open | — |
| A2C-13 | — | not_tested | — |
| A2-14 | fixed_code | partial | smoke auth |
| A2-15 | open | not_tested | perf |

VID-08/09/10/13/14 restent **open** (moteurs graphiques).

---

## H. Preuves visuelles (nouvelles)

- `proof/a2c_runtime_immersive.png`
- `proof/a2c_runtime_studio.png`
- `proof/a2c_clock_position_graph.svg`
- Vidéo utilisateur (avant) : chemin Videos ci-dessus — frames ffmpeg non extraites (outil absent)

---

## 18. Conditions A3

| Blocage | État |
|---|---|
| Retours arrière clock | Corrigés en unit/controlled ; **attente human_verified** |
| Faux seeks 2800 | Corrigés |
| Phrase coupée | Text Fit implemented — browser_visual partiel |
| WS auth vérifiée | Partial |
| Perf + non-régression | **NO-GO / not_tested** |

**Proposition A3 : non.**

### Verdicts

| Domaine | Verdict |
|---|---|
| Playback Clock | **conditionnel** (unit+browser revision ; Spotify humain requis) |
| Sync paroles | conditionnel |
| Lyrics Studio | conditionnel |
| Composition / Studio | conditionnel |
| Sécurité | conditionnel |
| Performances | **NO-GO** |
| Non-régression | not_tested |
| Complétude A2 | conditionnel |
