# Atmosphere — R017 · Intégration verticale & Loading Studio

**Date :** 2026-12-12  
**Révision :** `R017`  
**Export :** `diagnostics/momentum-atmosphere/proof/r017_diagnostic_export.json`  
**Commit Git :** aucun  

**Méthode :** chaque verdict distingue *implémenté* / *test unitaire* / *observé Chromium* / *validé utilisateur*.  
Les 13 tests R016 sont conservés ; cette passe ajoute **+21** (total **34** verts sur les fichiers listés).

---

## Verdicts

| Porte | Verdict | Niveau de preuve |
|---|---|---|
| Programme actif | **GO partiel** | unit + source ContextDB |
| Actualisation E2E | **PARTIAL** | bus branché ; Chromium Sport→Atm ouvert |
| Réconciliation / PROG-04 | **GO partiel** | unit |
| Calendrier | **PARTIAL** | Garmin branché ; diff jour/jour ouvert |
| Widgets adaptatifs | **PARTIAL** | matrice layout unit 8/8 |
| Mutations repos réels | **GO partiel IDB isolé** | LocalWorkoutRepository + fake-indexeddb |
| Persistance | **GO partiel IDB isolé** | unit IDB |
| Équivalence XP | **NO-GO** | QuietQuest non branché au harness |
| Sécurité unlock | **GO partiel** | UNLOCK-18/19 unit + code |
| Performances 30 min | **NO-GO** | non exécuté |
| **A3 globale** | **NO-GO** | |
| Unlock Studio | **GO expérimental** | Chromium Studio |
| Loading Studio | **GO expérimental** | Chromium onglet Chargement |
| Préparation A4.3 | **GO prep** | AtmosphereSportHost |
| Intégration définitive | **NO-GO** | |

---

## A. Mutations — repositories réels isolés (MUT-01)

### Changement de méthode

Le host **Memory** est conservé pour les tests unitaires rapides.  
Il n’est **plus** présenté comme preuve de persistance produit.

### Frontière canonique

| Élément | Valeur |
|---|---|
| Module | `sportCanonicalMutations.js` |
| Repository | **`LocalWorkoutRepository`** (même API que Sport) |
| Scope | uniquement `atm-iso-*` (défaut `atm-iso-r017`) |
| Interdit | `main`, `admin`, scopes utilisateur |
| Invalidation | `publishSportInvalidation` |
| Flag | `?atmosphereMutateIdb=1` |

Ops couvertes (IDB) : coche, reps, poids, exceptionnel, GTG pass, journal XP local (sans QuietQuest), wipe isolé.

Tests : `sportCanonicalMutations.test.js` **3/3**.

### Host providers

`AtmosphereSportHost.jsx` monte sous Auth + AppLock.  
**Ne force jamais** `canMutate` sur le profil live via query string.  
Live reste `canMutate:false` / `allowPersist:false`.

### Non démontré cette passe (honnêtement ouvert)

- Parcours Chromium : Atmosphere → enregistrer → F5 → Sport Aujourd’hui / Calendrier / XP  
- Équivalence action Sport vs Atmosphere (MUT-03)  
- Double onglet / retry / révocation  
- Activation métier utilisateur personnel (volontairement non faite)

---

## B. Programme & calendrier

### PROG-04 — autofill clarifié

| État | Règle |
|---|---|
| Réalisation cochée | préservée |
| Édition manuelle | préservée |
| Autofill + prescription changée | **recalcul** (`autofill-recalculated`) |
| Autofill + prescription identique | conservé |
| Historique `saved`+`savedAt` | non réécrit |

### Calendrier

Entrées Garmin R016 conservées.  
Matrice layout unit : 1/2/3 mois × compact/étendu — cellPx ∈ [12, 36].  
Parité score/couleur jour par jour vs Sport : **ouverte**.  
Stats séries / kg / km / sommeil : **partielles** (steps/kcal présents).

---

## C. Déverrouillage — correctifs P0

### UNLOCK-18 — secours

**Cause R016 :** le bouton secours appelait `navigateToMomentumHome` directement → contournement potentiel du PIN.

**Correctif :** `beginCanonicalUnlock` — bouton principal, secours, clavier et swipe convergent.

| Situation | Action |
|---|---|
| Preview | `preview-ok` (pas de navigation sécurité) |
| Expérimental + code | `show-pin` → `unlockWithCode` |
| Expérimental sans code | `navigate-home` |
| Non authentifié | `require-auth` |

