# RAPPORT MI-UI / TRINITY v3.2 — Sync simulation + SyncLab accessible

**Date :** 2026-11-29  
**Statut :** implémenté — NO-GO clôture perceptuelle tant que l’oreille n’a pas validé la simulation  
**Commit de clôture :** aucun (demande explicite)

---

## 1. Diagnostic réel (`simulation.mp3`)

### Symptômes reproduits

Après CRASH DU SYSTÈME (parcours Discuter) et via Entraînement : même séquence `FINAL_SIMULATION` / même audio `simulation.mp3` / même machine d’états.

### Preuve — timeline énergie v3.1 (backup)

| Passage | Défaut |
|---------|--------|
| Première parole à **590 ms** | Whisper place le vrai début à **3990 ms** |
| « Tir au sniper : » **3239 → 10908** (~7,7 s) | Vraie fenêtre ASR **16980 → 17980** (~1 s) |
| « Arrête de parler… » **10908 → 28341** (~17 s) | Vraie fenêtre **20430 → 25740** (~5,3 s) |
| « Déconnecte-moi » **102 ms** | Instantané artificiel |
| Flags vitesse | 14 (TOO_FAST/TOO_SLOW/STRETCHED) |

**Cause racine (pas « le RMS en soi » seul) :**

1. Segmentation énergétique trop haute → ~7 micro-segments (~5 s de « parole » détectée sur 39 s).
2. Répartition **proportionnelle des tokens dans/entre segments** → silences SFX/musique absorbés dans les durées d’écriture.
3. Remount Typewriter `key=sim-${step.id}` + avancement `onTypingDone` → étapes basculées trop tôt / trop tard.

Le moteur horloge (`snapshotAt`) respectait fidèlement de **mauvais** timestamps.

---

## 2. Alignement lexical

### Environnement

| Élément | Résultat |
|---------|----------|
| Python 3.14 | OK pour énergie ; Whisper wheels absents |
| Python 3.13 | `tools/trinity-align/.venv313` |
| WhisperX + torch | non installé (pile lourde) |
| **faster-whisper small CPU INT8** | **OK** |
| Bug PyAV 19 `metadata_errors` | contourné via WAV numpy 16 kHz |

Commandes exécutées : voir `tools/trinity-align/README.md`.

### Résultat

- ASR brute : `artifacts/mi-trinity-diag/whisper_simulation.json`
- Timeline livrée : `timelines/simulation.json` (method whisper + remap manuel)
- Backup : `simulation.v31-energy.bak.json`
- Dialogues de référence **préservés** (ASR a entendu « tours », « pompes », « C'est quoi », « T'es connecte » — texte UI inchangé, timestamps repris)
- **Choix confirmé** : absent de Whisper → `estimated-manual` (33100–34200) — à peaufiner SyncLab
- hillz-end **TRINITY 18680–19120** : **non modifié**

Flags vitesse post-correction : 3 mineurs (`?` un peu long, `tu` court naturel).

---

## 3. Moteur simulation

- Une seule instance Typewriter (`key="simulation-clock"`) — toutes les lignes + GIFs `atMs` absolus.
- `useTrinityMachine` : `simStep` / `disconnectReady` pilotés par **horloge audio** (comme S.Pri).
- GIF hélico @ 12500 ms, sniper @ 17980 ms (événements graphiques timeline).

Les deux parcours (Discuter / Entraînement) partagent toujours `FINAL_SIMULATION`.

---

## 4. SyncLab dans Momentum

**Système → Paramètres → Didacticiel TRINITY → Synchronisation audiovisuelle**

- Réglage rapide : compensation globale (inchangé)
- Synchronisation avancée : bouton **Ouvrir l’éditeur de synchronisation**
- Plus besoin de `?trinitySync=1` (toujours supporté en secours)

### Capacités SyncLab v3.2

- Séquences (Simulation par défaut)
- Forme d’onde **réelle** (Web Audio decode)
- Nudges mot ±10/25/50/100, phrase entière, GIF
- Marquage début/fin = tête de lecture
- Prévisualisation Typewriter réelle
- Appliquer / restaurer origine / export-import JSON
- Persistance `localStorage` via `timelineOverrides.js` (empreinte séparée du dépôt)
- Confirmation si fermeture avec modifications non enregistrées

---

## 5. Tests

| Suite | Résultat |
|-------|----------|
| `src/modules/intelligence` | **34** verts (27 historiques + 7 overrides/sim) |
| hillz TRINITY | timestamps inchangés (18680–19120) |
| Navigateur SyncLab | Vite indisponible dans cette session — valider le bouton Paramètres en local |

---

## 6. Limites restantes

1. Validation **perceptuelle** simulation encore à l’oreille utilisateur.
2. « Choix confirmé » estimé manuellement.
3. Autres pistes (init/train/manuel/face) encore énergie — SyncLab prêt pour calibration.
4. WhisperX phonétique non branché (faster-whisper suffisant pour ce lot).
5. Forme d’onde recalculée à chaque ouverture (pas de cache fichier).

---

## 7. Fichiers touchés (principaux)

- `timelines/simulation.json` (+ backup v31)
- `sequences.js`, `useTrinityMachine.js`, `TrinityTutorial.jsx`
- `TrinitySyncLab.jsx`, `timelineOverrides.js`, `trinity.css`
- `SystemSpace.jsx`, `IntelligenceShell.jsx`, `IntelligenceTab.jsx`
- `tools/trinity-align/*` (venv313, whisper scripts)
- tests + ce rapport
