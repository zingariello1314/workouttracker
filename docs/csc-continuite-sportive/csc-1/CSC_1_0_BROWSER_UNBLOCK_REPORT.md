# CSC-1.0 — Levée du blocage navigateur

## Distinction des causes

CSC-0.1 avait classé le blocage comme verrouillage. La cause observée était l’overlay d’accueil « Déverrouillez l'app », distinct d’un PIN, combiné à une initialisation des stores encore incomplète.

CSC-1.0 a traité séparément :

- overlay d’accueil
- disponibilité de `__P8_AUTH__`
- authentification de test
- fin de `isWorkoutDataLoading`
- présence du calendrier (`calendar-month-grid` visible)

Les attentes sont conditionnelles (`waitForFunction`), sans multiplier des délais arbitraires hors timeout de garde.

## Profil isolé

| Élément | Valeur |
|---|---|
| Origine | `http://localhost:3001` |
| Port | 3001 |
| Profil | `.local/csc-1/browser-profile-*` |
| Chrome Default réel | non utilisé pour les tests DOM |
| Auth | `__P8_AUTH__.register` puis login |
| Sync réelle | comptes `*.csc1.local` isolés |
| Écriture patrimoine utilisateur | aucune depuis ces profils |

`localhost` et `127.0.0.1` restent des origines distinctes. Les tests n’ont pas fusionné ces contextes.

## Stores observés au boot isolé

Premier boot : `WorkoutTrackerDB` v13, stores workout présents, 0 séance.  
Réouverture du même profil : v14, `workouts: 1`.  
Le patrimoine réel reste en v15. L’isolé n’a pas ouvert Chrome Default.

## Fermeture / réouverture

Le boot isolé a fermé puis rouvert le même répertoire de profil. `BROWSER_BOOT.json` documente `calendarReady: true` et la réouverture.

## Gate

Les parcours DOM Calendrier sont devenus exécutables avant modification produit. Isolation démontrée. Données réelles hors tests destructifs. Gate CSC-1.0 : **GO**.