Preuve unit : emergency + code configuré → **`show-pin`**, pas navigate.

### UNLOCK-19 — aperçu ≠ réel

| Mode | Query / storage | App Lock | Navigation réelle |
|---|---|---|---|
| Preview | `atmosphereLockPreview=1` | non | non |
| Expérimental | `atmosphereExperimentalLock=1` ou localStorage | oui | oui |
| Off | — | non | non |

**Le preview n’active plus l’expérimental.**

### UNLOCK-20 — confidentialité lecture

Si `appLock.isLocked` : session / défis / GTG / data **rédigés** (`privacyRedacted`).  
Pas seulement masquage du bouton Enregistrer.

### UNLOCK-21 — navigation

Handoff `sessionStorage momentum.atmosphere.unlockHandoff` avant `location.replace('/')` (événement DOM ne survit pas au document).

### UNLOCK-22 — récupération

`LockForgotRecovery` monté dans le Lab ; lien **Code oublié** depuis le panneau PIN (sans passer par paramètres protégés).

### Matrice PIN4/6/alphanumérique Chromium isolée

**Non rejouée intégralement** cette passe (pas de compte PIN de test isolé créé ici). Modes préservés dans le code App Lock.

---

## D. Unlock Studio

Modèles U01–U09 conservés.  
Studio : onglet Déverrouillage.  
Checkbox renommée : **Mode expérimental réel (≠ aperçu)**.  
Captures multi-fonds / états hover : perfectionnement **ouvert**.

---

## E. Loading Studio (A4.2)

**Observé Chromium :** Scene Studio → **Chargement** — modèles L01–L07 visibles, progression honnête (couches immediate/interactive/media/sport).

| ID | Direction |
|---|---|
| L01 | Minimal Line |
| L02 | Editorial |
| L03 | Wallpaper Reveal |
| L04 | Ambient |
| L05 | Cinematic |
| L06 | Instant |
| L07 | Legacy |

- Pas de faux %  
- Pas de délai artificiel  
- Aperçu sans redémarrage  
- **Non branché** comme écran de boot production (préparation)

Mesures LOAD-07 (temps réels de disponibilité) : **ouvertes**.

---

## F. Performances & WebSocket

| Item | Statut |
|---|---|
| PERF-01 30 min | **Non exécuté** — risque résiduel documenté |
| Campagne WebSocket | **Ouverte** |

Blocage : priorité donnée aux correctifs sécurité unlock + IDB isolé + Loading Studio.  
Le runner reste à exécuter sur révision stable sans HMR.

---

## G. Registre (ajouts R017)

| ID | Statut |
|---|---|
| MUT-01 | harness IDB livré |
| MUT-02 | vertical Chromium **ouvert** |
| MUT-03 | **ouvert** |
| PROG-04 | règles livrées (unit) |
| UNLOCK-18 | corrigé (unit) |
| UNLOCK-19 | corrigé |
| UNLOCK-20 | rédaction branchée |
| UNLOCK-21 | handoff sessionStorage |
| UNLOCK-22 | LockForgotRecovery branché |
| LOAD-04/05/06 | livrés expérimental |
| LOAD-07 | ouvert |
| PERF-01 | ouvert |

Anciens IDs **préservés** (non clôturés par homonymie).

---

## H. Instructions utilisateur

```
# Lab
http://localhost:3001/?atmosphereLab=1

# Aperçu graphique uniquement (jamais PIN réel)
…&atmosphereLockPreview=1

# Expérimental réel (App Lock)
…&atmosphereExperimentalLock=1

# Mutations Memory (unit-like)
…&atmosphereMutateIsolated=1

# Mutations IndexedDB isolées (scope atm-iso-r017 uniquement)
…&atmosphereMutateIdb=1
```

- Unlock Studio → **Déverrouillage**  
- Loading Studio → **Chargement**  
- Secours → **même parcours** que le bouton principal  
- Retour ancien écran → retirer flags + `localStorage.removeItem('momentum.atmosphere.experimentalLock')`

**Ne pas** tester avec le PIN personnel ni écrire sur le scope `main`.

---

## Principe directeur — état R017

Des **parcours verticaux ont progressé** (IDB isolé, secours sécurisé, Loading Studio observé).  
Atmosphere n’est **pas** encore la surface métier complète : A3 reste ouverte, l’intégration A4.3 n’est pas activée, XP/E2E Chromium/PERF restent à démontrer sur profil isolé.
