# Dictionnaire — traces, claims et exports

**Révision :** `3e8cf38f`  
**Objectif :** permettre à ChatGPT de lire les artefacts joints sans confondre observation, décision et reconstruction.

---

## 1. Objets et liens

```
Discovery (kind, title, body, metrics, weights)
  → claimFromDiscovery → Claim (assertions, proof, limitations, status)
  → wrap/applyP6 → Row (p6Disposition, marginal, hierarchyLink, pipeline context)
  → insightsFromP6 → Card publiée (short/medium/long | reserve)
  → export/audit → cardRegistry / claimRegistry / period dossier
```

| Identifiant | Producteur | Signification |
|---|---|---|
| `kind` | producteurs | Type de découverte |
| `occurrenceId` / stamp | `discoveryIdentity.js` | Occurrence stable |
| `phenomenonId` | claim layer | Phénomène (peut regrouper) |
| `assertionClaimKey` | `claimAssertionIdentity.js` | Clé d’assertion scopée période/fenêtre/pop |
| `publicationId` / stable id | P6 | Identité publication |
| `collapsedInto` | sélection/revue | Fusion / parent |
| `p6Disposition` | P6/sélection | Rôle éditorial |

---

## 2. Claim — champs utiles

| Champ | Sens | Piège |
|---|---|---|
| `assertions[].operator` | present / increase / threshold_crossed / documentary_present / … | `present` + value 0 historiquement = bug null |
| `assertions[].value` / `referenceValue` | Mesure / référence | `null` ≠ 0 |
| `assertions[].unit` | km, sessions, reps, hours… | Ne pas accepter reps par défaut sur jalon km |
| `proof.observedValues` | Preuves numériques liées | Listes d’événements ≠ compteurs |
| `proof.documentary` | Preuve non numérique assumée | |
| `limitations` | association_not_causation, numeric_proof_absent… | |
| `status` | supported / conditional | Structurel, pas vérité absolue |

---

## 3. Traces d’exécution vs explications

| Artefact | Nature | Confiance |
|---|---|---|
| `pipelineSteps` + `instrumented:true` (applyP6) | **Exécution live P6** | Haute |
| `executionMode: instrumented_recompute` | Recompute instrumenté | Haute |
| `executionMode: reuse_existing_packs` | Assemblage de dossiers existants | Haute (mais ≠ rejeu moteur) |
| Module map `unknown_not_instrumented` | Instrumentation absente | **≠** preuve de non-exécution |
| `exploration.coverage` | Résultat d’exploration ciblée | Haute si présent |
| `selectionReason` / `reviewReason` | Décision éditoriale codée | Haute |
| `memory.publicationDecision` | Décision mémoire | Haute |
| Prose title/body | Narration (`draftFromClaim`, L1/L2) | Peut simplifier l’interne |
| `documented_reconstructed` (séries) | Provenance sportive des set logs | Autre sens de « reconstructed » |
| Telemetry Garmin Observability | Sync Garmin | **INACTIF** pour raisonnement P6 |

### Validateurs sémantiques (`semanticSportingChecks`)

| Statut | Sens |
|---|---|
| pass / fail | règle **applicable et exécutée** |
| not_applicable | hors sujet carte |
| missing_fields | applicable en principe, champs absents |
| incomparable | populations non comparables |

**PASS ne garantit pas** vérité sportive globale, sélection P6, causalité, ni présence de tous les champs.

---

## 4. Export eight-period / audit

### `momentum.analysisEnvironmentDossier.v2` (période)

- `userAccessible.priority` / `reserve`
- `registry.raw|fused|rejected`
- `engine.dataFingerprint` — **empreinte des sources attachées au dossier** (pas forcément vide ; si totalReps=0 → snapshot non fourni à l’export)
- `agreement.snapshot` — même famille d’empreinte

### `ANALYTICAL_AUDIT.json`

- `cardRegistry`, `claimRegistry`
- `snapshots.live.fingerprint` — doit inclure nameMap si snapshot le porte
- `dispositionsByPeriod`, diagnostics population/sémantique

### `SUMMARY.json` (rejeu M3)

- `fingerprint` = **données de calcul**
- `fingerprintLayers` = qualification calcul / audit / export période

---

## 5. Navigation pratique ChatGPT

1. Carte → `kind` + `period`.  
2. Claim registry → même statement / cardId.  
3. `assertions[0]` → chiffres.  
4. `p6Disposition` → pourquoi priorité/réserve/fusion.  
5. Rapport § famille du kind → algorithme.  
6. Si trace `pipelineSteps` : confirmer passage P6.

---

## 6. Ce que les traces ne montrent pas toujours

- Toutes les hypothèses **non** explorées.  
- Coût exact UI vs Node.  
- Contenu IndexedDB non passé au worker.  
- Décisions React de rendu DOM (sauf export domVerified).
