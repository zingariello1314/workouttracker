# RAPPORT TRINITY v3 — Sync mot-à-mot, Interaction N1, parcours Discuter

Complément prioritaire suite aux tests manuels Momentum.  
Périmètre exclusif : didacticiel TRINITY (pas l’UI permanente MI).  
Aucun commit de clôture sans validation.

---

## 1. Cause réelle des décalages encore présents (v2)

Le moteur v2 calait chaque phrase sur `durationMs / longueur` puis enchaînait les caractères via `await wait(...)`.

Conséquences constatées :

- débit oral non constant → écriture trop rapide ou trop lente *à l’intérieur* d’une même phrase ;
- enchaînement phrase → phrase basé sur la fin d’écriture → **dérive cumulative** si un `wait` retardait ;
- le mot **TRINITY** (S.Pri) démarrait après un `delayMs` artificiel, pas sur sa prononciation réelle (~18,85–19,22 s) ;
- `getMediaTime` ne servait qu’à *attendre* un `atMs` de début, pas à **reconstruire** l’état à chaque frame.

---

## 2. Méthode d’alignement retenue

| Option | Décision |
|--------|----------|
| WhisperX / MFA | Non installés en runtime. Environnement sans alignement forcé préinstallé. |
| ffmpeg (dev) | Utilisé une fois pour décoder `hillz-end.mp3` → PCM 16 kHz et segmentation RMS. |
| Calibration manuelle | Obligatoire sur les pics / silences (voix + musique). |
| Runtime | **Aucune** dépendance d’alignement : JSON de timelines + horloge `audio.currentTime`. |

Pipeline S.Pri :

1. RMS 25 ms / hop 10 ms → segments de parole ;
2. Mapping manuel des tokens sur les segments ;
3. Pic d’énergie **18 850–19 200 ms** → mot `TRINITY` ;
4. Export `timelines/hillz-end.json` ;
5. Affinage possible via **SyncLab** (`?trinitySync=1`).

---

## 3. Modifications du moteur d’écriture

Fichiers :

- `wordTimeline.js` — tokenize, `estimateWords`, `snapshotAt`, `stampAbsoluteTimeline`, interpolation caractère dans `[startMs, endMs]` ;
- `Typewriter.jsx` — mode **horloge** : `requestAnimationFrame` + `f(currentTime)` ; plus de dérive cumulative ; reprise après pause / lag ;
- mode legacy conservé si aucune timeline absolue.

Principe artistique conservé : écriture progressive caractère par caractère, asservie aux intervalles de mots.

---

## 4. Séquences — statut d’alignement

| # | Séquence | Alignement | Notes |
|---|----------|------------|-------|
| 1 | Accueil | n/a (UI bouton) | — |
| 2 | Initialisation / code perso | **estimé** | `stampAbsoluteTimeline` sur `init.mp3` |
| 3 | Authentification | n/a (phases timer) | inchangé |
| 4 | Entraînement | **estimé** | repères absolus cumulés sur `train.mp3` |
| 5 | Discussion S.Pri | **mot-à-mot vérifié** (énergie + manuel) | `hillz-end.json` |
| 6 | Interaction N1 | n/a (révélations timer + labels) | composition refaite |
| 7 | Simulation | partiel / legacy | non recalibré mot-à-mot v3 |
| 8 | Crash Matrix (Entraînement) | n/a | inchangé |
| 9 | Reconnexion / apparition | **estimé** | `trinity-face.mp3` |
| 10 | Apparition hologramme | inclus reconnexion | — |
| 11 | Dialogue philosophique | **estimé** | `manuel.mp3` — SyncLab recommandé |
| 12 | Présentation Trinity | **estimé** | reveal lines |

Repères corrigés manuellement (S.Pri) : silences entre répliques, fin de « discrète », pause avant **TRINITY**, bornes 18850–19220.

---

## 5. Interaction niveau 1 — composition

Cause layout : labels en `%` du **viewport** (`.emotional-rail` full-bleed) → écart croissant sur grands écrans ; côtés inversés vs brief.

Correction :

