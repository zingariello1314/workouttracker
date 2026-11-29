# 06 — Sécurité et permissions

Le modèle propose. L’exécuteur autorise. Cette règle est déjà celle de Jarvis (`confirmation_requise` puis `executer` dans `core/registre.py`). Elle devient la règle de Momentum, avec une échelle plus précise que N1/N2/N3.

## Niveaux

| Niveau | Droit | Exemples | Contrôle |
|---|---|---|---|
| N0 | N’existe pas comme outil | Lire le disque arbitrairement, lancer un shell, ouvrir IndexedDB depuis Python, effacer l’historique, lire `config.yaml` Jarvis ou les clés, contourner une règle | Aucun outil, aucune consigne de prompt ne peut le créer |
| N1 | Lecture et navigation | Séance du jour, historique borné, analyses, programme, `setActiveTab` / `requestOpenCalendarDay` | Autorisation utilisateur d’ouvrir le domaine. Schéma validé. Timeout |
| N2 | Brouillon et simulation | Préparer une séance, une note, un écart de programme | Aucune écriture définitive. Le résultat est marqué `simulate` ou `draft` |
| N3 | Écriture métier | Enregistrer une série, modifier la séance via `persistWorkoutSessionDay` | Confirmation explicite dans l’UI ou à la voix, puis `classifySaveOutcome == SUCCESS` |
| N4 | Critique | Supprimer une séance, réécrire l’historique, toucher l’XP persistée | Confirmation renforcée, phrase spécifique, restauration si le mécanisme existe, sinon refus |

N0 n’est pas « un outil que le modèle n’a pas le droit d’appeler ». C’est l’absence de capacité. Le processus n’a pas de fonction `eval`, pas d’outil shell, pas de chemin libre.

Un N2 mémorisé « toujours » chez Jarvis ne sera pas repris tel quel pour les écritures. Au plus, l’utilisateur peut dispenser la confirmation des lectures N1. Les N3 et N4 redemandent toujours. Après un contenu non fiable (note importée, texte collé, page), même un N1 d’action — la navigation — redemande, sur le modèle de `SOURCES_EXTERNES` / `LECTURES_SURES`.

## Réseau

- Écoute `127.0.0.1` uniquement. Refus de `0.0.0.0`, comme le garde-fou documenté de Jarvis et le refus codé dans `jarvis/mcp_server.py` sans jeton.
- Jeton de longue durée, généré à l’activation, comparé en temps constant, stocké hors du dépôt git.
- Contrôles de `core/http_local.py` à reprendre : IP de socket loopback, `Host` local, pas d’en-tête `X-Forwarded-*`, `Origin` locale sur les requêtes qui changent l’état.
- CORS absent ou limité à l’origine de dev connue (`http://localhost:3001`), jamais `*`.
- Le jeton n’est pas mis dans l’URL.

## Données envoyées au modèle

Chaque appel de modèle reçoit les messages et les résultats d’outils déjà produits, pas la base. Le mode local n’instancie pas le client cloud. Un outil qui aurait besoin du réseau (météo, par exemple) n’existe pas dans le catalogue local : allowlist, pas denylist de noms hérités de Jarvis.

Les journaux tronquent les corps, passent par un filtre du type `caviarder` (`core/confidentialite.py`) et ne contiennent ni jeton, ni clé, ni copie intégrale d’une séance sauf si le niveau de diagnostic explicite l’a demandé pour une session courte.

## Injections

Les textes issus de l’utilisateur sont des consignes. Les textes issus des données (titres d’exercices, notes de séance, libellés Garmin, souvenirs) sont des données balisées. L’exécuteur n’obéit pas à une phrase trouvée dans une note. Les outils d’écriture ne sont pas proposés au modèle dans un tour qui n’a pas reçu une intention d’écriture de l’utilisateur.

## Secrets

Les clés des fournisseurs vivent dans le dossier de l’assistant, gitignorées. Momentum n’a pas à les afficher. Les révoquer = effacer le fichier et recharger les connecteurs. Le backend d’auth Momentum n’est pas réutilisé comme coffre de ces clés : ce sont des secrets d’un autre processus.

## Sessions

Un onglet détient le pont d’action. Les autres onglets peuvent lire l’état. Un redémarrage du service invalide les flux en cours et l’annonce. Pas de session partagée entre utilisateurs locaux : le jeton est celui de la machine, l’usage prévu est mono-utilisateur. Si le verrou d’application Momentum (`appLock`) est actif, le pont ne sert pas de données tant que l’UI est verrouillée. Ce raccord est à spécifier en MA4 ; il n’existe pas encore.
