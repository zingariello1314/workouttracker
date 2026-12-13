# Atmosphere — R018 · Legacy, runtime & préparation recette

**Date :** 2026-12-12  
**Révision :** `R018`  
**Export :** `diagnostics/momentum-atmosphere/proof/r018_diagnostic_export.json`  
**Commit Git :** aucun (non autorisé)

**Méthode :** chaque verdict distingue *implémenté* / *test unitaire* / *observé Chromium* / *validé utilisateur*.  
Aucun GO global. Les acquis R016/R017 sont conservés.

---

## Verdicts

| Porte | Verdict | Niveau de preuve |
|---|---|---|
| Programme | **GO partiel** | unit PROG-04 + source ContextDB |
| Actualisation | **PARTIAL** | bus ; E2E Sport→Atm sans F5 ouvert |
| Calendrier | **PARTIAL** | 3 mois canoniques Chromium ; parité score jour/jour ouverte |
| Widgets | **PARTIAL** | contrats VARIANT_SIZING + câblage ; matrice DOM Chromium ouverte |
| Mutations Chromium | **NO-GO** | IDB isolé unit ≠ profil Chromium réel |
| Persistance | **GO partiel IDB isolé** | LocalWorkoutRepository + fake-indexeddb |
| QuietQuest | **PARTIAL** | pont isolé `atm-iso-xp-*` ; équivalence live ouverte |
| **A3 globale** | **NO-GO** | |
| Unlock Studio | **GO expérimental** | U01–U10 Chromium |
| Momentum Legacy U10 | **GO expérimental réutilisation** | composant historique extrait + Studio |
| Équivalence historique | **PARTIAL** | réutilisation code ; comparaison visuelle originale non capturée |
| Sécurité | **GO partiel** | UNLOCK-29 unit ; UNLOCK-30 matrice PIN ouverte |
| Loading Studio | **GO expérimental** | L01–L07 |
| Chargement réel | **PARTIAL** | signaux Lab + métriques ; host boot expérimental non défaut |
| Transitions | **PARTIAL** | T01–T06 déclarés |
| Préparation A4.3 | **GO prep** | AtmosphereSportHost |
| Performances | **NO-GO** | PERF-01 30 min non exécuté |
| Intégration définitive | **NO-GO** | |

---

## A. Momentum Legacy (U10)

### Composants historiques identifiés

| Rôle | Module | Usage |
|---|---|---|
| Bouton Welcome Gate | `MomentumLegacyUnlockButton.jsx` | U10 + chargement historique |
| Panneau code App Lock | `AppLockCodePanel.jsx` | PIN présentation `legacy` + LockScreen |
| Écran verrouillé | `LockScreen.jsx` | consomme `AppLockCodePanel` |
| Sécurité | `AppLockContext` / `beginCanonicalUnlock` | unique pour U01–U10 |

**Extraction minimale :** les deux modules partagés ont été sortis pour éviter la duplication. Aucune seconde implémentation du bouton ni du keypad.

### Paramètres indépendants (UNLOCK-28)

| Paramètre | Options |
|---|---|
| A — Écran | Atmosphere / historique Momentum |
| B — Bouton | U01…U10 |
| C — Code | legacy / minimal / glass / keypad / centered / fullscreen |

Le choix d’apparence **ne modifie pas** le mode de protection.

### Combinaisons

1. Atmosphere + U10 + panneau legacy — **implémenté**  
2. Atmosphere + bouton moderne + panneau legacy — **implémenté** (`pinPresentation: legacy`)  
3. Atmosphere + bouton moderne + Glass — **implémenté**  
4. U10 sans code → `navigate-home` via parcours canonique — **unit + code**  
5. Écran historique complet — **option A `historical`** (repli intégration)

### Sécurité commune

Tous les modèles convergent vers `beginCanonicalUnlock` / `completeCanonicalUnlockWithCode`.  
U10 ne désactive pas App Lock, n’ignore pas un code, ne crée pas de second store, ne contourne pas le lockout.

Destination : **accueil Momentum** (`executeAuthorizedExit` → handoff navigation).

### Preuve Chromium

- Unlock Studio : modèles U01–U10 visibles ; **U10 sélectionné**.  
- Aperçu U10 mesuré : **381×56 px**, label « Déverrouiller », `data-model=U10`.  
- Capture : `proof/r018_u10_unlock_studio.png`  
- Comparaison pixel-perfect vs Welcome Gate original : **non capturée cette passe** (réserve équivalence visuelle).

