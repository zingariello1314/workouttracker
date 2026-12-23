# JUSTIFICATION_POLICY_MATRIX — Motifs actuels et politique cible

**Date :** 2026-12-23  
Les politiques cibles sont des **propositions**. Elles ne sont pas implémentées.

---

## Motifs existants

| Motif | Comportement actuel | Comportement souhaité (proposition) | Indicateurs | Analyses | Recos | Risques | Arbitrages |
|---|---|---|---|---|---|---|---|
| `repos` | Manuel ; préserve streak ; distinct du planifié | Distinguer programmé / déplacé / supplémentaire ; auto seulement si certain ; jamais écraser le manuel | Streak, restDays | P35 voit le plan, pas le motif | Ne pas pénaliser un repos programmé | Confondre planifié et justifié | Auto-écrire ou seulement résoudre en dérivé ? |
| `maladie` | Manuel ; casse streak ; Vision Coach | Épisode multi-jours ; exclusion contextualisée optionnelle ; faits bruts conservés | Adhérence brute inchangée | Neutraliser conclusions comportementales ; regrouper conséquences | Pas de diagnostic | Double comptage ; P7 ignore le calendrier | Exclusion du dénominateur contextualisé ? |
| `flemme` | Manuel ; SmartBalancing « motivation » | Rester pertinent pour adhérence comportementale ; pas de morale | Adhérence | Pas déduire d’une absence inconnue | Recos actuelles trop causales | Jugement | Conserver le libellé « Flemme » ? |
| `pas_le_temps` | Manuel ; reco « gestion du temps » | Contrainte d’organisation | Compatibilité programme | Distinct de maladie | Recos actuelles | — | Fusionner avec « contrainte » ? |
| `autre` | Manuel + note | Motif personnalisé ; note | Comptes | Neutre par défaut | — | Note blessure lue comme maladie | — |

## Motifs proposés par le cadrage, absents comme tels

| Catégorie cadrage | Existant proche | Différence fonctionnelle ? | Proposition |
|---|---|---|---|
| Repos déplacé | `restDaySwaps` | Oui, déjà une autre structure | Ne pas créer un 6ᵉ motif si le swap suffit |
| Blessure / douleur | note + P7 feedback | Oui pour portée locale | Motif ou sous-type santé, portée exercice |
| Fatigue | aucun | Faible si pas d’effet distinct de repos supplémentaire | N’ajouter que si politique distincte |
| Contrainte perso | `pas_le_temps` | Proche | Enrichir plutôt que multiplier |
| Pause volontaire | `autre` | Oui si durée longue | Épisode, pas forcément nouveau motif jour |
| Inconnu | jour vide | Déjà l’état par défaut | Ne pas inventer de motif |

P11 / cadrage §15 : ne pas multiplier les catégories sans différence analytique.

## Politiques d’adhérence (étude, non validées)

1. **Brute seule** — actuel dominant.  
2. **Contextualisée santé** — exclure du dénominateur les obligations affectées par maladie/blessure déclarée.  
3. **Comportementale** — `flemme` reste dans le dénominateur.  
4. **Organisation** — `pas_le_temps` alimente une lecture de compatibilité, pas une « faute ».

Dénominateur nul → non applicable, jamais 0 % ou 100 % artificiel.

## Neutralité

- Inconnu reste inconnu.  
- Garmin / marche ne justifient pas une séance.  
- GTG ne valide pas une séance A/B/C ni n’annule un repos programmé.  
- Blessure locale ne neutralise pas toute la séance.
