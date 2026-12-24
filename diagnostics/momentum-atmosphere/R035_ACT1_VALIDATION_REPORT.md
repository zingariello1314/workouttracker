# R035-ACT.1 — Rapport de validation

**Commit :** aucun  
**Compte personnel :** aucune mutation  
**R036 :** non commencé

## Verdicts séparés

| Domaine | Verdict |
|---|---|
| Activation visuelle Atmosphere | **GO isolé** — sélection persistée sans PIN |
| Écran immersif sans protection | **GO isolé** — entrée sans code, indication explicite |
| App Lock sécurisé | **GO isolé** — PIN 4, PIN 6, code texte, mauvais code, pas de bypass |
| Loading | **GO isolé** — overlay Atmosphere au reload, avec et sans PIN |
| Welcome Gate | **GO isolé** — surface Atmosphere, avec et sans protection |
| Persistance | **GO isolé** — reload et retour historique |
| Récupération des scènes | **GO conservation** — pack isolé inchangé ; scène personnelle non réécrite |
| Sécurité | **GO isolé** — App Lock reste l’autorité dès qu’un code existe |
| Non-régression Edge | **PASS 18/18 acquis** campagne précédente, 3001 et 4173 |
| Validation utilisateur réelle | **EN ATTENTE** — l’utilisateur doit choisir Atmosphere lui-même |

## Intégration disponible

Les surfaces Loading, Welcome Gate et verrouillage Atmosphere sont branchées dans Momentum principal, sans URL Lab.

Le choix d’apparence ne dépend plus d’un PIN. Un code reste obligatoire dès qu’il est configuré.

## Procédure utilisateur courte

Aucun redémarrage serveur n’est requis si Vite HMR a déjà servi le code. Sinon, relancer `npm run dev`.

1. Ouvrir `http://localhost:3001/`
2. Paramètres → Compte & sécurité → Verrouillage
3. Choisir Momentum Atmosphere, Chargement Atmosphere et/ou Welcome Atmosphere
4. Vérifier la scène active (Music personnelle si elle est déjà active)
5. Verrouiller, puis entrer — sans code si aucun code n’est configuré
6. Recharger et constater le chargement Atmosphere
7. Revenir aux écrans historiques si souhaité

Ne pas vider le stockage. Ne pas recréer les scènes. Ne pas configurer un code uniquement pour Atmosphere.

## Réserves

Les réserves R035 et R035-ACT restent ouvertes dans le backlog cumulatif : artistique, musical natif, WASAPI, seek, soak, Studio avancé.
