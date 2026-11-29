# 00 — Vision

Momentum Assistant est une couche facultative de compréhension et d’interaction.
Momentum reste le logiciel qui collecte, calcule et conserve. L’assistant comprend le langage, choisit des outils, explique, relie et accompagne. Il ne devient pas une deuxième source de chiffres.

La vision en trois couches sert de boussole. Elle ne décrit pas un redécoupage immédiat du code.

```text
Momentum Assistant     langage, voix, mémoire conversationnelle, recommandations, proactivité
        |  interroge et explique, n’invente pas les mesures
Momentum Intelligence  adhérence, muscles, progression, volumes, comparaisons, signaux
        |  seule source des résultats analytiques
Momentum Core          séances, historique, programme, Garmin, persistance, règles métier
```

L’onglet Sport est le premier périmètre, pas la frontière du système. Un outil nouveau se déclare. Il ne force pas une réécriture de l’orchestrateur.

## Ce que l’assistant doit savoir faire

À terme, une question comme « est-ce grave si je saute ma séance aujourd’hui ? » déclenche des lectures bornées : séance prévue, régularité, absences récentes, muscles concernés, volume, programme à venir, signaux déjà produits par Momentum. La réponse sépare :

1. les faits observés, avec période, provenance et couverture ;
2. les corrélations ;
3. les hypothèses, avec leur limite ;
4. les relations causales seulement lorsqu’un moteur les établit.

Une relance (« quels muscles exactement ? ») reste dans le même fil. L’utilisateur ne répète pas le dossier.

Les actions (« ajoute 12 répétitions de dips ») passent par les mécanismes officiels. Un brouillon n’est pas un enregistrement. Une confirmation explicite précède toute écriture N3. Une action critique N4 demande une confirmation renforcée et, quand il existe, un chemin de restauration.

## Ce que l’assistant ne doit pas devenir

- Une copie de Jarvis (domotique, OBS, mails, téléphone, gestes, satellites, finances, Instagram).
- Un second moteur qui recalcule volumes, XP, adhérence ou records.
- Un processus obligatoire au démarrage de Momentum.
- Une mémoire parallèle qui duplique l’historique sportif.
- Un service qui écrit dans IndexedDB ou `localStorage` en contournant les passerelles existantes.

## Souveraineté des moteurs

Les règles déjà portées par le code restent les règles de l’assistant. Exemples confirmés dans l’architecture actuelle, sans prétendre à l’exhaustivité :

- les séances et le contexte de programme ont des passerelles dédiées (`WorkoutTrackerDB`, `WorkoutTrackerContextDB`) ;
- Garmin a sa propre base (`GarminDataDB`) ;
- l’XP vit dans `QuietQuestDB`, pas dans un calcul libre du modèle ;
- les lectures GTG sont un canal distinct (`recapGtgUnplannedReading.js`, `normalizeGtgData`) et ne doivent pas être fondues dans les volumes lorsque les règles les excluent ;
- les implications sportives passent par `sportingKnowledgeRules.js` : une règle a un domaine, des implications permises, des implications interdites et des limites.

L’assistant cite ces résultats. Il ne les reconstitue pas.

## Mémoire

Six natures, jamais mélangées dans un seul sac « faits » :

| Nature | Exemple | Peut être présentée comme |
|---|---|---|
| Donnée métier | séance du 12 mars | fait Momentum, daté |
| Conversation | le fil en cours | contexte de dialogue |
| Préférence déclarée | « évite les développés lourds » | préférence explicite |
| Habitude déduite | régularité en baisse sur 28 jours | signal analytique, pas une préférence |
| Hypothèse | fatigue possible | hypothèse, avec limite |
| Information obsolète | ancien objectif | historique révocable |

L’utilisateur peut consulter, corriger, désactiver et supprimer ce que l’assistant a mémorisé.

## Proactivité

Elle n’existe que si l’utilisateur l’active. Elle s’appuie sur les signaux de Momentum, y compris les futurs seuils de tolérance individuels, pas sur des seuils universels codés dans le prompt. Priorité, déduplication, temporisation et fréquence sont des mécanismes du service, pas des consignes espérées du modèle.

## Activation

Par défaut, l’assistant est absent : pas de processus, pas de micro, pas de modèle, pas d’import lourd dans l’application. L’activer est un choix. Le couper doit ramener Momentum à l’état sans assistant, y compris après une erreur du service.

La voix est une modalité du même assistant. « Hey Momentum » n’est pas un second cerveau, et ce mot n’existe pas dans Jarvis. Voir [09-LOCAL-AI-FEASIBILITY.md](09-LOCAL-AI-FEASIBILITY.md).

## Promesse de la première version

La première version utile n’est pas la voix ni les actions. C’est un service que l’on démarre, arrête, diagnostique et éteint sans toucher aux données, puis une conversation texte sans accès métier, puis des lectures qui appellent les moteurs existants. Le détail est dans [10-ROADMAP.md](10-ROADMAP.md).
