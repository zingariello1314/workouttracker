# AF3.1 — Parcours navigateur O (clôture)

## Environnement

| Champ | Valeur |
|---|---|
| URL | `http://127.0.0.1:3001` |
| Profil | **Contact guest** (non authentifié) — pas de compte personnel |
| Unlock | Bouton « Unlock the app » (non contourné) |
| Isolation Playwright | `diagnostics/mafe-af3-1/run-browser-o.mjs` (contexte frais) |
| Date UI | 2026-12-10 |

## Correction du protocole (idempotence)

**Ancienne formulation (incorrecte)** : deux votes « Inutile ici » avant une seule sauvegarde.

**Contrat retenu** : une opportunité logique = une clé `logicalKey` (`utility:questionId:sessionDate`). Modifier puis rétablir un vote sur la **même** séance ne compte qu’**une** appréciation.

Les deux observations négatives indépendantes exigent **deux séances / deux dates métier** distinctes.

### Protocole multi-séances (référence)

| Séance | Date métier | Actions | Attendu |
|---|---|---|---|
| S1 | J | effort≥8 → exposition → vote Inutile (modify/restore OK) → Enregistrer → reload | 1× `votesUseless`, events persistés |
| S2 | J−1 (ou autre jour) | même besoin → 2ᵉ vote Inutile → Enregistrer | `votesUseless≥2`, état vers dormant |
| S3 | J′ habituel | effort élevé | pas de publication ; motif moteur `dormant_no_publication` |
| S4 | contexte nouveau (`new_exercise` / `equipment_changed`) | besoin pertinent | réactivation possible **sans** effacer `effort_need` dormant |

## Anomalie de persistance démontrée (corrigée)

### Cause

En session **guest** (`ephemeral: !isAuthenticated`), `saveToDB` sortait sans écrire IndexedDB (`if (ephemeral && !forcePersist) return`).

Conséquence observée (CDP, store `workouts` id=`main`) :

- UI affichait « Préférences feedback (1 désactivée) »
- Après fermeture / lecture IDB : **aucun** `sessionFeedbackMemory`, `sessionFeedbacks` vide
- Impossible de prouver reload / sommeil multi-séances sur guest avant correctif

### Correctifs code (AF3.1 clôture)

1. `saveSessionFeedback` → `saveToDB(newData, { forcePersist: true })`
2. `dataToSave` inclut explicitement `sessionFeedbackMemory`
3. Préférences explicites : `persistOnly` via `onSave` **sans fermer** le dialogue (`App.jsx` + `SessionFeedback.jsx`)

Fichiers : `src/hooks/useWorkoutData.js`, `src/App.jsx`, `src/components/SessionFeedback.jsx`.

Test ciblé ajouté : `workoutPersistedShape.test.js` (conservation `sessionFeedbackMemory`).

**Les 173 tests sessionFeedback n’ont pas été relancés en masse** (demande de clôture) ; seuls les tests de forme persistée / UI ciblés sont concernés par ce delta.

## Étapes réellement exécutées

### A. IDE browser (guest) — 2026-12-10

1. Unlock → Sport → Today
2. Ouverture Session feedback
3. Panneau préférences : « Aucune préférence explicite… » puis, après disable, « Préférences feedback (1 désactivée) »
4. Effort = 9 → question contextuelle + boutons Utile / Inutile ici
5. Cycle vote Inutile → Utile → Inutile (même opportunité)
6. Désactivation « Ne plus proposer automatiquement »
7. Capture initiale : `browser/feedback-prefs-panel.png`
8. Lecture IndexedDB **avant** correctif `forcePersist` : mémoire absente (preuve de l’anomalie)

### B. Playwright isolé — `run-browser-o.mjs`

Exécuté avec succès partiel :

- Unlock / Sport / Today / scroll → feedback ouvert
- Effort 9 → contextuel présent (séance 10 déc. et 9 déc.)
- Votes + tentative prefs
- **Limite** : wipe total IDB trop agressif / guest ephemeral → preuves IDB non concluantes avant correctif
- Preuves UI : `browser/o-02-feedback-open.png`, `o-03-session1-effort.png`, `o-04-session1-after-vote-pref.png`
- Journal : `browser/parcours-o-evidence.json`

### C. Non exécuté jusqu’au bout après correctif (HMR / Unlock)

Rejeu S1→S4 **avec** `forcePersist` + reload IDB non revalidé dans le même créneau (rechargement page → gate Unlock / home).

**Procédure restante (humaine ou agent, env synthétique)** :

1. Hard refresh pour charger le bundle corrigé
2. Unlock → guest ou compte `figv_*` synthétique
3. Enchaîner S1–S4 du tableau ci-dessus
4. Après chaque Enregistrer : vérifier `workouts.sessionFeedbackMemory` (CDP ou DevTools)
5. Après S3 : absence visuelle de `effort_demand_reason` + projection `dormant`
6. Prefs : disable → Fermer sans save réponses → rouvrir → panneau toujours peuplé

## Exposition observable

| Cas | Statut |
|---|---|
| Sélection ≠ exposition (moteur) | Vérifié (tests AF3.1) |
| IntersectionObserver UI | Déclaré (composant monté) |
| Preuve navigateur scroll / section repliée / hidden | Non vérifié E2E complet cette passe |
| Interaction directe comme preuve | Vérifié contrat code (vote → `direct_interaction`) |

## Préférences explicites

| Cas | Statut |
|---|---|
| Disable visible dans panneau | Vérifié UI |
| Persist sans Enregistrer réponses | **Corrigé** (`persistOnly` + `forcePersist`) — à revalider IDB après hard refresh |
| Respect hard_block vs signal fort | Vérifié moteur (tests) |
| Réactivation manuelle / clear | Vérifié code + tests |

## Verdict navigateur (clôture AF3.1)

| Item | Statut |
|---|---|
| Protocole O multi-séances documenté | Vérifié |
| Idempotence votes (logicalKey) | Vérifié (moteur + UI cycle) |
| Bug persistance guest/éphémère | Vérifié + corrigé |
| S1–S4 IDB après correctif | **Non vérifié** (rejeu post-HMR requis) |
| Export/import synthétique | Non vérifié |
| Données personnelles | Non modifiées (guest / pas de compte perso) |

## Commandes

```bash
# Pack synthétique (déjà produit)
node diagnostics/mafe-af3-1/generate-af31-pack.mjs

# Parcours Playwright (après hard refresh app)
node diagnostics/mafe-af3-1/run-browser-o.mjs

# Test ciblé persistance shape
npx vitest run src/services/workout/__tests__/workoutPersistedShape.test.js
```
