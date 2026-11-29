# TRINITY — Double parcours + crash + sync (v2)

**Date :** 2026-11-29  
**HAR :** `laylowcomplet/laylow.netlify.app completenentier.har` (10,90 Mo, 122 requêtes)

---

## 1. Audit HAR

| Catégorie | Constat |
| --- | --- |
| Audios | 11 MP3 complets (base64) — confirmés extraits |
| Images | cove, trini, laylowdraw, sprinoirdraw, body, trinitydraw, helicopter, sniper |
| JS | `main-Cwz6pePw.js`, `Error-BvR0zGtW.js` (crash matrix) |
| CSS | `main-CnoUo8YL.css`, `Error-BSAF1-7q.css` |
| YouTube | 7 videoId référencés — **fichiers absents du HAR** |

### Audios (durée déclarée utilisateur / présence locale)

| Fichier HAR | Local | Rôle |
| --- | --- | --- |
| welcome | `welcome.mp3` | Accueil (déjà présent) |
| init | `init.mp3` | Code (déjà) |
| login | `login.mp3` | Auth (déjà) |
| train | `train.mp3` | Entraînement (déjà) |
| simulation | `simulation.mp3` | Simulation (déjà) |
| crash | `crash.mp3` | **Nouveau** — post-DECONNEXION Entraînement |
| hillz-end | `hillz-end.mp3` | **Nouveau** — dialogue S.Pri |
| hillz-song | `hillz-song.mp3` | Optionnel (non imposé) |
| interaction | `interaction.mp3` | **Nouveau** — Interaction niveau 1 |
| trinity-face | `trinity-face.mp3` | **Nouveau** — reconnexion / hologramme |
| manuel | `manuel.mp3` | **Nouveau** — discussion finale |

### Médias non récupérables

Voir `TRINITY_MISSING_MEDIA` dans `sequences.js` : clips YouTube (pression, parking, crash écran 11, émotions). Continuity narrative locale avec notes explicites — pas d’iframe YouTube, pas de tracking.

---

## 2. Architecture narrative livrée

### Commun
Welcome → Init → Code → Auth → **ENTRAÎNEMENT | DISCUTER**

### Entraînement (court)
Train → Simulation → DECONNEXION → **Crash Matrix + crash.mp3** → Momentum Intelligence  
(pas de `location.assign`, pas de reload)

### Discuter (long)
S.Pri → Interaction N1 → Pression (×3, sans YT) → Simulation → DECONNEXION → Reconnexion + code narratif → Hologramme Trinity → Discussion → Révélation → **CONSULTER MOMENTUM INTELLIGENCE** → Accueil MI

---

## 3. Synchronisation

**Cause dans Momentum (vérifiée) :** le Typewriter avançait par délais aléatoires indépendants de `HTMLMediaElement.currentTime`, avec pauses `delayMs` fixes — d’où avance / dérive vs VO (comme la référence `avgTypingDelay`/`stdTypingDelay`).

**Corrections :**
- `durationMs` par phrase → cadence caractères = durée parlée / longueur
- Pause de l’écriture si l’audio est en pause
- `syncOffsetMs` (−250…+250, pas 25 ms) dans prefs TRINITY
- Audio = horloge maîtresse pour fin de séquences (ended), plus de `setTimeout(23000)` fixe pour S.Pri

**Objectifs ≤100 ms :** non mesurés instrumentalement sur chaque phrase dans cette passe — validation humaine recommandée à l’écoute. Timelines `durationMs` sont des estimations à raffiner (outil calibration reporté).

---

## 4. Fichiers

**Créés / maj TRINITY**
- `MatrixRain.jsx`, états/séquences/assets étendus, `Typewriter` sync, `useTrinityMachine` dual-path, `TrinityTutorial` écrans, CSS
- Prefs : `syncOffsetMs`, `preferredPath`
- Assets locaux sous `public/trinity-assets/` (import local, non redistribués publiquement)

**Non touchés**
- Shell MI permanent (Accueil…Système) hors branchement prefs TRINITY dans Système › Paramètres

---

## 5. Différences vs original

| Original | Momentum |
| --- | --- |
| Pilules R/B | Non — ENTRAÎNEMENT / DISCUTER |
| Crash → misterjuiice `/` | Crash → Intelligence Accueil |
| SE PROCURER LE LOGICIEL | CONSULTER MOMENTUM INTELLIGENCE |
| YouTube émotion / pression | Notes + boutons Continuer |
| HILLZ obligatoire | Non imposé |
| setTimeout 23s S.Pri | Fin audio réelle |

---

## 6. Tests

- Préférences unitaires existantes + syncOffsetMs à valider manuellement
- Validation navigateur des deux parcours : à poursuivre (crash canvas, hologramme, bouton final)
- Pas de commit de clôture

---

*Fin rapport TRINITY v2.*
