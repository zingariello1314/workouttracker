# Audit `forcePersist` — AF3 validation finale

**Révision code :** correctifs AF3.1 + branche `persistOnly` sans toucher `sessionFeedbacks`.

## Pourquoi `ephemeral` existe

Dans `WorkoutContext` :

```js
ephemeral: authLoading || !isAuthenticated
storageKey: admin → 'main' | user → `user-${id}` | guest → 'anonymous'
```

But : tant que l’utilisateur n’est pas authentifié, **pas de lecture/écriture IndexedDB** des workouts — évite de polluer ou de fusionner avec un profil réel pendant l’écran d’auth / guest.

`saveToDB` :

```js
if (ephemeral && !forcePersist) return; // skip IDB
```

Cloud sync reste conditionné par `!ephemeral` (inchangé).

## Portée réelle de `forcePersist: true`

| Aspect | Détail |
|---|---|
| Appelants | **Uniquement** `saveSessionFeedback` (et chemins existants `flushPendingSaveNow({ forcePersist })` hors delta AF3) |
| Pas global | `updateData` / autosave séance restent soumis à `ephemeral` |
| Payload écrit | Agrégat projeté (`projectPersistedWorkout`) pour la **clé courante** |
| Guest | Écrit `anonymous` — **pas** `main` ni `user-*` |
| Auth | Écrit `user-{id}` (ou `main` si admin) |
| Sync cloud | Toujours `if (!ephemeral && … cloud)` — guest forcePersist **n’envoie pas** au cloud |

## Risques examinés

| Risque | Évaluation |
|---|---|
| Écrasement `main` personnel depuis guest | **Non** — clé `anonymous` |
| Contamination cross-user | **Non** — clé scopée |
| Fusion involontaire cloud | **Non** — sync gated `!ephemeral` |
| Contournement trop large | **Non** — exception localisée à `saveSessionFeedback` ; ephemeral global intact |
| Guest reload | **Limite** : `loadFromDB` reste skip si ephemeral → la preuve reload complète exige un profil **authentifié** synthétique |
| Feedback vide via prefs | **Corrigé** : `persistOnly` ne touche plus `sessionFeedbacks[date]` |
| Sync cloud après auth | **Risque confirmé en E2E** : écriture locale OK, puis reload peut laisser `sessionFeedbackMemory: null` (voir `idb-05-s1-after-reload.json`) — piste : `pickNewerWorkoutRawForLoad` / merge cloud gagnant |

## Verdict audit

`forcePersist` dans `saveSessionFeedback` est une **exception légitime et ciblée**, pas une désactivation globale d’ephemeral.

Cela ne suffit pas au GO persistance AF3 tant que le reload auth+cloud n’conserve pas la mémoire écrite.
