# AF3 — Validation finale de persistance (clôture)

## Verdict final

| Périmètre | Verdict |
|---|---|
| Architecture AF3 (mémoire / dormant / prefs / logicalKey) | **GO** maintenu |
| Persistance réelle post-correctif (`forcePersist` + reload) | **NO-GO** |
| AF4 | **NO-GO** — pas démarré |
| AF3.2 | Non ouvert |
| Commit | Aucun |

**Raison du NO-GO persistance :** écriture IDB démontrée sur `user-*` immédiatement après Enregistrer, mais **effacement de `sessionFeedbackMemory` / `sessionFeedbacks` observé après reload** dans le protocole synthétique (extrait C). La mémoire ne survit pas de façon fiable au cycle reload → rehydratation auth/cloud.

---

## Révision testée

- Code : branchement `forcePersist` + `persistOnly` early-return dans `saveSessionFeedback` (`src/hooks/useWorkoutData.js`)
- Correctif collatéral nécessaire au boot : double déclaration `activeProgramRef` dans `WorkoutContext.jsx` (sinon page blanche Vite)
- Profil : synthétique `figv_16440` (`user-0e7a14c7441c59128dde30b514f8b364`)
- Isolation : contexte Playwright frais, **pas** de wipe global, **pas** de compte personnel, Unlock non contourné
- Artefacts : `diagnostics/mafe-af3-1/browser/post-correctif/`

---

## 1. Portée de `forcePersist` (audit)

Voir aussi `FORCE_PERSIST_AUDIT.md`.

| Question | Conclusion |
|---|---|
| Pourquoi ephemeral ? | Évite lecture/écriture IDB tant que `!isAuthenticated` |
| Exception | `saveToDB(..., { forcePersist: true })` **uniquement** via `saveSessionFeedback` (et flush déconnexion existant) |
| Clé écrite | `anonymous` \| `user-{id}` \| `main` selon `storageKey` courant — **pas** de cross-profil |
| Cloud | Toujours gated `!ephemeral` — forcePersist guest n’envoie pas au cloud |
| Contournement trop large ? | **Non** — exception ciblée ; ephemeral global intact |
| Risque sync | **Oui, résiduel** — après auth, `pickNewerWorkoutRawForLoad` / merge cloud peut gagner et **anéantir** la mémoire locale (hypothèse principale du wipe reload) |

Verdict audit code : exception **légitime et ciblée**. Ne pas désactiver ephemeral globalement.

---

## 2. persistOnly

| Check | Résultat |
|---|---|
| Préférence conservée après Fermer sans Enregistrer réponses | **OK** (IDB `auto_disable`) |
| Note / réponse brouillon non enregistrée | **OK** (`feedbackDates: []`, pas d’expérience=7) |
| Pas de feedback vide créé | **OK** |
| Contrat unitaire | `saveSessionFeedbackPersistOnly.test.js` — 2/2 |

Réactivation UI (« Réactiver / Retirer ») : partiellement fragile en E2E (bouton pas toujours cliqué) ; moteur + panneau couverts par tests AF3.1.

---

## 3. Parcours O (S1–S4) post-correctif

| Étape | Résultat |
|---|---|
| S1 exposition + cycle vote + save | **OK** — contextuel, logicalKey → `votesUseless=1` |
| S1 lecture IDB après save | **OK** — `user-*` peuplé |
| S1 après reload | **KO** — `memory: null`, feedbacks vidés |
| S2 2ᵉ séance / vote | **Partiel** — vote écrit sur `user-*` mais sans accumulation S1 |
| S3 dormant_no_publication | **Non atteint** (dormant exige ≥2 useless cumulés) |
| S4 réactivation contexte | **Non conclu** (protocole interrompu / dormant non établi) |

Détail synthétique : `browser/post-correctif/SYNTHETIC_IDB_EXTRACTS.md`.

---

## 4. Preuves de persistance (fichiers)

