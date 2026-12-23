# CSC-0.1 — Contrat de persistance cible

Applicable au futur système de justifications. Non implémenté.

| Garantie | Énoncé | Test |
|---|---|---|
| Écriture confirmée | succès UI seulement après commit durable | tuer le process avant/après commit ; relire IDB |
| Suppression vs absence | `undefined` ≠ `{}` ≠ delete volontaire | sauver un état partiel ; vérifier conservation |
| Réhydratation non destructive | load ne droppe pas une entrée récupérable | fixture sans `createdAt` ; brut = mémoire = reload |
| Legacy récupérable | motifs/champs anciens conservés ou quarantaine | fixture `sick` / champs extra |
| Migrations versionnées idempotentes | 2 exécutions = même état | relancer migration |
| Écritures obsolètes | un état ancien n’écrase pas un plus récent | deux onglets / save retardé |
| Conflits explicites | swap vs déclaration | swap avec `repos` et `maladie` |
| Provenance | manuelle / récupérée / dérivée | lecture des métadonnées |
| Sauvegarde | copie brute + export | manifeste + empreinte |
| Restauration | depuis copie, sans inventer | dry-run puis restore isolé |
| Historique | dates de journée / création / récupération distinctes | entrée sans `createdAt` |
| Propagation ciblée | justif seule invalide les consommateurs de contexte | fingerprint + UI Récap |
| Patrimoine séances | empreintes séances inchangées | baseline CSC-0.1 |

Une sauvegarde réussie une fois ne suffit pas. Il faut reload, changement de version, concurrence, et échec d’écriture.
