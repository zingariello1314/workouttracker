# TARGET_SPEC_PROPOSAL — Spécification consolidée après audit

**Date :** 2026-12-23  
Ce texte **corrige** le cadrage v1.0. Il n’autorise pas l’implémentation.

---

## 1. Constat fondateur

Momentum mesure déjà l’activité. Il possède :

- des justifications manuelles à 5 motifs ;
- un repos programmé + swaps ;
- un historique de plan P3.3/P3.4 ;
- des lectures P35/Q03/P7 qui s’abstiennent parfois.

Il ne possède pas une résolution unifiée de la continuité. Les couches se contredisent (streak vs planifié, calendrier vs P7, programme live vs snapshot).

## 2. Objectif inchangé

Comprendre obligation, réalisé, écart, déplacement, contexte, conséquences, certitude.  
Ne pas embellir les statistiques.

## 3. Principes

P01–P12 du cadrage restent fermes.  
Ajouts issus de l’audit :

- **P13** — Une justification n’est durable que si son cycle de vie égale au minimum celui de l’agrégat, avec migration non destructive.  
- **P14** — Repos planifié, swap, snapshot et justification restent des dimensions distinctes jusqu’à une résolution explicite.  
- **P15** — Aucune reconstruction n’est présentée comme une récupération.

## 4. Modèle

Conserver D1–D8 comme cible conceptuelle.  
Traduction recommandée, après examen :

- **Sources :** séances (`workoutSessions`), `dayJustifications` enrichi (`origin`, `updatedAt` déjà là), `restDaySwaps`, snapshots, feedbacks, `dailyVariations` reports.  
- **Dérivé :** résolution de journée/cycle, version de règles, preuves, certitude.  
- Ne pas fusionner ces champs dans les maps de séance.

Un jour peut être repos prévu **et** maladie. Un seul motif exclusif actuel est insuffisant pour R05.

## 5. Taxonomie

Conserver les 5 motifs.  
Ajouter seulement si politique distincte : blessure/douleur (portée), pause (épisode).  
`pas_le_temps` reste.  
Inconnu = absence de déclaration, pas un motif stocké obligatoire.

## 6. Repos

Phase 1 : ne pas auto-écrire l’historique.  
Phase 2 : résoudre les cycles **terminés** avec abstention, confirmation utilisateur, priorité manuelle.  
Cas R01–R07 restent les tests d’acceptation.  
Réutiliser swaps + snapshots. P3.4 doit rejouer les swaps.

## 7. Épisodes

Introduire après persistance fiable. Un épisode maladie est un événement unique à travers les semaines. Pas de fusion auto.

## 8. Adhérence

Toujours exposer le brut. Contextualisé = indicateur **supplémentaire**, formule à valider (A3). Dénominateur nul → non applicable.

## 9. Analyses

Inventaire réel : `ANALYTICS_IMPACT_MATRIX.md`.  
Priorité de branchement : P7, P35, assessment, userTrainingState, coach, cache Récap.  
Ledger et volumes : conservation.  
Reprise : après références robustes déjà présentes dans les moteurs de trajectoire ; pas de RPE obligatoire.

## 10. UX

S’appuyer sur la modal et le détail jour existants. Période et épisode ensuite. Mobile : même contrat de données.

## 11. Persistance cible

- Interdire le default `{}` destructeur.  
- Migration : compléter `createdAt` manquant plutôt que supprimer, avec marqueur `migrated`.  
- `hasWorkoutContent` inclut justifications / swaps / snapshots.  
- Fingerprint Récap = `fingerprintWorkoutAnalytics` ou équivalent incluant le contexte.  
- Dump / export avant toute migration.

## 12. Phasage révisé

Le cadrage proposait CSC-1 persistance, CSC-2 résolution. **Confirmé.**  
Insérer dans CSC-1 : cache Récap + tests de non-régression séances.  
Ne pas commencer CSC-4 (formules) avant CSC-1.  
CSC-2 seulement après arbitrages A1/A2/A5/A6.

## 13. Hors cible immédiate

Nouveau ledger musculaire. LLM pour la résolution déterministe. Diagnostic. Réécriture des séances. Backfill massif.
