# R034 — Rapport de validation (consolidation native, recette immersive, clôture des réserves)

**Commits :** aucun · **Activation Atmosphere :** HOLD · **Compte personnel :** aucune mutation  
**Export :** `proof/r034_diagnostic_export.json`  
**Matrice :** `R034_REQUIREMENTS_MATRIX.md` · **Backlog :** `R034_BACKLOG.md`

Build : preview non-HMR `http://127.0.0.1:4173` · Chrome channel (H264) · API `http://127.0.0.1:8000`  
GPU observé : ANGLE NVIDIA GeForce RTX 4060 Laptop GPU (hors SwiftShader)

---

## Synthèse

| Lot | Avancée | Statut |
|---|---|---|
| 1 Preuves graphiques Edge | Cause RGB=0 confirmée ; émission RGB réelle 18/18 ; `preserveDrawingBuffer` retiré | **GO navigateur** |
| 2 Musique native | GSMTC pause observé ; Clock v3 déterministe GO ; seek UI / énergie live OPEN | **PARTIAL** |
| 3 Soak immersif | `infrastructureReady=true` · `immersiveReady=false` · soak 30 min non lancé | **PARTIAL** |
| 4 Métier canonique | Compte serveur isolé ; widget Atmosphere → XP 0→10 ; Sport Aujourd’hui ; ContextDB sans F5 | **GO navigateur isolé** |
| 5 Studio / lecteurs / A4 | 35 compositions rendues ; Studio Esc/drag/undo/police ; A4 HOLD | **PARTIAL** (guides visuels, import fichier, Loading boot) |
| 6 Sécurité / registre | Rejeu Chrome ; consentements ; 401 ; origine | **GO ciblé** |

Aucun faux GO immersif. Activation définitive toujours HOLD.

---

## LOT 1 — Correction des preuves graphiques R033

### Diagnostic de la contradiction

`r033_edge_verify.json` validait `ambient_edge_emission_present` avec :

- `midEdge` : RGBA(0,0,0,0)
- `deepEdge` : RGB nul, alpha 35/36/33/35/11/12

Sonde R034 (`proof/r034_pixel_probe.json`, avant correctif shader) :

- `rgbPositive=0`, `alphaPositive=2`, `blackWithAlpha=2`
- `preserveDrawingBuffer` encore `true` à ce moment

Causes distinctes, toutes réelles :

1. **Prédicat R033 trop faible** : `p.a > 8 || luma > 8` — une opacité suffisait.
2. **Coordonnées** : y=6 tombe hors masque SDF ; la bande utile commence plus bas (~y=24–28).
3. **Effet réellement noir semi-transparent** : le shader source réappliquait `c * alpha` alors que `c` contenait déjà l’intensité. En 8 bits pré-multiplié, le RGB tombait à 0 et l’alpha survivait → voile sombre.
4. **Lecture** : R033 lisait hors frame grâce à `preserveDrawingBuffer`.

Correctif borné (shader source, commentaires ASCII uniquement) :

```
peak = max(c.r,c.g,c.b)
straight = peak > 1e-4 ? clamp(c/peak) : col
outColor = vec4(straight * alpha, alpha)
```

Après correctif, grille ambient (exemples) : RGBA(35,34,28,42), `blackVeil=0`.

### Runner R034 (`proof/r034_edge_verify.json`) — 18/18

| Critère | Résultat |
|---|---|
| Intensité 0 : 40 échantillons neutres, pipeline `clear` | PASS |
| Émission RGB réelle (grille, `rgbSum≥12`) | PASS — 30 émetteurs |
| Aucun voile noir (`RGB=0` et `alpha>0`) | PASS |
| Centre protégé RGBA(0,0,0,0) | PASS |
| Noyau + halo + transparence | PASS — core 9 / halo 21 |
| Fond composé `#f2efe6` : pas d’écrasement noir | PASS — `blackCrush=0` |
| `preserveDrawingBuffer=false` | PASS |
| Placement behind z=1 / front z=40 | PASS |
| `local-frame` | PASS |
| Fallback RGBA8 forcé | PASS |
| Liquid : matière + mouvement + pas de remplissage centre | PASS (`simAudio` étiqueté) |
| Liquid : silence → émission 0 ; coupure → énergie dissipée | PASS |
| Restauration contexte WebGL | PASS |
| Libération ressources à désactivation | PASS |
| Console classée, sans filtrage | PASS — 20× 429 ressource |

Liquid RGB observé faible (~9–11) mais `rgbSum≥12` ; le test `liquidFill=0` exige aussi matière visible. La série `liquid_dt_series_present` atteste l’existence d’échantillons, **pas** une campagne dual-`deltaTime` complète — réserve ouverte.

### `preserveDrawingBuffer`

Plus requis en production. Lectures diagnostiques synchronisées à la frame (`canvas.dataset.diagRead=1` → `captureDiagGrid` en fin de `render`).

### Runtime / erreurs

R033 affichait `no_historical_runtime_errors=true` avec `errorCount=28`. R034 classe les erreurs observées : uniquement `Failed to load resource … 429` (rate-limit `/lab/session` 10/60s). Aucun défaut shader/React Atmosphere dans l’échantillon Edge. Les messages restent visibles.

Autres fermetures runtime : fallback float/RGBA8 forcé ; restauration contexte + remount `restoreKey` ; placement front `z≥40` ; libération à disable.

---

## LOT 2 — Dépendances musicales natives

Spotify observé **en pause** pendant toute la passe (`Ça t'oublie quand tu cannes`, Jul, 87609/201000). Aucune commande de lecture n’a été envoyée sur le compte personnel.

