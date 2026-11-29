# RAPPORT TRINITY v3.3 — Pipeline lexical généralisé + SyncLab

**Date :** 2026-11-29  
**Commit de clôture :** aucun

---

## 0. Complément hors didacticiel (chirurgical)

**Quiz profil au déverrouillage** : auto-popup désactivé dans `App.jsx`.  
Ouverture uniquement via Paramètres → Quiz (`ONBOARDING_OPEN_EVENT`).  
Handler d’ouverture manuelle conservé.

---

## 1. Acquis préservés

- `tools/trinity-align/.venv313` + faster-whisper CPU INT8
- Contournement PyAV (WAV 16 kHz / numpy)
- Timeline simulation v3.2 + backup énergie
- Typewriter unique simulation + GIF `atMs`
- TRINITY S.Pri **18680–19120** (non écrasé ; `--dry-run` / protections pipeline)
- SyncLab depuis Paramètres + overrides locaux
- **34** tests intelligence verts

---

## 2. Pipeline unique

`tools/trinity-align/pipeline_whisper.py`

```powershell
& tools/trinity-align/.venv313/Scripts/python.exe tools/trinity-align/pipeline_whisper.py --all-priority --write
& tools/trinity-align/.venv313/Scripts/python.exe tools/trinity-align/pipeline_whisper.py --file hillz-end.mp3 --dry-run
```

Fonctions : WAV cache, whisper VAD puis retry sans VAD, remap référence, rattachement ponctuation, protections, backups `*.pre-v33.bak.json`, comparaisons dans `artifacts/mi-trinity-diag/`.

---

## 3. Pistes traitées

| Piste | Ancienne | Nouvelle | Incertains | Flags vitesse |
|-------|----------|----------|------------|---------------|
| **init** | énergie | whisper remap | 0 | 0 |
| **train** | énergie | whisper fenêtre séquentielle | 6 (signalés) | 0 |
| **manuel** | énergie | whisper fenêtre (ASR partiel) | 12 | 2 |
| **trinity-face** | énergie | whisper sans VAD + fenêtre | 7 | 3 |
| **simulation** | déjà v3.2 | inchangée | — | — |
| **hillz-end** | manuel | **non écrit** (protégé) | — | — |
| welcome/login/interaction/crash | n/a | inchangé (pas de paroles typewriter) | — | — |

### Distinction

| Couche | État |
|--------|------|
| Reconnaissance vocale | small INT8 ; manuel/face encore bruitées (ambiant) |
| Alignement des mots | remap / fenêtre — **pas** MFA phonétique |
| Moteur d’affichage | inchangé (horloge + `visibleWordText`) |
| Sync perceptuelle | **non déclarée parfaite** — SyncLab + oreille |

---

## 4. SyncLab

- Cache forme d’onde `sessionStorage`
- Bouton **Anomalie suivante** + liste cliquable
- **Exporter bundle sync** (overrides + édition courante + catalogue)
- Accès Paramètres inchangé

Validation navigateur complète : **non réalisée** dans cette session (Vite toujours instable ici) — à faire localement.

---

## 5. Limites

1. manuel / trinity-face : ASR rate partielle → timelines **candidate** à calibrer SyncLab.
2. train : fenêtre séquentielle = approximation honnête (tous uncertain signalés).
3. « Choix confirmé » simulation : toujours estimated-manual.
4. Pas de Playwright SyncLab dans cette passe.
5. Modèle `medium` non tiré (qualité vs coût) — possible en second pass ciblé.

---

## 6. Prochaines actions (écoute)

1. Rejouer Entraînement / Discuter / simulation.
2. SyncLab → anomalies manuel & face → Appliquer.
3. Vérifier persistance après F5 + rejeu didacticiel.
