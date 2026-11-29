# Points d’extension MA3 bis / MA5 bis (sans persistance durable)

Noms indicatifs. Aucune gigantesque base JSON ni seconde base sportive en MA3-A.

| Entité | Frontière actuelle | Extension future |
|--------|--------------------|------------------|
| Conversation | Store mémoire processus, id uuid | Rattacher `workId` optionnel |
| Message | role/content/request_id/status | Lien artefact / evidence |
| WorkItem | — | Conteneur investigation + versions + fraîcheur |
| Investigation | — | Sous-type de WorkItem |
| Artifact | — | Graphique, rapport, tableau (rendu contrôlé) |
| EvidenceReference | — | Provenance moteur / couverture |
| Proposal / Decision / Execution | — | MA7 |
| OperationEvent | Ring buffer service MA3-A | Export Système borné |

Transport conversationnel (`momentum.assistant.v1` + SSE) reste la base ; les réponses structurées (MA5 bis) s’ajoutent comme enveloppes typées, sans reconstruire le fil.
