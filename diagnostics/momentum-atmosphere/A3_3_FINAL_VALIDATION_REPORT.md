# Atmosphere — A3.3 Final Validation Report

**Date :** 2026-12-12  
**Révision :** `a3.3-context-align`  
**Export :** `diagnostics/momentum-atmosphere/proof/a3_3_final_diagnostic_export.json`  
**Commit Git :** aucun  
**A4 :** NO-GO (interdit)

## Verdicts de portes

| Porte | Verdict | Note |
|---|---|---|
| Contexte métier / `no_workout_row` | **GO (Cursor localhost)** | Divergence origin + identité corrigées ; confirmation Chrome utilisateur restante |
| Calendrier fidèle Sport | **PARTIAL** | Canonique 1–7 + oct/nov/déc réels ; stats complètes / détail jour incomplets |
| États fiables | **GO partiel** | DATA-06 corrigé ; contrat d’états introduit |
| Mutations métier | **NO-GO** | `canMutate` / `allowPersist` toujours false |
| Équivalence écriture | **NO-GO** | bloquée par mutations |
| App Lock | **NO-GO A3** | Lab hors shell ; non rejoué (A4) |
| Sécurité WS complète | **PARTIAL** | 4 tests A3.2 conservés ; campagne négative incomplète |
| Résilience | **PARTIAL** | crash null + boundaries ; pochette / paroles ouverts |
| Perf 30 min | **NO-GO** | runner non exécuté |
| **A3 globale** | **NO-GO** | mutations + perf + parité calendrier complète bloquantes |
| **A4** | **NO-GO** | — |

---

## A. Contexte métier

### Cause exacte de `no_workout_row` / divergence

1. **Premier point de divergence : l’origin.**  
   Sport : `http://localhost:3001` — Atmosphere Lab : `http://127.0.0.1:3001`.  
   IndexedDB est isolé → deux bases `WorkoutTrackerDB` distinctes.

2. **Second point : l’identité.**  
   Sport résout `storageKey` via Auth (`admin → main`).  
   Atmosphere choisissait un scope par richesse (`pickBestScope`) sans `AuthProvider`.

### Preuve comparative (Cursor Chromium)

| | Sport | Atmosphere (après correctif) |
|---|---|---|
| Origin | `http://localhost:3001` | `http://localhost:3001` |
| Scope | `main` | `main` (Auth admin) |
| checkedTrue | **882** | **882** |
| dayCount | **125** | **125** |
| firstDay | 2026-01-05 | 2026-01-05 |
| lastDay | 2026-12-08 | 2026-12-08 |

UI Atmosphere (même origin) : **Octobre 16 / Novembre 20 / Décembre 6** séances ; Aujourd’hui **Cycle 3+1 · 0/6**.

### Correctifs

- Redirect `127.0.0.1` → `localhost` pour `?atmosphereLab=1` (`src/main.jsx`, `atmosphereOrigin.js`). Opt-out : `atmosphereOrigin=keep`.
- `AuthProvider` autour du Lab.
- `resolveWorkoutScopeKey` aligné sur `WorkoutContext` (plus de sélection « plus riche »).
- Diagnostic `window.__ATM_EXPORT_SPORT_DIAG__`.

### Limites

- Validation Chrome utilisateur à refaire sur **localhost**.
- Aucune copie de base entre origins.

---

## B. Calendrier

- Source : bundle canonique `main` (localhost).
- Échelle scorebook **1–7** via `calendarSportScorebookBackground`.
- Périodes 1/2/3 mois + navigation.
- Un seul **Réessayer** en erreur (CAL-12) ; libellés Sport/Stats (CAL-13 partiel).
- Stats mensuelles complètes (kg, pas, sommeil, km) : **ouvert (CAL-10)**.
- Parité pixel-perfect vs page Sport année : **non close**.

---

## C. Aujourd’hui / Défis / GTG

- Lecture canonique OK (séance Cycle 3+1 observée).
- **DATA-06** : si source indisponible → message d’accès, pas « Aucune séance prévue ».
- Mutations / XP / persistance : **NO-GO** (`canMutate:false`, `allowPersist:false`).
- Harness isolé livré : `sportMutationGateway.js` + 3 tests Memory (coche refusée / persistée / brouillon) — **aucune écriture profil**.

---

## D. Musique

- Playback Clock `a2c-runtime-clock-v2` conservé.
- Null-safe player conservé.
- MEDIA-08 (pochette dominante vide) et LYRICS-01 (non synchronisé) : **ouverts**.

---

## E. Ergonomie

- `emptyPolicy`: `keep` | `compact` | `hide` sur calendrier / session.
- Bannière de contexte métier si source indisponible.
- Pas de double Réessayer en état normal d’erreur.

---

## F. Sécurité

- App Lock / Welcome Gate non contournés pour résoudre les données.
- Campagne WS négative complète et rejeu App Lock : **non terminés**.

---

## G. Performances

- Scénario 30 min : **non exécuté** (réserve A1).

---

## H. Registre permanent (ajouts A3.3)

| ID | Statut | Périmètre |
|---|---|---|
| DATA-03 | Corrigé (Cursor localhost) | Confirmer Chrome utilisateur |
| DATA-04 | Corrigé | Auth-identity-scope |
| DATA-05 | Documenté | Profil 127 ≠ localhost |
| DATA-06 | Corrigé | Session widget |
| EMPTY-01/02 | Partiel | compact / hide |
| CAL-12 | Corrigé | un Réessayer |
| CAL-13 | Partiel | wrap + libellés |
| MEDIA-08 | Ouvert | — |
| LYRICS-01 | Investigation | — |

CAL-06 / DATA-01 : **non** déclarés preuves universelles hors périmètre Cursor.

---

## I. Instructions utilisateur (courtes)

1. Ouvrir **`http://localhost:3001/?atmosphereLab=1`** (éviter `127.0.0.1`).
2. Vérifier badge calendrier **CANONIQUE · main** (ou ton scope Auth).
3. Atmosphere — console : `await window.__ATM_EXPORT_SPORT_DIAG__()`.
4. Sport — coller `diagnostics/momentum-atmosphere/proof/sport_atmosphere_diag_snippet.js`.
5. Comparer `origin` + `coverage` (checkedTrue / dayCount / firstDay / lastDay).
6. Scene Studio → ajouter Calendrier / Aujourd’hui si absents de la scène.

---

## Cartographie comparative (extrait)

| Propriété | Sport | Atmosphere (fixé) |
|---|---|---|
| Origin | localhost:3001 | localhost:3001 (redirect depuis 127) |
| Providers | Auth + Workout | Auth (Lab) + gateway lecture |
| Identité | Auth session | même Auth session (origin) |
| Repository | LocalWorkoutRepository | LocalWorkoutRepository |
| Base / store | WorkoutTrackerDB / workouts | idem |
| Scope | storageKey Auth | resolveWorkoutScopeKey |
| Stratégie | identité | identité (plus de pickBestScope) |
| Résultat | 882 / 125 j | 882 / 125 j |

---

## Suite pour clôturer A3 (sans A3.4)

1. Mutations isolées (Memory/repo test) puis activation session autorisée.  
2. Stats calendrier + consultation jour + captures Sport/Atmosphere.  
3. Campagne WS + App Lock.  
4. Runner perf 30 min.  
5. MEDIA-08 / LYRICS-01 / EMPTY finalisation.

**A3 reste ouverte. NO-GO A4.**
