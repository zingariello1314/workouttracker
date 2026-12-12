# A0 — Rapport de clôture Atmosphere

**Date :** 2026-12-11  
**Référentiel :** `Momentum_Atmosphere_SPEC_V1.md`  
**Mission :** `MISSION_A0.md`  
**Export JSON :** `proof/a0_diagnostic_export.json`  

## Verdict

### GO conditionnel A1

**Périmètre autorisé si validation humaine :**

- Affiner la scène graphique du lab (horloge, edge, fonds, palette, lecteur UI).
- Brancher Media Bridge **lecture seule** (métadonnées GSMTC) vers le lab via FastAPI/WS locale.
- Prototyper WASAPI / FFT réel avec consentement, sans écriture PCM disque.
- Préparer Wallpaper Engine comme orchestrateur du catalogue existant.

**Hors périmètre tant que non validé :**

- Remplacement Welcome Gate / App Lock en production.
- Widgets sport (A3), Scene Studio complet (A2), paroles/Canvas Spotify.
- Envoi de commandes média sur sessions personnelles sans consentement explicite.
- Contournements plateformes / APIs privées.

---

## A. État de l’existant

| Point | Observation |
| ----- | ----------- |
| Entrée | `src/main.jsx` → App (sauf `atmosphereLab=1` / anatomy capture) |
| Welcome Gate | Transition de présentation + preload (pas PIN) |
| App Lock | Frontière privacy réelle (PIN, privacyLock, events) — **non modifiée** |
| Fonds | `wallpaper-bank`, welcome-videos, `AnimatedBackground`, hooks lock/home playback |
| Design | Tailwind / Framer / OKLCH ailleurs ; pas de Clock/Edge existants |
| Métier A3 | Cartographié (WorkoutContext, GTG, XP, calendrier…) — non branché |

Détail : `A0_EXISTING_ARCHITECTURE.md`.

---

## B. Recherche

Registre : `A0_GITHUB_REGISTRY.md`.

Décisions clés :

- **PyWinRT GSMTC (MIT)** → réutiliser / bridge maison — **prouvé**.
- **py-now-playing (GPL)** → écarter dépendance.
- **Lively (GPL)** → écarter (desktop / licence).
- **dnd-kit (MIT)** → A2.
- **Oswald OFL** → lab.
- Cadence licence absente → pas de code.

---

## C. Faisabilité musicale

| Item | Statut | Preuve |
| ---- | ------ | ------ |
| Import PyWinRT GSMTC | verified | packages `.venv` |
| Spotify Desktop métadonnées | verified | `proof/gsmtc_probe_a0.json` |
| 2ᵉ session simultanée | verified | même fichier (`308046B0AF4A39CB` current) |
| Thumbnail flag | verified | `has_thumbnail: true` |
| Contrôles exposés | verified | play/pause/next/prev/seek flags |
| Commandes play/pause… | not_tested | volontairement non envoyées |
| Timeline position | partial | ticks souvent `null` |
| Bridge → frontend live | partial | contrat + mock lab |
| WASAPI loopback | not_tested | sonde FFT = `test_tone` seulement |

Procédure reprise commandes (utilisateur) :

```text
1. Lancer une session de test contrôlée (pas playlist perso si refus).
2. .venv\Scripts\python.exe scripts\atmosphere\gsmtc_probe.py
3. Étendre le probe avec try_pause_async / try_play_async derrière --allow-control.
4. Vérifier snapshot post-commande avant de marquer succès.
```

---

## D. Laboratoire

| | |
| - | - |
| URL | `http://127.0.0.1:3001/?atmosphereLab=1` |
| Lancement | `npm run dev` ou `npm run dev:atmosphere-lab` |
| Notes | `A0_LAB_NOTES.md` |

Prototypes opérationnels : horloge ×3, edge Canvas, fonds banque + vidéo muette + AnimatedBackground + ambiance pochette, palette OKLCH, scène intégrée, export JSON, toggles isolés.

Simulé : audio / Media Bridge dans l’UI.

Captures : `proof/atmosphere-a0-lab-w201.png`, `proof/atmosphere-a0-lab-w237.png`.

---

## E. Évaluation artistique

Ce qui se rapproche d’iBaila : fond héros plein cadre, horloge condensée Oswald, accent dérivé du fond, edge périphérique vivant, lecteur glass discret, badges qui avouent le simulé.

