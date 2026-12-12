# Rapport — Intégrité Sport → Aujourd’hui (v2 — réouverture)

**Dates :** 2026-12-12 (v1 ~05:00, v2 ~06:00)  
**Révision de base :** `3ac91a82` (working tree non commitée)  
**Base personnelle :** non modifiée

## Verdicts séparés (v2)

| Domaine | Verdict |
|---|---|
| Synchronisation UI total ↔ séries | **GO** |
| Cohérence total/séries (L1E/L1F) | **GO** |
| Intégrité persistance (navigateur isolé) | **GO** (E2E PASS) |
| Fiabilité pont post-save | **GO** (empreinte réalisation, pas totaux seuls) |
| Traitement des erreurs | **GO conditionnel** (brouillon conservé ; message distinct si ack+dirty) |
| Charge de séance | **GO** (`statsVersion`) |
| Performances | **GO ciblé** (bumps UI différés ; pas de campagne massive) |
| **Clôture chantier** | **GO poursuite manuelle** — NO-GO absolu retiré sur la persistance isolée ; validation manuelle sur ton profil encore recommandée |

## Nouvelle erreur (réouverture)

### Capture

L’onglet personnel (`localhost:3001`) était sur l’écran d’accueil (chargement), sans toast d’erreur encore visible — **aucune mutation** effectuée sur ce profil.

Reproduction isolée + analyse code : l’échec « Enregistrer après séries » correspond vraisemblablement à :

| Champ | Valeur |
|---|---|
| Message | `SESSION_DRAFT_STILL_DIRTY` (toast générique « Échec de la sauvegarde ») |
| Type | `Error` levée par `saveSessionDraft` après 4× `persistFullDraft` → `'stale'` |
| Fichier | `useWorkoutExercises.js` (`saveSessionDraft`) |
| Déclencheur | Édition des séries détaillées puis clic Enregistrer |
| Transaction | **Souvent déjà réussie** (`updateData` ack) avant le `stale` — l’UI signalait pourtant un échec |

### Classification

| Question | Réponse |
|---|---|
| Préexistant ? | Le garde `stale` existait ; **aggravé** par v1 |
| Régression v1 ? | **Oui, contributive** : `bumpExerciseUi` synchrone depuis `onApply({ silent, exerciseId })` + `persist()` **dans** le `setState` des séries → re-entrancy / courses pendant Enregistrer |
| Interaction | Notification carte (v1) × updater React × check `tempDataRef !== snapshot` |
| Cas métier | « séries seules sans retaper le total » — exactement le chemin vidéo |

## Causes v1 (conservées) + correctifs v2

### Conservé de v1

1. Pont `lastConfirmedPersistRef` (sinon réaffichage 20/19 après save).
2. `exerciseId` sur panneau séries (total UI sync).
3. Charge via `useSessionStatsVersion`.
4. Diag integrity + tests unitaires v1 (22 tests).

### Ajouté / corrigé en v2

1. **`persist` hors updater** dans `ExerciseSetDetailPanel` (`queueMicrotask`).
2. **Bumps UI différés** (`queueMicrotask`) dans `notifyExerciseDraftMutation`.
3. **Après ack IDB** : pont immédiat même si `stale` ; si même empreinte réalisation → clôture propre ; sinon brouillon dirty + retry ; plus de faux échec destructif silencieux.
4. **Clear du pont** via `sessionRealizationFingerprint` (reps+séries+charges), pas totaux seuls (6×5 ≠ 5×6).
5. Erreur `SESSION_DRAFT_STILL_DIRTY_AFTER_ACK` + message UI distinct ; brouillon conservé.
6. E2E Playwright IndexedDB isolée : `tests/e2e/today-integrity-save.spec.js` → **PASS** (~3.6 min), artefact `E2E_SETS_ONLY_SAVE.json`.

## Preuves scénario (E2E isolée)

| Étape | Pronation | Supination | Hyper |
|---|---|---|---|
| Autofill | 20 | 19 | 48 |
| Après séries manuelles | 30 (6×5) | 20 (4×5) | 48 |
| Après `saveExerciseChanges` | 30 / 6 | 20 / 4 | 48 |
| Après reload | 30 / 6 | 20 / 4 | 48 |
| Nav date puis retour | 30 | 20 | 48 |

## Audit demandé

Voir [`MUTATION_PATHS.md`](./MUTATION_PATHS.md) (mis à jour) et [`TODAY_INTEGRITY_EXPORT.json`](./TODAY_INTEGRITY_EXPORT.json).

### Pont

- Clear seulement si empreinte réalisation jour égale.
- Lié à `lastConfirmedSessionDayRef` (pas de cross-date).
- Brouillon dirty prime toujours sur le pont.
- Alimenté uniquement après `updateData` réussi.

### Clés

- Panneau / total / notify : `storageKey` + `exerciseId` alignés sur la clé du jour.
- E2E utilise `${day}_${id}` canonique.

### L1E / L1F

- Séries → `applyExerciseSetLog` synchronise le total (L1E).
- Edit total volontaire conflictuel → `supersededSetDetails` (L1F), pas lors d’un sync séries→total.

### Silent

- `silent` + `exerciseId` : carte+stats différés (légitime).
- Poids/série sans id : `notify: none` conservé (frappe).

## Tests

```
Unitaires : 22/22 PASS
Playwright : 1/1 PASS (playwright.today-integrity.config.js, port 3028)
```

## Perf (ciblée, qualitative)

- Invalidation score : `bumpSessionStats` seulement (pas XP global sur séries silent).
- Bumps différés : évite re-render sync pendant setState.
- E2E save path : OK sans timeout (pas de mesure ms comparative massive demandée).

## Fichiers touchés (v2)

- `ExerciseSetDetailPanel.jsx`
- `useWorkoutExercises.js`
- `sessionViewResolve.js` (+ fingerprint)
- `TodayTab.jsx` (messages erreur)
- `WorkoutContext.jsx` (`changeSessionCalendarDate` sur `__P8_RECIPE__`)
- `tests/e2e/today-integrity-save.spec.js`
- `playwright.today-integrity.config.js`

## Risques résiduels

- Surfaces hors Today (`ExerciseItem`, Dashboard…) sans `exerciseId`.
- Validation manuelle sur ton profil réel encore souhaitable (non exécutée ici).
- QuietQuest stores absents en recette isolée (bruit console, hors scope).

## Conditions de clôture définitive

1. Reproduire une fois sur fixture isolée ou profil de test : séries → Enregistrer → totaux stables.  
2. Optionnel : un clic manuel sur ton vendredi 11/12 après backup — hors agent.