| Label | Fichier |
|---|---|
| Après persistOnly | `idb-02-after-persistOnly-close.json` |
| S1 avant/après save | `idb-03-s1-before-save.json`, `idb-04-s1-after-save.json` |
| Après reload | `idb-05-s1-after-reload.json` |
| Après S2 | `idb-06-s2-after-save.json` |
| Journal | `evidence.json` (passes), `run-browser-o-post.mjs` / `run-persist-proof.mjs` |

Cohérence React ↔ IDB après reload : **non démontrée** (IDB déjà vide).

---

## 5. Non-régression ciblée

### Exécutés (cette passe)

```
npx vitest run src/hooks/__tests__/saveSessionFeedbackPersistOnly.test.js
                 src/services/workout/__tests__/workoutPersistedShape.test.js
                 src/components/__tests__/SessionFeedbackAf1.ui.test.jsx
                 src/components/__tests__/SessionFeedback.test.jsx
→ 4 files / 15 tests OK

npx vitest run src/utils/__tests__/sessionFeedbackAf31.test.js
                 src/utils/__tests__/sessionFeedbackAf3.test.js
→ 2 files / 25 tests OK
```

### Non exécutés

- Suite massive ~173 tests sessionFeedback antérieurs (toujours valides pour révision pré-delta UI)
- Suites hors feedback / hors persistance
- E2E S3/S4 complets post-reload stable

Assertions non affaiblies.

---

## 6. Fichiers touchés (pas de commit)

| Fichier | Motif |
|---|---|
| `src/hooks/useWorkoutData.js` | `forcePersist` + branche `persistOnly` sans `sessionFeedbacks` |
| `src/App.jsx` / `SessionFeedback.jsx` | (delta antérieur) gate close / persistOnly |
| `src/context/WorkoutContext.jsx` | fix redeclaration `activeProgramRef` (bloquait HMR) |
| `src/hooks/__tests__/saveSessionFeedbackPersistOnly.test.js` | contrat persistOnly |
| `diagnostics/mafe-af3-1/*` | audit, scripts, preuves |

---

## Limites résiduelles

1. **Reload wipe** sur profil auth + sync cloud probable — bloque GO persistance.
2. Auth browser `127.0.0.1` ↔ `localhost:8000` : CORS ; scripts utilisent un proxy Playwright `/auth/*`.
3. Seed Auth IDB sans index `username` → erreurs `getUserByUsername` non bloquantes si refresh OK.
4. S3/S4 non démontrés faute de mémoire cumulée post-reload.
5. Environnement Vite a dû être relancé mid-session (page blanche / 404 `/`).

---

## Procédure humaine restante (si validation externe)

1. Ouvrir `http://127.0.0.1:3001/index.html` (bundle courant).
2. Unlock → connexion `figv_*` (credentials locaux `SYNTH-CREDENTIALS.local.json`).
3. Sport → Aujourd’hui → Feedback.
4. S1 : effort 9 → Inutile→Utile→Inutile → Enregistrer → DevTools Application → `WorkoutTrackerDB` / `workouts` / `user-*` → noter `sessionFeedbackMemory`.
5. Soft reload (F5) **sans** wipe → revérifier la **même** clé `user-*` (mémoire encore là ?).
6. Si wipe : inspecter `lastSaved` local vs snapshot cloud et journal merge.
7. Ne pas démarrer AF4 tant que l’étape 5 n’est pas verte.

---

## Commandes

```bash
node diagnostics/mafe-af3-1/run-browser-o-post.mjs
node diagnostics/mafe-af3-1/run-persist-proof.mjs
npx vitest run src/hooks/__tests__/saveSessionFeedbackPersistOnly.test.js \
  src/services/workout/__tests__/workoutPersistedShape.test.js \
  src/utils/__tests__/sessionFeedbackAf31.test.js \
  src/utils/__tests__/sessionFeedbackAf3.test.js
```
