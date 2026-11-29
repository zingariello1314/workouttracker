# Note de compatibilité — vision produit post-MA2 (sans implémentation)

Date : 2026-11-29. Périmètre : lecture seule de l’architecture MA2 existante.

## Ce qui peut rester inchangé

- Identifiants de conversation (`uuid.hex`) : stables, non collés au modèle.
- Store en mémoire (`ConversationStore`) : frontière claire conversation ↔ messages ; réinitialisation partielle (`reset`) déjà présente.
- `build_messages` : borne historique indépendante du provider.
- Provider abstrait (`LLMProvider`) + `AIConfig` : modèle, prompt id, paramètres d’inférence séparés d’`OllamaProvider`.
- Prompt versionné (`momentum-assistant-v*`) : identité Trinity hors connecteur.
- SSE / protocole `/v1/conversations` + cancel request_id : base réutilisable pour annulation et erreurs.
- Outils : catalogue fictif hors production ; branchement métier reporté MA4.

## Extensions nécessaires (phases ultérieures)

| Besoin | Phase | Écart MA2 |
|--------|-------|-----------|
| Travaux / investigations persistants | MA3 bis | Store volatile ; pas d’artefacts rattachés à un « travail » |
| Mémoire personnelle | MA5 / Mémoire | Pas de persistance durable ni d’index utilisateur |
| Réponses enrichies (graphiques, rapports) | MA5 bis | SSE texte seul ; pas de canaux multimédia |
| Sept espaces UI | MA3+ | Hors service ; association navigateur/service à reprendre |
| Laboratoire / personnalité | MA3+ | Config identité minimale seulement |
| Traçabilité opérations | MA3+ | Logs locaux limités ; pas de journal d’audit produit |
| Routage multi-config | MA4+ | Un profil `ai.json` ; pas de routeur production |

## Risques de rupture à anticiper

- Coller un `workId` aux conversations sans versionner le schéma runtime.
- Mélanger session navigateur et conversation id.
- Faire porter l’identité produit par le provider ou le nom du modèle.
- Déclarer l’abort d’inférence Ollama « garanti » alors que seule la fermeture HTTP client est démontrée.

## Verdict compatibilité

Le moteur MA2 est **compatible en extension** avec travaux persistants et réponses enrichies, sous réserve d’ajouter des couches de persistance et de protocoles sans casser les contrats conversationnels actuels. Aucune de ces couches n’est implémentée ici.
