# CSC-0.1 — Registre des décisions

## Décisions déjà contraintes par le cadrage / CSC-0.1

- P01 patrimoine séances intact
- Aucune correction produit pendant CSC-0.1
- Aucune restauration réelle
- Spec initiale archivée intégralement
- `.local/` pour les données personnelles

## Arbitrages A1–A10 (consolidation, non implémentés)

| ID | Orientation CSC-0.1 | Conséquences | Ambiguïtés | Conflit existant |
|---|---|---|---|---|
| A1 | distinguer streak d’activité et respect du programme | deux indicateurs | un repos auto préserve-t-il le second ? | streak actuel : seul `repos` justifié |
| A2 | auto-repos ≠ déclaration manuelle | provenance obligatoire | écrire ou dériver ? | aucune auto aujourd’hui |
| A3 | adhérence brute + contextualisée | dénominateur nul = N/A | quelles exclusions | formules actuelles brutes |
| A4 | conserver les 5 motifs | pas de renommage silencieux | libellé Flemme | UI actuelle |
| A5 | coexistence justif + séance | ne pas stripper auto | UI actuelle ambiguë | `stripJustificationsSupersededByActivity` mort en prod |
| A6 | swap ne supprime pas une déclaration | conflit explicite | que faire du `repos` source | `applyWeeklyRestDaySwap` supprime `repos` |
| A7 | taxonomie cible, pas de nouveau motif immédiat | utilité à définir | blessure vs douleur | P7 déduit douleur/maladie du feedback |
| A8 | copie brute locale faite | dumps hors Git | exports hors navigateur ? | CSC-0 n’avait pas lu l’IDB |
| A9 | ordre préservation → persistance → propagation → historique → contexte → analytique → UX | CSC-1 = persistance + cache | — | tentation de brancher P7 trop tôt |
| A10 | contrat données mobile, pas de 2ᵉ UI | schéma partageable | timing | app mobile séparée |

## Décisions humaines encore requises

1. Autoriser ou non CSC-1.
2. Trancher A1, A2, A5, A6 avant les phases qui les touchent.
3. Indiquer s’il existe des exports / autres machines susceptibles de contenir d’anciennes justifications.
4. Autoriser éventuellement un parcours UI réel **après** conservation, sur un profil de test déverrouillé.
