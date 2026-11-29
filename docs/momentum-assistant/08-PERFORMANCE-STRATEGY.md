# 08 — Stratégie de performance

Aucune baseline chiffrée n’a été produite pendant MA0. Les scripts existants (`npm run perf:baseline`, `npm run test:perf`, diagnostics `src/dev/todayDiagnostics/todayDiag.js`) sont les instruments. Les souvenirs d’optimisations passées ne sont pas des seuils.

## Invariants

Assistant désactivé, y compris « installé mais éteint » :

- le graphe Vite du démarrage n’importe pas `src/features/assistant` ;
- aucun `setInterval` de santé ;
- aucun worker assistant ;
- aucun process Python d’assistant ;
- aucun chargement d’Ollama, Whisper ou ONNX ;
- les moteurs sportifs ne sont pas appelés en plus de leur usage UI.

La différence entre « Momentum sans le dossier assistant » et « Momentum avec le code assistant présent mais éteint » doit tenir dans le bruit de mesure. Si elle ne tient pas, l’import n’est pas assez paresseux : NO-GO de la phase qui a introduit l’import.

Assistant en veille : CPU proche du repos du processus (quelques pourcents au plus, à confirmer par mesure), pas de tick analytique, micro fermé si le wake word n’est pas armé.

Assistant actif : une demande à la fois vers les moteurs lourds, annulation, réutilisation des caches et workers déjà là, timeout. Le processus séparé ne protège pas la VRAM ni le GPU partagés avec les fonds WebGL et les workers.

## Huit situations à comparer

1. Momentum seul, code assistant absent ou non importé.
2. Code présent, interrupteur off.
3. Processus en veille, sans modèle.
4. Micro ouvert, transcription armée.
5. Modèle local chargé.
6. Pendant une question qui appelle les moteurs de récap.
7. Après arrêt du processus.
8. Processus en erreur (port occupé, crash, Ollama absent).

Mesures, avec l’outillage déjà présent plus un relevé externe (Gestionnaire des tâches, `nvidia-smi`) :

- temps jusqu’à la première interaction ;
- latence médiane, P95, P99 sur la saisie de séries, le changement d’onglet, le calendrier ;
- Long Tasks ;
- CPU, RAM, VRAM, GPU ;
- coût de rendu si le diagnostic React existant est branché ;
- durée de sauvegarde (`classifySaveOutcome`, benches `bench:save`) ;
- charge au repos 30 s après la fin d’une interaction ;
- côté assistant seulement : premier token, première syllabe, nombre de processus restants après arrêt.

Scénarios : saisie rapide de séries, sauvegarde, calendrier, changement d’onglet, ouverture du récap, démarrage à froid, dix ouvertures/fermetures du service.

## Seuils

On ne fixe pas un budget absolu avant la campagne 1. Méthode :

- lancer la situation 1 trois fois, garder la médiane ;
- une régression est un écart supérieur à 15 % sur la médiane **et** supérieur à l’écart entre les trois runs, sur une métrique de la liste (démarrage, latence de saisie, sauvegarde, repos CPU) ;
- VRAM : en situation 5, documenter le pic. Si le pic laisse moins de 1 Go libres pendant que les fonds WebGL sont actifs, le profil matériel par défaut passe Whisper en CPU int8 ou réduit la taille du modèle. Ce n’est pas un échec du projet, c’est un réglage ;
- la situation 8 ne doit pas augmenter le CPU de Momentum de façon durable : l’UI affiche l’erreur et cesse de relancer.

Ces pourcentages sont une règle de décision provisoire, à réécrire avec les vrais écarts des trois runs. Ils ne sont pas une promesse de performance.

## Concurrence à surveiller

`sportXp.worker.js`, `sportRecapAggregates.worker.js`, `recapAdaptiveInsights.worker.js`, `recapDiagnostic.worker.js`, sync Garmin, workers d’images, fonds dans `src/backgrounds/`. Une question d’assistant pendant un récap ouvert doit attendre le worker ou réutiliser son dernier résultat, pas en lancer un second de même nature.

Jarvis charge Whisper au démarrage de `main()`. Ce comportement est un contre-exemple : chez Momentum, le modèle se charge à la première utilisation de la modalité, et se décharge après un délai de veille configurable.
