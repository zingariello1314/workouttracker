# MA3 bis — Rapport sécurité / confidentialité

## Identité durable

- Le pont hôte `pair-challenge` exige l’auth Momentum (Bearer).
- L’`id` utilisateur Momentum est transmis au service assistant comme `durableOwnerId` (jeton maître uniquement sur le défi).
- Redeem navigateur crée une session liée à cet `owner_id`.
- Les travaux/messages sont filtrés par `owner_id` serveur — jamais un `userId` libre du navigateur.
- `owner_key` (hash de session) reste pour compatibilité ; l’accès durable priorise `owner_id`.

## Preuves

| Contrôle | Résultat | Preuve |
|----------|----------|--------|
| Host sans auth | 401 | `bis0-persistence-security.json` |
| Host auth invalide | 401 | idem |
| Pas de jeton maître exposé | ok | idem |
| Redeem + revoke + health 401 | ok | idem |
| Session étrangère | 401 | idem |
| Liste works foreign token | 401 | `bis-persistence-campaign-abc.json` |
| Isolation messages A/B | ok (pas de contamination) | campagne ABC |
| Stop propriétaire Ollama | ok | `bis0-host-stop-owned.json` |
| Refus instance non propriétaire | ok | `bis0-lifecycle-ownership.json` |

## Protection au repos

- Contenu messages user/assistant : **DPAPI Windows** (`CryptProtectData`) avec entropy d’application.
- Pas de clé en clair à côté de la base.
- Limite : tout processus sous le **même compte Windows** peut potentiellement déchiffrer ; isolation Momentum = `owner_id` applicatif.
- Index recherche : pas de FTS en clair ; recherche bornée après déchiffrement temporaire autorisé.

## Verrouillage Momentum

- Politique : session assistant révocable ; UI ne constitue pas une garantie.
- À renforcer avant MA4 : invalidation systématique à l’écran de verrou (test manuel utilisateur restant).

## Réseau

- Assistant + Ollama loopback.
- Pas de fournisseur cloud introduit.
- R-MA2-04 reste porte avant MA4 (isolation réseau absolue non revendiquée).

## Secrets dans exports

- Diagnostics System : pas de master token / pair codes / conversations.
- Preuves partageables : codes et tokens absents des JSON bis0/bis.
