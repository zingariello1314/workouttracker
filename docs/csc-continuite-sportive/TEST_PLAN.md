# TEST_PLAN — Plan de tests CSC

**Date :** 2026-12-23  
Les tests ci-dessous sont **à créer ou étendre**. Les tests existants sont listés en fin de document.

## 1. Tests existants (inventaire)

| Fichier | Nature | Couvre |
|---|---|---|
| `dayJustificationUtils.test.js` | unitaire | vue minimale, overlay, strip (strip non prod) |
| `trainingStreakUtils.test.js` | unitaire | repos préserve, maladie non |
| `calendarMonthHighlights.test.js` | unitaire | plannedRestCount |
| `calendarPlanCaptureP33.test.js` | unitaire | capture, app fermée |
| `programRevisionJournalP34.test.js` | unitaire | journal, repos démontré |
| `recapP35.test.js` | unitaire | vide ≠ repos |
| `q03PrescribedRealizedContract.test.js` | unitaire | repos programmé |
| `p7BehavioralIntelligence.test.js` | unitaire | maladie en entrée de qualification, pas via calendrier |
| `recapCoachVision.test.js` | unitaire | maladie / note |
| `recapContextReadings.test.js` | unitaire | describeRestDay + swap |
| e2e calendrier l1c/l1f | UI | saisie / prévu-réalisé, **pas** justifications |

**Manquent :** modal, swap, persistance load/clean, cache Récap, e2e justification, migration `createdAt`.

## 2. Scénarios cadrage T01–T60

Tous restent requis. Compléments issus de l’audit :

| ID | Scénario |
|---|---|
| T61 | Justification sans `createdAt` au load — ne doit plus être détruite après CSC-1 |
| T62 | Save agrégat sans champ `dayJustifications` ne doit pas écrire `{}` |
| T63 | `hasWorkoutContent` : justifications seules ne doivent pas faire perdre le contexte |
| T64 | Brouillon Today ne doit ni écraser ni ressusciter une justif calendrier |
| T65 | Swap : suppression de `repos` documentée ; politique cible à tester |
| T66 | Justification seule invalide le cache Récap |
| T67 | P7 lit `dayJustifications.maladie` |
| T68 | Streak : repos planifié non justifié — politique arbitrée |
| T69 | Coexistence justif + GTG / séance selon politique R06 |
| T70 | P3.4 + swap de la semaine |
| T71 | Worker / assessment 28 j n’utilisent pas le programme actuel pour une date snapshotée |
| T72 | SmartBalancing : pas de conclusion médicale |
| T73 | Export brut vs export après clean |
| T74 | Changement `storageKey` |
| T75 | Mobile : même agrégat, même motifs |

## 3. Familles

- Fonctionnel UI calendrier / Today  
- Analytique : brut vs contextualisé  
- Historique programme  
- Persistance / migration / export  
- Propagation cache  
- Non-régression patrimoine séances (empreintes §89)  
- Performance : baseline avant implémentation (non mesurée dans CSC-0)

## 4. Invariants §88

À automatiser dès CSC-1 pour : déclaration manuelle, séance non modifiée, inconnu, faits bruts, recalcul idempotent, conservation après évolution compatible.

## 5. Baseline patrimoine

Avant toute implémentation : comptes séances / exos / séries / reps / charges / ids / dates, empreinte déterministe. Les Golden anciens ne sont pas la baseline actuelle sans re-mesure.
