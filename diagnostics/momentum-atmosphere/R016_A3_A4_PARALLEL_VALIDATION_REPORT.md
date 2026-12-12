# Atmosphere — R016 · Finalisation A3 & préparation A4 parallèle

**Date :** 2026-12-12  
**Révision :** `R016`  
**Export :** `diagnostics/momentum-atmosphere/proof/r016_diagnostic_export.json`  
**Commit Git :** aucun  
**Activation production A4 :** **NO-GO** (préparation expérimentale uniquement)

---

## Verdicts

| Porte | Verdict |
|---|---|
| Programme | **GO partiel** — ContextDB + reconcile PROG-03 |
| Actualisation | **PARTIAL** — bus branché ; E2E Sport↔Atmosphere non rejoué intégralement |
| Calendrier | **PARTIAL** — `composite01` + entrées Garmin branchées ; parité jour/jour ouverte |
| Layout | **PARTIAL** — mesure 0 overlap conservée ; matrice multi-scénarios ouverte |
| Mutations | **PARTIAL isolé** — ops Memory élargies ; live `canMutate:false` |
| Persistance live | **NO-GO** |
| Sécurité | **PARTIAL A4 prep** — App Lock réutilisé ; pas de 2ᵉ PIN |
| Performances 30 min | **NO-GO** — non exécuté |
| **A3 globale** | **NO-GO** |
| Audit A4 | **GO audit** |
| Unlock Studio | **GO expérimental** |
| Prototype verrouillage | **GO expérimental** |
| Équivalence historique | **PARTIAL** |
| Intégration définitive | **NO-GO** |

---

## A. A3 — Programme, calendrier, mutations

### Programme actif & actualisation

**Acquis préservés**

- Source : `WorkoutTrackerContextDB` / `context:{scope}`
- `buildTodaySessionFromActiveProgram` (pas de fallback Cycle 3+1 silencieux)
- Bus `sportInvalidationBus` + publish depuis `persistProgramsPartial`

**PROG-03 — réconciliation**

Fonction `reconcileSessionPrescriptions` :

| Couche | Comportement |
|---|---|
| Prescription | Mise à jour depuis le programme actif |
| Autofill | Conservé si non touché |
| Brouillon / modifié | Sets, charges, coches manuelles préservés |
| Historique `saved` + `savedAt` | Métadonnées programme rafraîchies, réalisation non écrasée |

Tests : `sportProgramResolve.reconcile.test.js` **2/2**.

**Réserve** : scénario E2E complet (modifier Sport → Observer Atmosphere sans reload) encore ouvert.

### Calendrier — couleurs & Garmin

`buildSportCalendarMonths` alimente désormais `computeCalendarDayVisualContext` avec :

- `steps` / `stepsRefMedian`
- `activeKcal` / `kcalRefMedian`
- `intensityMinutesTotal`
- `garminData` passé à `buildCalendarDayAllStripes`

Chargement : `loadAtmosphereSportBundle` → cache Garmin ou `loadAllData(true)`.

Stats mois enrichies : `sessions`, `totalReps`, `activeDays`, `steps`, `activeKcal`.

**Réserve CAL-14** : comparaison score brut / niveau / couleur jour par jour vs Sport non re-mesurée cette passe ; si Garmin vide → comportement force-only inchangé.

### Mutations (P0)

| Environnement | canMutate | allowPersist |
|---|---|---|
| Bundle live | `false` | `false` |
| Host isolé (`atmosphereMutateIsolated=1`) | `true` | `true` (Memory `test-isolated`) |

Ops isolées : coche, reps, poids, durée, exceptionnel, draft save/restore, GTG pass, défi manuel, session+XP (dédup).

Tests : `sportMutationGateway.test.js` **5/5**.

**Aucune écriture profil personnel.** Les flags live ne sont pas forcés à `true`.

---

## B. Audit du verrouillage (P0)

Cartographie code : `src/dev/atmosphereLab/unlock/unlockSecurityBridge.js`.

| Fonction | Implémentation actuelle | Point Atmosphere | Règle préservée |
|---|---|---|---|
| Welcome Gate | `HomePage.onUnlockHomeWelcome` + `useWelcomeGateSignals` | Mode A / `navigateToMomentumHome` | Event `momentum:home-unlocked` → **accueil `/`** |
| App Lock UI | `AppLockGate` → `LockScreen` | Prototype expérimental (flag) | Remplacement prod **interdit** tant que NO-GO |
| Vérification | `unlockWithCode` + hash/salt IndexedDB | `UnlockPinPanel` → `unlockWithCode` | **UNLOCK-01** — un seul système |
| Stockage | `appLockStorage` | Scrub dans `unlockAppearanceStore` | Jamais dans scènes |
| Modes | `disabled` / `pin4` / `pin6` / `alphanumeric` | Lecture `record.mode` | UNLOCK-03 / 04 |
| Lockout | `failedAttempts` / `lockoutUntil` | Affichage + refus | Historique |
| Idle / background | `idleMinutes` / `lockOnBackground` | Lien AppLockSettings | Pas de double config |
| Récupération | `LockForgotRecovery` | Lien paramètres | UNLOCK-05 |
| Auth compte | `AuthProvider` | Mode C `/?returnAtmosphere=1` | PIN ≠ auth |
| Accès secours | Bouton LockScreen toujours visible | Chrome `Déverrouiller (secours)` | **UNLOCK-09** |

