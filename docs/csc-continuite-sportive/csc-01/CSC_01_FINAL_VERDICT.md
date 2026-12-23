# CSC-0.1 — Verdict final

**Date :** 2026-12-23  
**Révision :** `796b55957289fe24da65132c52d36231582e5f39`  
**CSC-1 :** non démarré

---

## A. Verdict général

**GO conditionnel.**

CSC-0.1 n’est pas entièrement validé au sens du contrat §29 : plusieurs preuves DOM restent bloquées, et la baseline de performance est partielle.

| Sous-périmètre | Verdict |
|---|---|
| Archivage spec | GO |
| Préservation brute | GO conditionnel (copie à chaud) |
| Inventaire justifications | GO sur sources accessibles |
| Récupération | GO documentaire ; rien à restaurer |
| Baseline patrimoine | GO |
| Intégrité avant/après | GO sur compteurs |
| Runtime `cleanJustifications` / save simulé | GO unitaire + IDB isolée |
| Runtime UI persistance / cache / swap | NO-GO temporaire (bloqué) |
| Repos / historique programme | GO conditionnel (statique + copie réelle) |
| Architecture / contrats CSC-1 | GO documentaire |
| Autorisation d’implémenter CSC-1 | **non accordée** |

---

## B. Préservation des données

**Sources accessibles :** Chrome Default, origines localhost/127.0.0.1 listées, Local Storage, WorkoutTrackerDB.

**Sources sauvegardées :** copies fichiers sous `.local/csc-01/raw/` + dumps lecture seule.

**Sources inaccessibles :** exports hors navigateur, cloud, LevelDB déjà compacté, autres machines.

**Garanties :** pas de chargement React sur le profil réel ; `.local/` gitignoré ; pas de fusion ni normalisation.

**Limites :** copie à chaud ; dumps interprétés distincts des fichiers bruts.

---

## C. Justifications historiques

Sources accessibles localhost:3001 / backups LS / autres origines dumpées :

- visibles : **0**
- brutes : **0**
- filtrées : **0** observées (React réel non chargé)
- legacy : **0**
- récupérables : **0**
- conflits : **0**
- indéterminées : compactage historique / exports externes non inventoriés

---

## D. Causes des disparitions

| Cause | Statut |
|---|---|
| `cleanJustifications` / `createdAt` | confirmée statiquement ; reproduite en runtime unitaire ; non observée sur données réelles actuelles |
| `saveToDB` → `{}` si champ absent | confirmée statiquement ; reproduite en simulation d’écriture |
| `hasWorkoutContent` ignore justifs | confirmée statiquement ; reproduite unitairement |
| Swap supprime `repos` | confirmée statiquement ; reproduite en simulation SW-01 |
| Cache Récap sans justifs | confirmée statiquement ; reproduite unitairement (fingerprint) ; UI non observée |
| LS backup non relu au load | confirmée statiquement CSC-0 |
| Disparition après changement de code | hypothétique sur données réelles ; mécanisme compatible |
| Perte déjà survenue puis compactée | indéterminée |

---

## E. Intégrité du patrimoine

Avant : 138 séances, 39 334 reps, 0 justif, `lastSaved` 2026-12-23T20:58:00.462Z, empreinte `d94eb918aa7a3926f0e08bfda80bd815251748322c850477412283e25d6e2f40`.

Après : mêmes compteurs et même `lastSaved`.

---

## F. Résultats des tests

Voir `CSC_01_TEST_RESULTS.json`.

- prévus : 44
- exécutés : 39
- réussis : 39
- échoués : 0
- bloqués : 3
- non exécutés : 2

---

## G. Découvertes supplémentaires

- Patrimoine réel actuel : **0 justification**, alors que CSC-0 n’avait pas lu l’IDB.
- `localhost` ≠ `127.0.0.1` : patrimoines différents.
- Backups LS de quelques Ko, non équivalents à l’IDB.
- `workoutData_essential` sans `dayJustifications`.
- localhost:3002 : second petit patrimoine, justifications vides même dans le journal LevelDB.
- `programRevisionLog` absent sur les données réelles.
- 17 snapshots jour pour 138 séances.
- `createdAt` obligatoire dès l’introduction du système (nov. 2025).
- Profil isolé : verrouillage visible, stores workout non créés rapidement.
- `stripJustificationsSupersededByActivity` toujours mort en production.

---

## H. Architecture recommandée pour CSC-1

**Option C** : store dédié + projection `dayJustifications`.

Alternatives : A trop fragile ; B sans projection casse les consommateurs ; D trop large pour CSC-1.

Risques résiduels : double vérité temporaire ; migration ; preuves UI encore manquantes.

---

## I. Blocages et décisions nécessaires

- Autoriser CSC-1 ou non.
- Fournir d’éventuels exports / autres profils contenant d’anciennes justifications.
- Déverrouiller un profil de **test** pour les preuves DOM, sans recharger le profil réel tant que la conservation n’est pas revalidée.
- Trancher A1, A2, A5, A6 avant les phases concernées.

Action manuelle éventuelle, plus tard, **après** conservation :

1. Ne pas ouvrir le profil réel pour « voir si les justifications reviennent ».
2. Utiliser un profil Chrome de test distinct.
3. Déverrouiller l’app de test.
4. Vérifier dans IndexedDB de **ce** profil uniquement.

---

## J. Prochain lot

CSC-1, si autorisé : persistance non destructive, `hasWorkoutContent`, store/projection, invalidation cache, non-régression des empreintes séances.

Sous-phases : 1.0 gel, 1.1 load, 1.2 save, 1.3 store+projection, 1.4 cache, 1.5 non-régression.

Dépendances : autorisation humaine, baseline CSC-0.1, profil de test DOM.

Clôture : reload, `createdAt` manquant conservé, Récap invalidé, empreintes séances stables, aucune invention.

**Arrêt ici. Aucune implémentation.**
