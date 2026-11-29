# Rapport MI-UI v2.1 & TRINITY v3.1 — Preuves, sync, limites

**NO-GO clôture** des deux chantiers.  
Aucun commit de clôture.

---

## 0. Réponse directe — « j’ai toujours des problèmes de coordination audio/texte »

### Ce qui était faux dans le raisonnement v3

| Affirmation v3 | Réalité |
|----------------|---------|
| `snapshotAt(currentTime)` = sync terminée | Non — cela synchronise le **moteur** sur des **timestamps**. Si les timestamps sont approximatifs (RMS), le résultat reste approximatif. |
| Pic RMS 18850–19220 = mot TRINITY | Hypothèse acoustique, **pas** alignement lexical. |
| Test Node 18700/19250 | Preuve que le moteur obéit aux données, **pas** que l’oreille et l’écran coïncident. |

### Corrections faites dans cette passe

1. **Typewriter** : `setState` uniquement quand le texte visible change (évite lag React / retard perçu).  
2. **Discussion S.Pri** : une seule timeline horloge (plus de remount par réplique).  
3. **TRINITY** : start avancé **18680→19120** ms (le rendu était perçu en retard) — **à confirmer à l’écoute**.  
4. **Entraînement** : avancement des steps piloté par `currentTime`.  
5. **Timelines acoustiques** générées pour init / train / simulation / trinity-face / manuel via `tools/trinity-align/` (venv isolé).  
6. Statuts qualité explicites : `acoustic-annotation` / `manual-correction` / `perceptualValidation: false`.

### Ce qui reste la cause principale des écarts

Les repères hors S.Pri (et même S.Pri) restent majoritairement **énergie → répartition proportionnelle des tokens**.  
Ce n’est **pas** WhisperX / MFA. La musique et les voix traitées biaisent les segments.

---

## 1. Environnement d’alignement (dev)

| | |
|--|--|
| Chemin | `tools/trinity-align/` |
| Isolation | venv local, hors `assistant/`, hors runtime React |
| Outil | ffmpeg (decode) + RMS + tokens pondérés |
| WhisperX / MFA | **Non installés** — Python 3.14 / Windows : pas de pile ASR légère fiable sans GPU/torch lourd. Documenté dans le README. |
| Runtime didacticiel | **Aucun** modèle chargé |

---

## 2. Manifeste timelines

Voir `src/modules/intelligence/trinity/timelines/MANIFEST.md`.

| Séquence | Qualité | Perceptuel |
|----------|---------|------------|
| hillz-end | manual-correction | **non** |
| init, train, simulation, trinity-face, manuel | acoustic-annotation | **non** |
| welcome, login, interaction, crash | n/a (UI / timers / canvas) | — |

---

## 3. SyncLab

- Catalogue multi-séquences (S.Pri, train, init, simulation, manuel, face).  
- Vitesse 0.5 / 0.75 / 1, boucle mot, nudge 10/25/50.  
- Accès protégé : `?trinitySync=1` **et** (`import.meta.env.DEV` **ou** `localStorage.trinity.synclab.allow=1`).

---

## 4. Preuves exécutées vs non exécutées

### Exécuté

| Preuve | Résultat |
|--------|----------|
| Vitest intelligence | **27/27** OK |
| Validateur timelines (structure) | OK |
| Wiring sequences ↔ JSON | OK |
| Diagnostic JSON | `artifacts/mi-trinity-diag/latest.json` |

### Non exécuté / indisponible (pas inventé)

| Preuve | Statut |
|--------|--------|
| Écoute humaine S.Pri / TRINITY | **ouverte** |
| Alignement lexical WhisperX | **non disponible** dans l’env |
| Parcours Entraînement / Discuter bout-en-bout navigateur | **non bouclé** cette passe |
| Captures Interaction N1 vs original | **non produites** |
| Multi-fonds + contraste 4.5:1 | **non mesuré** |
| Perf `__miPerf` chiffrée | **non mesurée** |
| Playwright captures riches | script smoke créé (`tests/e2e/mi-trinity-smoke.spec.js`) — exécution dépend du frontend sur :3001 |

---

## 5. Distinction des 3 écarts (A10)

| Type | Cette passe |
|------|-------------|
| 1. Repère configuré ↔ déclenchement logiciel | Couvert par architecture `snapshotAt` + tests Node/Vitest |
| 2. Repère ↔ mot réellement prononcé | **Non validé** (pas d’écoute / pas d’ASR lexical) |
| 3. Écart perceptible son ↔ écran | **Non validé** |

Ne pas lire « ≤100 ms » comme atteint.

---

## 6. MI-UI

Aucune nouvelle refonte majeure. Acquis v2 conservés.  
Priorité v2.1 = **preuves** : encore largement ouvertes (fonds, contraste, captures).

Offset `-440px` : inchangé, fragilité documentée.

---

## 7. Parcours Discuter

Toujours : Interaction → **CRASH DU SYSTÈME** → Simulation (pas de PRESSURE_*).  
Test unitaire : `INTERACTION → PRESSURE_COMPAT` refusé.

---

## 8. Suite minimale pour viser une clôture

1. Vous : SyncLab S.Pri, corriger TRINITY à l’oreille, exporter JSON.  
2. Même travail sur simulation + manuel (passages narratifs critiques).  
3. Playwright avec `npm run dev:frontend` : parcours complets + captures Interaction / 4 fonds.  
4. Coller `window.__miPerf.flush()` dans le diagnostic.  
5. Validation artistique utilisateur.

---

## 9. Fichiers clés touchés

- `Typewriter.jsx`, `wordTimeline.js`, `useTrinityMachine.js`, `TrinityTutorial.jsx`  
- `sequences.js` + `timelines/*.json` + `MANIFEST.md`  
- `tools/trinity-align/*`  
- `TrinitySyncLab.jsx`, `IntelligenceTab.jsx`  
- `__tests__/trinityTimelines.test.js`  
- `scripts/mi-trinity-diagnostic.mjs`  
- `artifacts/mi-trinity-diag/latest.json`