### Playback Clock v3

- Déterministe : `proof/r034_clock_sync.json` (rejeu R032) — HOLD lag 3s, restart, seek_intent, track_change, pas de dents de scie. **GO test**.
- Natif live play/pause/reprise/HOLD durée/reconnexion : **OPEN** (média en pause).

### Seek UI → GSMTC

`proof/r034_native_music.json` : lecteur monté avec métadonnées Spotify, barre `atm-player-seek` absente (`seekPossible=false`), player affiche `Cmd`. Seek avant/arrière **non démontré**. HTTP 200 non utilisé comme preuve.

### WASAPI → Edge

Loopback consenti, thread vivant, signal `silence`, énergie 0. Edge `silence=1`, `level=0.000`, source `idle`. Chaîne énergie réelle → uniforms → émission **OPEN**. Distinctions process/loopback/simulation/off conservées.

### Paroles / Cover Flow

- LRCLIB GET 200 sur le titre réel.
- Paroles DOM montées (LRC local seedé pour visibilité ; timeline native encore liée à la lecture).
- Cover Flow : « Historique local · pas une file Spotify ».
- Recherche auto LRCLIB multi-pistes / changements rapides / offsets live : **PARTIAL**.

---

## LOT 3 — Soak immersif

Vidéos welcome réelles : 21 388 192 octets (public + dist). Fallback LFS dans `LabBackground.jsx` (`data-video-fallback`, HEAD `<500` o) sans écraser les médias.

Préflight `proof/r034_perf_preflight.json` :

| Signal | État |
|---|---|
| Build non-HMR 4173 | OK |
| Vidéo décodée 1280, lecture | OK |
| Edge `webgl2` / `fbo-bloom` | OK |
| Paroles + widgets Sport | OK |
| GPU RTX 4060 | OK |
| Capture fraîche | OK (`featureAgeMs=8`) |
| Énergie audio | 0 / `silence` |
| Edge réactif IAE | non (`silence=1`) |

**infrastructureReady=true · immersiveReady=false · soakReady=false**

Le soak 30 min n’a **pas** été lancé. Auto hystérésis : tests unitaires + Auto runtime `quality` sur RTX 4060 au repos. Baisse/restauration sous charge réelle : **OPEN** (dépend du soak). Reduced motion distinct d’Économie : `proof/r034_motion_profile.json` — quality+reduced conserve `fbo-bloom` ; economy sans reduced → `analytic`.

---

## LOT 4 — Métier canonique

`proof/r034_qq_canonical.json` — compte serveur isolé `r034_qq_my0nf9jk` / `e90243d4…`, profil Chrome éphémère, hors compte personnel.

| Preuve | Résultat |
|---|---|
| Action widget Atmosphere `sessionToday` | PASS |
| Persistance canonique `2026-12-23_901` | PASS |
| Moteur `__QUIET_QUEST__.awardSportSessionXp` | PASS — XP 0→10 |
| Absence de double attribution | PASS — 10 puis 10 |
| Rechargement | PASS |
| Sport Aujourd’hui affiche `Dips R034` | PASS |
| ContextDB → widget `Tractions R034` sans F5 | PASS |
| Calendrier widget présent après séance | PASS (présence) |

Calendrier layout/marqueurs/stats : rejeu `r030_calendar_parity` Chrome → `proof/r034_calendar_parity.json` **ok**. Compact/standard regroupent encore certains kinds en `intensity` ; detailed expose workout/stretch/gtg. Sommeil Garmin non inventé.

Stores annexes (audit code, non wipe) : pack scènes `momentum.atmosphere.scenes.v3` ; unlock/loading/media prefs ; offsets paroles ; scopes workout `user-*` / `atm-iso-*` ; QQ live via moteur, bridge `atm-iso-xp-*` réservé isolation.

---

## LOT 5 — Studio, persistance, A4

`proof/r034_studio_players_a4.json` :

- 7 familles × 5 tailles : 35/35 montées (plusieurs en « Aucun lecteur connecté » pendant la boucle — layout rendu, média live non exigé).
- Studio ouvert, Esc désélectionne, drag + undo d’un geste long (position 36%/72% → 28%/70%).
- Police Lyrics Oswald réellement calculée ; Date en typo manuelle sans écraser Lyrics.
- Import/Export visible, schéma 6. Import fichier d’une scène ancienne : **PARTIAL**.
- Smart Guides : drag observé, guides DOM **non** apparus sur ce geste (`guidesDuringDrag=false`).
- Undo : transaction `beginGesture`/`endGesture` branchée drag/resize/sliders ; tests unitaires PASS.

A4 : `proof/r034_a4_boot_full.json` — lab, studio Unlock U10 historique, Loading L07, focus clavier, HOLD. Signaux Loading au premier paint (`data-boot`) encore incomplets dans le script R034 court. Activation **HOLD**.

---

## LOT 6 — Sécurité

`proof/r034_security_replay.json` : origine hostile refusée ; session lab origine navigateur ; consentements audio/contrôle indépendants ; OFF arrête la capture ; jeton périmé → 401 sur `/audio/features`. 429 observé et classé, jamais masqué.

401 single-flight : héritage R032, rejoué ici via jeton périmé Chrome. Backoff 429 / redaction logs / WebSocket : héritage, non reconstruits.

---

## Conditions restantes

1. Spotify réellement en lecture pour Clock live, seek UI, WASAPI énergie, soak 30 min.
2. Campagne dual-`deltaTime` Liquid.
3. Smart Guides visibles + import fichier scène ancienne.
4. Décision produit pour lever HOLD.
