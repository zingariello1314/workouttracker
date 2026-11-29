# 05 — Architecture cible

Option retenue : service Python indépendant, réutilisation sélective, navigateur seul propriétaire d’IndexedDB. Voir [04-ARCHITECTURE-OPTIONS.md](04-ARCHITECTURE-OPTIONS.md).

Cette architecture permet une version minimale (processus, santé, texte, aucun outil métier) sans fermer la voie vocale, les actions et la proactivité.

## 1. Processus

```text
Navigateur (Vite / React)                Processus Python « momentum-assistant »
  onglets Sport, réglages                  virtualenv propre, pas backend/.venv
  IndexedDB, workers, WebGL                pas d’import de src/
        |                                         |
        |  WebSocket + HTTP, 127.0.0.1 seulement  |
        +-------------------- jeton --------------+
                                          Ollama (processus déjà séparé, plus tard)
                                          modèles chargés à la demande
```

Momentum ne lance pas ce processus au démarrage tant que l’interrupteur est faux. Le bouton « démarrer » ne peut pas créer un processus depuis la page seule. Trois mécanismes, à ne pas confondre dans l’interface :

| Promesse | Réalisable depuis l’onglet | Réalisable comment |
|---|---|---|
| Démarrer / arrêter / redémarrer pendant qu’un superviseur écoute | Oui, via API locale | Le lanceur Node déjà utilisé (`scripts/start-backend.js`) ou un petit superviseur **optionnel**. Échec isolé, timeout, aucun blocage de Vite |
| Démarrer avec Windows, rester après fermeture de Momentum | Non | Tâche utilisateur ou raccourci, explicite, absent par défaut |
| Micro et wake word onglet fermé | Non | Seulement dans le processus, et seulement si l’utilisateur l’a armé |

MA1 n’ajoute pas ce bouton dans React. Il prouve que le processus vit, meurt et répond sur le loopback.

Un seul processus : verrou par port et fichier de verrou. Un second démarrage refuse et dit qui tient le verrou. Plusieurs onglets : un seul pont d’écriture (`navigator.locks`), les autres affichent l’état.

Le backend FastAPI actuel (`zlib_server.py`) n’héberge pas l’assistant. L’y fusionner lierait l’auth, les livres et les séances à un crash de modèle.

## 2. Frontière des données

Le processus Python ne reçoit que ce que l’onglet décide d’envoyer, pour un appel d’outil, avec un schéma. Il ne scanne pas le profil du navigateur.

```text
Outil get_training_volume
  → pont navigateur
  → gateway existante + moteur existant
  → { value, period, source, coverage, asOf, missing[] }
  → le modèle commente ce document
```

Pas de seconde base. Pas de snapshot complet « pour le contexte ». Le contexte conversationnel garde les **résultats d’outils déjà renvoyés**, pas une copie de `workouts`.

Les écritures futures (MA7) reviennent par le même pont vers `persistWorkoutSessionDay` et `classifySaveOutcome`. Le modèle ne voit jamais un succès si le statut n’est pas `SUCCESS`.

## 3. Outils

Registre interne, pas MCP. Chaque outil : identifiant stable, description, schémas, niveau N0–N4, genre `read | simulate | write`, timeout, coût indicatif, fraîcheur, erreurs typées. Ajouter un outil = un module dans un paquet allowlist. L’orchestrateur ne change pas.

MCP reste une option ultérieure si un client hors Momentum doit appeler les mêmes outils. Le serveur Jarvis montre comment ne pas exposer les actions à confirmation. Ce n’est pas le bus de MA4.

Noms du cahier des charges (`get_today_workout`, etc.) : indicatifs. Les vrais identifiants suivront les façades réelles en MA4. Premiers candidats de lecture, dans l’ordre de solidité des passerelles : journée de séance, programme via contexte, volume et répartition déjà calculés par le récap, résumé Garmin, navigation.

## 4. Modèles

Connecteurs remplaçables. Le raisonnement, la transcription et la voix ont chacun un réglage.