- conteneur local `.interaction-stage` **420×340** centré ;
- body **280×300** en absolute dans ce stage ;
- SVG `viewBox` + traits ancrés tête / thorax ;
- positions : TRISTESSE gauche tête, MÉLANCOLIE droite tête (plus haut), ADRÉNALINE gauche thorax, VIOLENCE droite thorax (rouge, légèrement plus haut) ;
- titre / `ID : xxx` / compatibilité / bouton resserrés ;
- mention YouTube **supprimée de l’UI** (reste dans `TRINITY_MISSING_MEDIA` + ce rapport).

---

## 6. Parcours Discuter simplifié

États retirés du parcours normal :

- `PRESSURE_COMPAT`
- `PRESSURE_PARKING`
- `PRESSURE_CRASH_BTN`

Transition : `INTERACTION_LEVEL_1` → `FINAL_SIMULATION` via bouton **CRASH DU SYSTÈME** (`triggerSystemCrash`).

Enchaînement cible :

Initialisation → Auth → DISCUTER → S.Pri → Interaction N1 → CRASH DU SYSTÈME → Simulation → DÉCONNEXION → Reconnexion → Code → Hologramme → Dialogue → Présentation → CONSULTER MI → Accueil MI.

Parcours ENTRAÎNEMENT inchangé (Matrix inchangé).

---

## 7. Outil de calibration

`TrinitySyncLab` — URL `?trinitySync=1` sur l’onglet Intelligence.

- lecture / pause / scrub ;
- sélection réplique + mot ;
- nudge 10 / 25 / 50 ms (début / fin) ;
- rejeu isolé du mot ;
- preview **même Typewriter** ;
- undo, export / import JSON.

---

## 8. Mesures temporelles (S.Pri)

Méthode : RMS normalisé + inspection fine 50 ms autour de TRINITY.

| Repère | Position (ms) | Source |
|--------|---------------|--------|
| Début u1 (Eh) | ~2500 | énergie |
| Fin u1 | ~7450 | manuel |
| Début s1 | ~7760 | énergie |
| Fin s1 | ~9780 | manuel |
| Début u2 | ~10460 | énergie |
| Fin u2 | ~14400 | manuel |
| Début s2 | ~14840 | énergie |
| « peu, » | ~17680 | manuel |
| **TRINITY** | **18850–19220** | pic RMS |
| Silence post | >19450 | énergie nulle |

Objectif ≤100 ms : atteignable sur les bornes annotées **côté logiciel** (horloge `currentTime`). La perceptibilité audio dépend encore d’une écoute humaine ; SyncLab pour affiner.

Test unitaire snapshot :

- 18 700 ms → TRINITY absent ;
- 19 000 ms → `TRI` (interpolation) ;
- 19 250 ms → `TRINITY` complet, `done`.

---

## 9. Tests effectués / restants

Effectués :

- snapshot timeline S.Pri (script Node) ;
- transitions machine (INTERACTION → FINAL_SIMULATION) dans le code ;
- absence note YouTube / écrans pression dans `TrinityTutorial`.

À valider dans le navigateur (capture Interaction + écoute S.Pri) :

- [ ] sync perceptuelle S.Pri (plusieurs lectures, pause) ;
- [ ] composition N1 375 / 768 / 1280 / 1600 px ;
- [ ] bouton CRASH → simulation → déconnexion → suite Discuter ;
- [ ] SyncLab export/import ;
- [ ] pas de reload page.

---

## 10. Limites restantes

- WhisperX/MFA non branchés : autres séquences = **estimation** proportionnelle dans des bornes de phrase ;
- simulation hélicoptère / sniper non alignée mot-à-mot en v3 ;
- musique / FX de `hillz-end` peuvent biaiser l’énergie → recalibrage SyncLab possible ;
- captures / enregistrement AV à joindre après validation visuelle navigateur.

---

## 11. Fichiers touchés (principaux)

- `src/modules/intelligence/trinity/Typewriter.jsx`
- `src/modules/intelligence/trinity/wordTimeline.js`
- `src/modules/intelligence/trinity/timelines/hillz-end.json`
- `src/modules/intelligence/trinity/sequences.js`
- `src/modules/intelligence/trinity/states.js`
- `src/modules/intelligence/trinity/useTrinityMachine.js`
- `src/modules/intelligence/trinity/TrinityTutorial.jsx`
- `src/modules/intelligence/trinity/InteractionStage.jsx`
- `src/modules/intelligence/trinity/TrinitySyncLab.jsx`
- `src/modules/intelligence/trinity/trinity.css`
- `src/modules/intelligence/IntelligenceTab.jsx`