Subtilités inventoriées : recovery e-mail + mot de passe compte, privacyLock host, events `app-locked` / `app-unlocked`, wallpapers lock-only, pas de lock au cold start (lock après action / idle / background selon réglages).

---

## C. Unlock Studio

Accessible : **Scene Studio → onglet Déverrouillage**.

### Modèles livrés

| ID | Nom |
|---|---|
| U01 | Minimal Outline |
| U02 | Glass Pill |
| U03 | Solid Editorial |
| U04 | Circular Lock |
| U05 | Typography Only |
| U06 | Immersive Chevron |
| U07 | Compact Icon |
| U08 | Ambient Glow |
| U09 | Custom |

Propriétés : texte, icône, typo, surface, opacité, flou, rayon, lueur, visibilité, interaction clic/swipe, animations, transitions T01–T06, présentations PIN (minimal / glass / keypad / centered / fullscreen).

Widget scène : `unlockButton` (drag/resize Scene Studio).

Aperçus : `previewOnly` — **ne déverrouille jamais** l’app ; code démo isolé si panneau ouvert.

---

## D. Prototype expérimental

**Activation réversible**

- Query : `atmosphereLockPreview=1` ou `atmosphereExperimentalLock=1`
- ou `localStorage momentum.atmosphere.experimentalLock=1`

Sans flag : bouton en aperçu (pas de navigation forcée via widget ; secours chrome reste disponible pour quitter vers `/`).

| Parcours | Comportement |
|---|---|
| Sans code | Clic → transition → `/` + `momentum:home-unlocked` |
| Avec code | Clic → PIN → `unlockWithCode` → succès → `/` |
| Erreur | Reste verrouillé / message / lockout App Lock |
| Non authentifié | Redirect connexion |
| Secours | Chrome → accueil |

`AppLockProvider` monte dans le Lab — **réutilisation**, pas duplication.

---

## E. Sécurité

- Pas de second store de PIN
- Apparence scrubbe `code` / `hash` / `salt` / `pin` (tests verts)
- Aperçu ≠ déverrouillage réel
- Mutations métier live toujours refusées hors host isolé
- Pas de test PIN sur compte personnel cette passe

---

## F. Performances

Runner 30 minutes : **non exécuté** (PERF-01 ouvert).  
Campagne WebSocket restante : ouverte.  
Risque résiduel documenté — non reporté sans cause : capacité parallèle concentrée sur Unlock + reconcile + Garmin inputs + mutations isolées.

---

## G. Preuves visuelles (procédure)

Lab : `http://localhost:3001/?atmosphereLab=1&atmosphereLockPreview=1`

1. Ancien LockScreen : Momentum normal → verrouiller via UI historique  
2. Atmosphere expérimental : Lab + flag preview  
3. Variantes bouton : Unlock Studio → modèles U01–U09  
4. Unlock Studio : onglet Déverrouillage  
5. Typo / surfaces : onglets Apparence / Typo  
6. Position : drag widget Déverrouiller  
7. Mode sans code : compte sans App Lock configuré  
8. Interface code : compte avec PIN **de test isolé** uniquement  
9. Secours : bouton chrome  
10. Retour ancien écran : retirer le flag / localStorage  
11. Calendrier 1/2/3 mois : widget Calendrier  
12. Aujourd’hui : widget Séance  

**Ne jamais capturer un véritable code personnel.**

---

## H. Registre permanent (ajouts R016)

| ID | Statut | Note |
|---|---|---|
| UNLOCK-01…17 | voir export JSON | Prep A4 |
| LOAD-01…03 | open | A4.2 |
| PROG-03 | reconcile livré | E2E ouvert |
| CAL-14 | garmin branché partiel | Diff Sport ouvert |
| SPORT-05 | open | Mutations live |
| PERF-01 | open | 30 min |

Identifiants A0–A3 précédents **préservés**.

---

## I. Instructions utilisateur (court)

1. Ouvrir **localhost** (pas 127.0.0.1) :  
   `http://localhost:3001/?atmosphereLab=1`
2. **A4 preview** : ajouter `&atmosphereLockPreview=1`
3. Scene Studio → **Déverrouillage** pour Unlock Studio  
4. Éléments → **Déverrouiller** pour placer le bouton  
5. Mutations Memory seules : `&atmosphereMutateIsolated=1`  
6. Secours permanent : barre chrome → **Déverrouiller (secours)**  
7. Désactiver A4 : retirer le query param et `localStorage.removeItem('momentum.atmosphere.experimentalLock')`

Distinguer :

- **Aperçu** (Studio / `previewOnly`)  
- **Host isolé** (Memory)  
- **Opérations live** (encore gated)

---

## Principe final (état)

Atmosphere **peut** devenir le nouvel écran de verrouillage : l’architecture expérimentale réutilise App Lock, atterrit sur l’accueil, offre Unlock Studio et un accès de secours.

**A3 reste ouverte.**  
**A4 n’est pas intégrée en production.**  
Décision explicite requise avant remplacement de `LockScreen`.
