# CSC-1.1 — Contrat de données

**Schéma :** `schemaVersion: 1`  
**Identifiant :** `${namespace}::${YYYY-MM-DD}`

## Champs

| Champ | Rôle |
|---|---|
| `id` | identifiant stable |
| `namespace` | contexte utilisateur / storageKey |
| `date` | journée concernée |
| `reason` | motif brut, y compris inconnu |
| `reasonKnown` | appartenance à la taxonomie actuelle |
| `note` | note éventuelle |
| `provenance` | `user`, `legacy-aggregate`, autre |
| `createdAt` | date de création si connue |
| `createdAtKnown` | false si absente ou invalide |
| `importedAt` | date technique d’import, distincte |
| `updatedAt` | dernière modification si connue |
| `revision` | compteur monotone par enregistrement |
| `deletedAt` / `deletedRevision` | suppression volontaire |
| `conflict` | contradiction identifiable, ex. `rest-swap` |
| `extra` | champs legacy / inconnus non réservés |

Date de journée, `createdAt` et `importedAt` restent trois notions distinctes. Aucune `createdAt` historique n’est fabriquée.

## Motifs conservés

Identifiants techniques inchangés :

- `repos`
- `maladie`
- `flemme`
- `pas_le_temps`
- `autre`

Un motif inconnu est conservé brut. L’UI de saisie continue de n’accepter que les cinq motifs connus. La taxonomie enrichie appartient à CSC-3.

## Classification au chargement

- valide
- legacy
- incomplet exploitable
- motif inconnu
- métadonnée inconnue
- quarantaine
- illisible

Aucune de ces classes n’autorise une suppression silencieuse.

## Extensibilité

`extra` peut porter plus tard `episodeId` ou un contexte multiple. CSC-1 ne les implémente pas.