- Mode local : Ollama + STT local + TTS local. Aucun connecteur de ce mode n’a le droit d’ouvrir une socket vers un fournisseur. Ce n’est pas qu’une consigne de prompt : le connecteur cloud n’est pas instancié.
- Mode hybride : local par défaut, distant seulement si l’outil et le réglage l’autorisent, avec liste des champs transmis.
- Mode qualité : modèle distant choisi par l’utilisateur, budget, jamais une bascule silencieuse depuis le mode local.

Le modèle ne détient pas de secret et ne choisit pas son niveau de permission. L’exécuteur refuse. Pour les demandes longues, un second passage de modèle plus capable peut être appelé **par l’orchestrateur** (MA10). Hermes, Docker et une VM ne font pas partie de ce dessin tant qu’un second passage ne montre pas un manque précis.

## 5. Cycle de vie

États : désactivé, non configuré, initialisation, veille, écoute, transcription, raisonnement, outil, génération, parole, erreur, arrêt.

Règles : transition journalisée ; annulation qui coupe le flux et l’outil si l’outil le permet ; pas de redémarrage en boucle (plafond, comme les cinq échecs de Jarvis, mais avec arrêt net plutôt qu’un respawn infini) ; déchargement explicite des modèles quand on repasse en veille prolongée ou à l’arrêt ; file d’une demande active, les autres sont refusées ou mises en attente visible.

Désactivé signifie processus absent. Veille signifie processus présent, micro fermé sauf wake word armé, aucun polling des moteurs sportifs.

## 6. Mémoire et configuration

Fichiers sous un dossier utilisateur de l’assistant, distincts de `WorkoutTrackerDB` :

- configuration non secrète ;
- jeton de boucle locale (fichier, permission utilisateur) ;
- journal redacté ;
- mémoire des préférences **déclarées**, avec date et origine `user` ;
- historique de conversation, effaçable ;
- jamais l’historique des séances.

Clés API : fichier hors git ou coffre Windows, lues par le processus, jamais renvoyées au modèle ni au journal.

## 7. Performance

Le bundle React, tant que l’assistant est désactivé, n’importe pas le client. Pas d’intervalle, pas de WebSocket, pas de worker. La section Réglages, le jour où elle existe, charge son module au moment où l’onglet Réglages s’ouvre.

Quand le service tourne, les appels aux moteurs passent par les fonctions déjà mémoïsées ou par les workers existants, avec un nombre maximal d’appels simultanés. Annulation propagée (`shouldAbort` existe déjà côté `recapAdaptiveInsights.worker.js`).

## 8. Sécurité, en bref

Loopback, jeton, contrôle d’`Origin` et de `Host` comme `core/http_local.py`. Détail dans [06-SECURITY-PERMISSIONS.md](06-SECURITY-PERMISSIONS.md).

## 9. Arborescence indicative

À créer seulement à partir de MA1. Rien de ceci n’existe encore.

```text
assistant/                          # hors du graphe Vite
  pyproject.toml                    # dépendances minimales, virtualenv dédié
  momentum_assistant/
    __main__.py                     # démarrage, verrou, signaux
    config.py
    state.py
    http_local.py
    diagnostics.py
    providers/                      # vide en MA1, Ollama en MA2
    audio/                          # vide jusqu’à MA6
    tools/                          # vide jusqu’à MA4
    memory/                         # vide jusqu’à MA8
  tests/

src/features/assistant/             # MA3+, import dynamique uniquement
  settings/
  bridge/                           # WebSocket, verrou d’onglet, appels de gateways

docs/momentum-assistant/            # ce dossier
```

Ne pas placer ce code dans `backend/` ni dans `src/components/sport/`. Ne pas ajouter de script npm obligatoire. Un script `assistant:dev` facultatif pourra venir en MA1, sans modifier `npm run dev`.

## 10. Version minimale et suite

MA1 : processus, config, santé, arrêt, journal, tests d’isolation. Aucun modèle, aucun outil, aucun changement d’écran.

MA2 ajoute le texte et un connecteur local, toujours sans données Momentum.

Le contrat d’outil et le pont navigateur n’apparaissent qu’en MA4, quand les façades de lecture sont nommées. L’architecture ci-dessus laisse ces modules vides plutôt que d’improviser un accès IndexedDB depuis Python.