Ce qui en reste éloigné : pas de Cover Flow, pas de paroles, edge encore « bande + blooms » vs matière organique iBaila, lecteur mock, toolbar lab encore trop « debug », ~30 fps affiché (pas une preuve GPU complète), typo encore perfectible (pas de glyphes SVG custom).

Les vidéos locales existent mais **ffmpeg absent** → analyse frame-by-frame non faite ; étude = sites publics + UI Momentum + lab.

---

## F. Performances

| Mesure | Résultat |
| ------ | -------- |
| Environnement | Win10/11, Vite :3001, lab isolé |
| FPS lab (compteur rAF) | ~30–31 affiché pendant captures |
| Baseline démarrage app complète | not_tested (hors lab) |
| CPU/GPU/VRAM outils système | not_tested |
| Long Tasks DevTools | not_tested |
| Coût WASAPI | N/A (pas capturé) |
| Coût FFT test | négligeable (script CLI) |
| Suspension hidden | partial (edge/audio sim) |

Ne pas revendiquer 60 FPS stables sans Profiling Chrome dédié.

---

## G. Sécurité et non-régression

- App Lock / Welcome Gate inchangés.
- Lab = mount alternatif, zéro sport/auth IDB.
- Aucune commande GSMTC envoyée.
- Aucune écriture PCM.
- Fonds Momentum non supprimés.
- Dépendances : winrt* dans `.venv` (dev probe).
- Pas de commit Git.
- Routes FastAPI Atmosphere : **aucune** encore.

---

## H. Traçabilité (extrait)

| Exigence | Implémentation | Fichier | Test / preuve | Statut |
| -------- | -------------- | ------- | ------------- | ------ |
| Audit lock/fonds | docs | `A0_EXISTING_ARCHITECTURE.md` | lecture code/graft | verified |
| Étude iBaila | docs | `A0_ARTISTIC_STUDY.md` | sites + lab ; frames MP4 | partial |
| Registre GitHub | docs | `A0_GITHUB_REGISTRY.md` | API GitHub | verified |
| Lab isolé | UI | `AtmosphereLabRoot.jsx` + `main.jsx` | captures proof | verified |
| GSMTC meta | probe | `gsmtc_probe.py` | `proof/gsmtc_probe_a0.json` | verified |
| GSMTC commands | — | — | non envoyées | not_tested |
| Audio FFT chaîne | probe test | `audio_fft_probe.py` | `proof/audio_fft_test_a0.json` | partial |
| WASAPI réel | — | — | — | not_tested |
| Scène intégrée | lab | screenshots | proof png | verified |
| Architecture | docs | `A0_TARGET_ARCHITECTURE.md` | revue | verified |
| Export diagnostic | JSON | `proof/a0_diagnostic_export.json` | fichier | verified |
| Non-régression app | isolation query | — | lab ≠ App | verified |
| Cover Flow / lyrics | — | — | hors A0 | not_applicable |

---

## I. Plan A1 (adapté aux découvertes)

1. **Conserver** catalogue fonds, hooks playback, lab mount, contrats, probe GSMTC.  
2. **Perfectionner** horloge (tracking/glyphes), edge (matière organique), lecteur UI, transitions.  
3. **Manquant** : WS Media Bridge → React ; thumbnail bytes ; commandes avec consentement ; WASAPI process-loopback prioritaire ; Performance Manager réel.  
4. **Deps** : winrt* (déjà), évent. PyAudioWPatch après licence, dnd-kit plus tard.  
5. **Priorité artistique** : composition iBaila-like avant widgets.  
6. **Risques** : timeline null, multi-session « current » trompeur, coût GPU edge+vidéo, GPL pièges.  
7. **Critères A1** : scène sans toolbar debug ; musique réelle dans le lecteur ; edge réactif audio réel ou refus documenté ; ≥2 fonds Momentum ; kill-switch ; pas de régression Welcome/Lock.

---

## Conditions de clôture A0 — auto-évaluation

| Condition | OK ? |
| --------- | ---- |
| Code audité | oui |
| Refs artistiques étudiées | oui (frames MP4 partial) |
| Sources tech inspectées | oui |
| Lab lançable | oui |
| Mécanismes musicaux natifs testés ou blocages documentés | oui (meta verified ; commands not_tested volontaire) |
| Prototype graphique intégré | oui |
| Parité iBaila limites claires | oui |
| Architecture justifiée | oui |
| Risques identifiés | oui |
| Momentum préservé | oui |

**N’engage pas A1 sans décision explicite.**
