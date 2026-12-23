# CSC — Continuité sportive et contextualisation

**Référence :** CSC — Continuité sportive et contextualisation  
**Phase :** CSC-0 — Audit en lecture seule ; CSC-0.1 — Préservation et runtime  
**Date :** 2026-12-23  
**Statut :** Livrables d’audit. Aucune implémentation. Aucune modification du patrimoine sportif.

Ce dossier isole tous les documents produits pour le chantier CSC. Les fichiers hors de ce dossier n’ont pas été modifiés.

## Documents

| Fichier | Rôle |
|---|---|
| [00_SPEC_CADRAGE.md](./00_SPEC_CADRAGE.md) | Spécification de cadrage pré-audit (v1.0) |
| [CURRENT_STATE.md](./CURRENT_STATE.md) | État réel du système |
| [JUSTIFICATION_INVENTORY.md](./JUSTIFICATION_INVENTORY.md) | Inventaire des motifs et matrice justification × consommateur |
| [PERSISTENCE_AUDIT.md](./PERSISTENCE_AUDIT.md) | Cycle de vie, stockage, risques de disparition |
| [HISTORICAL_RECOVERY_REPORT.md](./HISTORICAL_RECOVERY_REPORT.md) | Données récupérables / irrécupérables |
| [REST_RESOLUTION_AUDIT.md](./REST_RESOLUTION_AUDIT.md) | Repos planifié, swap, absence d’auto-justification |
| [PROGRAM_HISTORY_AUDIT.md](./PROGRAM_HISTORY_AUDIT.md) | Historique du programme applicable à une date |
| [ANALYTICS_IMPACT_MATRIX.md](./ANALYTICS_IMPACT_MATRIX.md) | Cartographie des analyses |
| [JUSTIFICATION_POLICY_MATRIX.md](./JUSTIFICATION_POLICY_MATRIX.md) | Politique actuelle vs cible par motif |
| [ARCHITECTURE_MAP.md](./ARCHITECTURE_MAP.md) | Flux stockage → UI → moteurs |
| [DATA_PROPAGATION_AUDIT.md](./DATA_PROPAGATION_AUDIT.md) | Invalidation, caches, états obsolètes |
| [UX_CURRENT_STATE_AND_TARGET.md](./UX_CURRENT_STATE_AND_TARGET.md) | Calendrier, Récap, mobile |
| [DISCOVERY_REPORT.md](./DISCOVERY_REPORT.md) | Fonctionnalités connexes non nommées dans le cadrage |
| [GAP_ANALYSIS.md](./GAP_ANALYSIS.md) | Écarts actuel / cible |
| [TEST_PLAN.md](./TEST_PLAN.md) | Plan de tests |
| [RISK_REGISTER.md](./RISK_REGISTER.md) | Risques |
| [DECISION_REGISTER.md](./DECISION_REGISTER.md) | Décisions et arbitrages |
| [TARGET_SPEC_PROPOSAL.md](./TARGET_SPEC_PROPOSAL.md) | Spécification consolidée après audit |
| [NEXT_LOT_PROPOSAL.md](./NEXT_LOT_PROPOSAL.md) | Premier lot recommandé |
| [AUDIT_SYNTHESE.md](./AUDIT_SYNTHESE.md) | Synthèse finale et verdict |
| [csc-01/](./csc-01/) | Livrables CSC-0.1 (préservation, runtime, contrats) |

## Légende des preuves

- **Preuve inspectée** : code lu à `fichier:ligne`.
- **Résultat de test** : test existant cité, non réexécuté sauf mention contraire.
- **Comportement observé** : non applicable ici — aucun parcours UI live, aucune lecture IndexedDB réelle.
- **Hypothèse** : déduction plausible, non vérifiée bout-en-bout.
- **Information non vérifiable** : données utilisateur réelles, dumps IDB, comportement runtime.

## Interdictions respectées

Lecture seule du code. Aucune migration, restauration, recalcul historique, modification de formule, refonte UI, ni push.