### Correctif bloquant Lab

| ID | Observation | Cause | Correctif | Statut |
|---|---|---|---|---|
| LOAD-TDZ-01 | Lab root vide (écran noir) | `useEffect` métriques référençait `bridgeStatus` / `sportBundle` / `selected` avant déclaration (TDZ) | effet déplacé après les déclarations dans `AtmosphereLabRoot.jsx` | **corrigé, observé Chromium** |

---

## B. Mutations

### Environnement

| Couche | État |
|---|---|
| Memory harness | unit uniquement |
| LocalWorkoutRepository + `atm-iso-*` | unit (fake-indexeddb) |
| Profil Chromium isolé + providers réels | **ouvert (MUT-04)** |
| Profil personnel | **jamais écrit** ; `canMutate`/`allowPersist` live = false |

### Opérations canoniques

`sportCanonicalMutations.js` s’appuie sur `LocalWorkoutRepository` + `publishSportInvalidation`.  
Cela **ne prouve pas** encore l’équivalence complète avec les commandes métier Sport (transactions / effets / UI Sport après F5).

### QuietQuest (MUT-05)

- Pont : `quietQuestXpBridge.js` → `QuietQuestDB` pour `userId` préfixé `atm-iso-xp-*` uniquement.  
- Déduplication par `(userId, dateStr, sourceKey)`.  
- **Pas** de second registre souverain.  
- Moteur live `useQuietQuestEngine` **non monté** dans le chemin Lab → équivalence Sport↔Atmosphere **ouverte**.

### Défis / GTG

Ops isolées présentes dans le harness ; validation Chromium après reload dans modules historiques : **ouverte**.

### Activation

Aucune activation forcée. Frontière : session autorisée + décision utilisateur. Porte non reportée uniquement sur « nouveau harness ».

---

## C. Programme, calendrier, widgets

### Programme / actualisation

PROG-04 unit conservé.  
Parcours navigateur Sport → Programme → Enregistrement → Aujourd’hui → Atmosphere **sans F5** : **ouvert**.

### Calendrier

- Observé Chromium : 3 mois, badge **CANONIQUE · main**, 42 séances, légende 1–7.  
- Capture : `proof/r018_lab_calendar_session.png`  
- Parité score/couleur/justifications jour par jour vs Sport : **ouverte**.  
- Stats restantes (kg, km, sommeil moyen, etc.) : **partielles**.

### Consultation journée (§18)

Nouveau panneau `AtmosphereDayConsultPanel.jsx` branché sur clic jour calendrier : résumé, exercices, défis, GTG distinct, notes/XP si présents — **sans IDs techniques** dans l’UI.

### Widgets §20 (complément prompt)

| Famille | Contrats VARIANT_SIZING | Câblage densité |
|---|---|---|
| Lecteur | cover/minimal/floating/compact/vertical | `MediaPlayer` → `resolveAdaptiveLayout` |
| Session | compact/extended | `AtmosphereSessionWidget` |
| Défis / GTG | compact / extended | widgets sport |
| Unlock U10 | legacy-intrinsic min 44px | contrat |
| Calendrier | heatmap | layout existant + day consult |
| Paroles / horloge / date / Cover Flow | contrats | adaptation DOM complète **ouverte** |

Interdits respectés côté contrats : pas de `scale` widget entier comme seule stratégie, pas de drop silencieux déclaré.

Matrice dimensionnelle Chromium (chevauchements, cellules 4/5/6 semaines, zoom) : **ouverte**.

---

## D. Sécurité

### UNLOCK-29 — handoff

Clé : `momentum.atmosphere.unlockHandoff`  
Contenu : `{ v, kind:'navigation-context', isAuthorization:false, at, reason, destination }`  
Consommation : lecture + suppression ; expire **15 s** ; refuse `isAuthorization:true` / kind incohérent.  
**Ne constitue jamais une autorisation.** Tests unitaires handoff verts.

### UNLOCK-30

Matrice PIN4/PIN6/alphanumérique / lockout / récupération / U10 en Chromium isolé : **non exécutée** cette passe (pas de code personnel demandé).

### Confidentialité

`AtmosphereSportHost` : `allowSensitiveRead` faux si App Lock verrouillé.  
Audit exhaustif caches/abonnements/réponses tardives : **réserve**.

### WebSocket

Campagne expiration/origin/consent/kill-switch : **ouverte**.

---

## E. Chargement

- L01–L07 conservés.  
- LOAD-09 : `evaluateLoadingProgressFromLab` + `window.__ATM_LOADING_METRICS__`  
  Échantillon Chromium : firstUseful ≈ 50 ms, shellReady ≈ 792 ms, layers ready.  
- Chargement historique L07 / composant réel : **partiel**.  
- Remplacement du boot produit : **non** (réversible / non défaut).

---

## F. Performances

PERF-01 (30 min, build stable sans HMR) : **non exécuté**.  
Ne pas interpréter les métriques Lab courtes comme stabilité prolongée.

---

## G. Preuves visuelles

| Preuve | Fichier / statut |
|---|---|
| U10 dans Unlock Studio | `proof/r018_u10_unlock_studio.png` |
| Calendrier + Aujourd’hui Lab | `proof/r018_lab_calendar_session.png` |
| Module historique original seul | non capturé |
| Bouton moderne + panneau legacy | implémenté ; capture dédiée ouverte |
| Mode sans code / PIN isolé | unit ; Chromium isolé ouvert |
| Enregistrement réel → Sport / QuietQuest | **non démontré** |

---

## H. Registre permanent (ajouts R018)

| ID | Priorité | Observation | Cause | Correctif / état | Preuve | Statut |
|---|---|---|---|---|---|---|
| UNLOCK-25 | P1 | U10 requis | — | modèle + Studio | Chromium Studio | **implémenté expérimental** |
| UNLOCK-26 | P1 | pas d’imitation | — | extract `MomentumLegacyUnlockButton` | code | **implémenté** |
| UNLOCK-27 | P1 | panneau code historique | — | `AppLockCodePanel` | code | **implémenté** |
| UNLOCK-28 | P1 | params A/B/C | — | Unlock Studio | Chromium | **implémenté** |
| UNLOCK-29 | P0 | handoff ≠ auth | — | `unlockHandoff.js` | unit | **GO partiel** |
| UNLOCK-30 | P0 | matrice PIN Chromium | non exécuté | — | — | **ouvert** |
| MUT-04 | P0 | persistance Chromium | fake-idb ≠ profil | — | — | **ouvert** |
| MUT-05 | P0 | QuietQuest réel | bridge isolé seulement | pont partiel | unit | **partiel** |
| MUT-06 | P0 | isolation stores annexes | audit incomplet | — | — | **ouvert** |
| LOAD-08 | P1 | loading Legacy | — | L07 + bouton legacy | partiel | **partiel** |
| LOAD-09 | P1 | signaux réels | TDZ bloquait Lab | fix + métriques | Chromium | **partiel** |
| LOAD-TDZ-01 | P0 | Lab noir | TDZ useEffect | déplacement effet | Chromium | **corrigé** |

Anciens IDs R016/R017 : **conservés** (voir R017).

---

## I. Instructions utilisateur (courtes)

### Aperçu (sans sécurité réelle)

`http://localhost:3001/?atmosphereLab=1&atmosphereLockPreview=1`  
→ Scene Studio → **Déverrouillage** → U10 / params A & C.  
Le PIN de démo n’est jamais le code personnel.

### Expérimental (App Lock canonique)

`http://localhost:3001/?atmosphereLab=1&atmosphereExperimentalLock=1`  
Ne pas utiliser le code personnel pour des captures partagées.

### Mutations isolées (IDB scope `atm-iso-*`)

`http://localhost:3001/?atmosphereLab=1&atmosphereMutateIdb=1`  
N’autorise **pas** l’écriture du profil personnel.

### Export diagnostic lecture seule (si besoin)

L’utilisateur lance lui-même un export navigateur si nécessaire ; aucun nouvel export personnel n’est exigé ici.

---

## Roadmap (rappel)

- **A3** : reste **NO-GO** jusqu’à MUT-04 + QuietQuest live + E2E programme + parité calendrier.  
- **A4.1** : U10 livré expérimentalement.  
- **A4.2** : Loading signaux partiels.  
- **A4.3 / A4.4** : non franchis ; pas de remplacement Welcome/LockScreen produit par défaut.

---

*Fin du rapport R018.*
