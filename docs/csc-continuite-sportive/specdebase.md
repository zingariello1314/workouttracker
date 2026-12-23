# MOMENTUM
## Continuité sportive, justification des journées et contextualisation analytique

**Référence du chantier :** CSC — Continuité sportive et contextualisation  
**Version :** 1.0 — Spécification de cadrage pré-audit  
**Périmètre :** Momentum Core, Sport, Calendrier, Récap, moteurs analytiques et Momentum Intelligence  
**Statut :** Investigation et conception préalables à l'implémentation  
**Autorisation initiale :** Audit en lecture seule

---

# PARTIE I — VISION, INTENTION ET PRINCIPES FONDAMENTAUX

## 1. Contexte général

Momentum dispose aujourd'hui de mécanismes permettant d'enregistrer, de restituer et d'analyser les entraînements de l'utilisateur.

Ces mécanismes exploitent notamment les séances, les exercices, les séries, les répétitions, les charges, les programmes, les historiques de performance, les sollicitations musculaires et différents indicateurs d'adhérence et de progression.

Cependant, une dimension semble insuffisamment développée ou insuffisamment intégrée : la compréhension des circonstances dans lesquelles l'utilisateur ne s'entraîne pas, modifie son entraînement ou interrompt temporairement sa pratique sportive.

Une journée sans entraînement peut correspondre à des situations fondamentalement différentes :

- Un repos initialement programmé.
- Un repos déplacé.
- Un repos supplémentaire volontaire.
- Une maladie.
- Une blessure.
- Une fatigue physique ou mentale.
- Un manque de motivation.
- Une contrainte personnelle.
- Une séance reportée.
- Une interruption volontaire.
- Une absence dont le motif reste inconnu.

Ces situations ne doivent pas nécessairement produire les mêmes conséquences analytiques.

Le chantier ne consiste donc pas simplement à ajouter des catégories de justification dans le calendrier. Il consiste à permettre à Momentum de comprendre la continuité sportive de l'utilisateur, y compris durant les périodes pendant lesquelles aucun entraînement n'est enregistré.

## 2. Problèmes remontés par l'utilisateur

### 2.1. Fiabilité des justifications historiques

L'utilisateur constate que ses séances, exercices, séries et performances historiques restent correctement conservés malgré les nombreuses évolutions du code de Momentum.

En revanche, certaines justifications de journées, notamment les repos, semblent disparaître au fil de ces évolutions.

L'utilisateur ne considère pas nécessairement qu'il s'agit d'un problème de persistance classique lors d'un rechargement de page. Il soupçonne davantage un problème lié aux évolutions du logiciel, aux migrations, aux recalculs, aux changements de structure ou à la manière dont ces données sont conservées et retrouvées.

Cette situation réduit sa confiance dans le système et le dissuade de renseigner précisément ses absences.

Il faut déterminer si les données sont réellement supprimées, écrasées, devenues inaccessibles, mal interprétées ou simplement non affichées.

### 2.2. Identification automatique des repos

L'utilisateur suit notamment un programme organisé selon une structure ABC – repos – ABC.

Il estime qu'un mécanisme de reconnaissance automatique des repos devrait déjà exister, notamment lors de la clôture d'une semaine.

Il constate néanmoins que les repos historiques ne semblent pas être automatiquement renseignés de manière fiable.

Il faut vérifier si cette fonctionnalité existe réellement, si elle est complète, si elle est active, si ses résultats sont persistés et pourquoi son comportement observable ne correspond pas aux attentes.

### 2.3. Compréhension des déplacements de repos

Momentum doit être capable de distinguer un non-respect du programme d'une simple réorganisation de celui-ci.

Une semaine comprenant six séances correctement réalisées et un repos déplacé ne doit pas être interprétée comme une semaine comportant une séance manquée.

### 2.4. Faible exploitation apparente des justifications

L'utilisateur ignore dans quelle mesure les justifications actuelles sont réellement exploitées par les moteurs analytiques.

Il soupçonne que certaines catégories, notamment la maladie, n'ont que peu ou pas de conséquences sur les analyses produites.

Il faut vérifier cette hypothèse dans le code, sans la considérer comme un fait établi.

### 2.5. Interprétation insuffisante des interruptions et reprises

Une interruption de plusieurs jours liée à une maladie devrait modifier la manière dont Momentum interprète les absences, les écarts au programme, les variations de volume et les performances de reprise.

Il faut éviter qu'une même maladie génère plusieurs analyses négatives indépendantes décrivant en réalité les conséquences du même événement.

## 3. Objectif fondamental

Faire évoluer Momentum d'un système principalement capable de mesurer l'activité sportive vers un système capable de comprendre la trajectoire sportive contextualisée de l'utilisateur.

Le système doit être capable de répondre à plusieurs questions distinctes :

- Qu'était-il prévu de réaliser ?
- Qu'a réellement réalisé l'utilisateur ?
- Qu'est-ce qui n'a pas été réalisé ?
- Qu'est-ce qui a été déplacé, adapté ou interrompu ?
- Quel contexte explique éventuellement ces écarts ?
- Quelles conséquences sportives sont objectivement observables ?
- Quelles conclusions doivent être nuancées, différées ou écartées ?
- Comment évoluent les performances après une interruption ?
- Quel est le niveau de certitude de chaque interprétation ?

## 4. Principes non négociables

### P01 — Protection absolue du patrimoine sportif

Ne pas modifier, refondre, déplacer ou fragiliser le système de persistance des séances existantes pour résoudre le problème des justifications.

Les données historiques d'entraînement constituent un patrimoine critique.

Toute intervention ultérieure devra démontrer l'absence d'altération des séances, exercices, séries, répétitions, charges, dates et autres données existantes.

### P02 — Les faits ne doivent jamais être réécrits par leur contexte

Une justification explique une donnée sportive. Elle ne doit pas falsifier cette donnée.

Une séance manquée pour maladie reste une séance non réalisée.

Une diminution réelle du volume reste une diminution réelle du volume.

La contextualisation doit modifier l'interprétation, non la réalité enregistrée.

### P03 — Inconnu ne signifie pas zéro

Une journée sans entraînement ne constitue pas une mesure de performance nulle.

Une absence non justifiée ne constitue pas automatiquement un manque de motivation.

Une absence de données ne constitue pas automatiquement une absence d'activité réelle.

### P04 — Priorité à l'autorité utilisateur

Une justification explicitement renseignée par l'utilisateur ne doit jamais être écrasée silencieusement par une déduction automatique.

### P05 — Traçabilité

Toute interprétation significative doit pouvoir être reliée à ses données sources, à son origine et aux règles ayant conduit à sa production.

### P06 — Absence de double comptage

Un même événement ne doit pas être comptabilisé plusieurs fois simplement parce qu'il affecte plusieurs dimensions analytiques.

### P07 — Cohérence transversale

Le calendrier, le programme, le Récap, les analyses, les feedbacks et Momentum Intelligence doivent exploiter des interprétations compatibles.

### P08 — Réversibilité

L'utilisateur doit pouvoir corriger, confirmer, modifier ou supprimer une justification et contester une déduction automatique.

### P09 — Préservation historique

Une évolution du programme actuel ne doit pas réécrire rétroactivement les obligations sportives des périodes anciennes.

### P10 — Pas de conclusions médicales injustifiées

Momentum peut contextualiser une interruption déclarée pour maladie ou blessure et mesurer des performances observées.

Il ne doit pas diagnostiquer une pathologie, déterminer une guérison médicale ou considérer automatiquement qu'une reprise sportive est sans risque.

### P11 — Pas de duplication architecturale inutile

Réutiliser les moteurs, données, contrats et infrastructures existants lorsqu'ils sont adaptés.

Ne pas créer un second système de vérité sportive indépendant.

### P12 — Aucune hypothèse présentée comme une preuve

Les fonctionnalités supposées existantes doivent être vérifiées dans le code.

Les propositions de cette spécification ne doivent pas être confondues avec l'état actuel du logiciel.

---

# PARTIE II — AUDIT EXHAUSTIF DE L'EXISTANT

## 5. Mission initiale de Cursor

Avant toute modification, réaliser un audit transversal de Momentum.

Ne pas se limiter aux fichiers, moteurs ou composants explicitement nommés dans cette spécification.

Découvrir également les mécanismes connexes dont l'utilisateur et ChatGPT pourraient ignorer l'existence.

Pour chaque fonctionnalité identifiée, préciser :

- Son emplacement dans l'interface.
- Les fichiers concernés.
- Les composants et fonctions impliqués.
- Ses données d'entrée.
- Ses données de sortie.
- Son stockage.
- Ses dépendances.
- Ses consommateurs.
- Ses conditions d'exécution.
- Ses limitations.
- Sa couverture de tests.
- Son comportement réellement démontré.

Distinguer systématiquement :

1. Fonctionnalité présente et opérationnelle.
2. Fonctionnalité présente mais partiellement opérationnelle.
3. Fonctionnalité présente mais non connectée.
4. Fonctionnalité présente mais inactive ou inaccessible.
5. Fonctionnalité défectueuse.
6. Fonctionnalité absente.
7. Fonctionnalité dont l'état ne peut pas être déterminé avec les preuves disponibles.

## 6. Inventaire exhaustif des justifications existantes

Examiner Sport → Calendrier ainsi que tout autre emplacement permettant de qualifier une journée.

Identifier la liste exacte des motifs actuellement disponibles.

Ne pas supposer que cette liste se limite à repos, flemme, maladie et autre.

Pour chaque motif réellement découvert, documenter :

- Son identifiant interne.
- Son libellé visible.
- Sa définition fonctionnelle.
- Ses variantes éventuelles.
- Son origine manuelle ou automatique.
- Les conditions dans lesquelles il peut être sélectionné.
- Les conditions dans lesquelles il est refusé.
- Son comportement lorsqu'une séance existe déjà.
- Son comportement lorsqu'une séance est ajoutée ultérieurement.
- Son stockage.
- Sa durée de conservation.
- Son éventuelle représentation dans d'autres onglets.
- Les moteurs qui le consomment.
- Les calculs qu'il modifie.
- Les analyses qu'il déclenche.
- Les analyses qu'il neutralise.
- Ses conséquences éventuelles sur les scores, XP, défis, séries de régularité et autres mécanismes existants.
- Ses interactions avec les autres motifs.

Identifier également les motifs définis dans le code mais absents de l'interface, les anciens motifs encore présents dans les données historiques et les catégories obsolètes.

Produire une matrice exhaustive « justification × consommateur × effet réel ».

Une catégorie affichée dans le calendrier mais jamais consommée par un moteur analytique doit être explicitement identifiée comme telle.

## 7. Audit de la persistance

Cartographier intégralement le cycle de vie d'une justification.

Examiner notamment :

- Les bases IndexedDB.
- Les stores concernés.
- Les éventuels stockages localStorage ou sessionStorage.
- Les états React.
- Les caches.
- Les workers.
- Les éventuels services backend.
- Les mécanismes de synchronisation.
- Les mécanismes d'import/export.
- Les sauvegardes et restaurations.
- Les migrations de schéma.
- Les mécanismes d'initialisation et de réinitialisation.

Identifier la source de vérité réelle.

Déterminer si une justification est enregistrée comme donnée durable, comme donnée dérivée, comme propriété du calendrier, comme état temporaire ou selon un autre modèle.

Vérifier si les justifications peuvent disparaître à la suite :

- D'un changement de version.
- D'une migration IndexedDB.
- D'une modification de structure.
- D'une initialisation.
- D'une modification du programme.
- D'un changement de semaine.
- D'un recalcul automatique.
- D'un changement de fuseau horaire.
- D'une modification de clé de date.
- D'une invalidation de cache.
- D'une restauration.
- D'une synchronisation.
- D'une modification de l'origine locale de l'application.
- D'un changement de port ou de domaine.
- D'une modification des identifiants internes.
- D'un nettoyage de données considéré à tort comme obsolète.

Cette liste n'est pas exhaustive. Rechercher toute autre cause techniquement plausible dans l'architecture réelle.

### 7.1. Comparaison avec la persistance des séances

Examiner en lecture seule les garanties dont bénéficient les séances historiques.

Identifier les différences de cycle de vie entre les séances et les justifications.

Expliquer précisément pourquoi les premières semblent survivre aux évolutions du logiciel alors que les secondes pourraient ne pas bénéficier des mêmes garanties.

Cette comparaison n'autorise aucune modification du stockage des séances.

### 7.2. Recherche de données historiques récupérables

Déterminer si d'anciennes justifications existent encore dans :

- Des stores actifs.
- Des stores anciens.
- Des structures migrées.
- Des sauvegardes.
- Des exports.
- Des données orphelines.
- Des représentations historiques devenues incompatibles.

Ne supprimer, ne migrer et ne restaurer aucune donnée pendant cet audit.

Si certaines justifications semblent définitivement perdues, expliquer les limites des preuves disponibles.

Ne jamais recréer artificiellement un ancien motif manuel en prétendant l'avoir retrouvé.

## 8. Audit de la résolution automatique des repos

Identifier tous les mécanismes existants relatifs aux jours de repos.

Examiner :

- La définition d'un repos.
- La reconnaissance d'un repos programmé.
- La reconnaissance d'un repos déplacé.
- La clôture d'une journée.
- La clôture d'une semaine.
- La clôture d'un cycle.
- Les déclencheurs automatiques.
- Les éventuels traitements lors de l'ouverture de l'application.
- Les traitements rétroactifs.
- Les traitements de rattrapage.
- Les mécanismes de persistance des résultats.
- Les mécanismes de correction utilisateur.

Vérifier si l'identification automatique dépend d'un événement qui pourrait ne jamais se produire lorsque l'application est fermée.

Vérifier notamment le cas d'une application non ouverte pendant plusieurs jours ou semaines.

Déterminer si Momentum sait rattraper les semaines précédentes non traitées.

Distinguer une simple reconnaissance visuelle d'un repos d'une véritable résolution historique exploitable par les analyses.

## 9. Audit du programme et de son historique

Identifier comment Momentum représente :

- Les programmes actifs.
- Les anciennes versions de programmes.
- Les jours programmés.
- Les jours de repos.
- Les séances A, B, C ou équivalentes.
- Les exercices composant chaque séance.
- Les changements de programme.
- Les reports.
- Les séances libres.
- Les séances partielles.
- Les séances supplémentaires.
- Les cycles non hebdomadaires.

Déterminer si le système possède une représentation historique fiable du programme applicable à chaque date.

Vérifier si les analyses anciennes sont recalculées à partir du programme actuel.

Si aucun historique suffisamment fiable n'existe, documenter cette limitation avant de proposer une résolution rétroactive.

## 10. Audit exhaustif des consommateurs analytiques

Examiner en priorité Sport → Récap → Analyses.

Ne pas limiter l'investigation à cet emplacement.

Rechercher tous les consommateurs directs et indirects des justifications, des jours sans entraînement, des repos et des interruptions.

Examiner notamment, sous réserve de leur existence et de leur état actuel :

- userTrainingState.
- recapProgramCoachAnalysis.
- recapMuscleLoadEngine.
- Les moteurs prévu/réalisé.
- Les moteurs d'adhérence.
- Les moteurs de progression.
- Les moteurs de fréquence.
- Les moteurs de récupération.
- Le ledger musculaire.
- Les analyses par exercice.
- Les analyses par séance.
- Les analyses par groupe musculaire.
- Les analyses de régularité.
- Les feedbacks.
- Les recommandations.
- Les systèmes de scoring.
- Les systèmes d'XP.
- Les défis.
- Les éventuelles séries de continuité.
- Les alertes.
- Les moteurs de prédiction.
- Momentum Intelligence.
- Les composants mobiles concernés.

Rechercher également les moteurs non nommés ici.

Pour chaque analyse existante, déterminer :

1. Ce qu'elle mesure.
2. Ce qu'elle prétend interpréter.
3. Les données qu'elle utilise réellement.
4. Sa formule ou sa logique exacte.
5. La manière dont elle traite les jours sans entraînement.
6. La manière dont elle traite les repos.
7. La manière dont elle traite chaque justification disponible.
8. Ses hypothèses implicites.
9. Les cas dans lesquels elle peut devenir trompeuse.
10. Ses éventuels doublons avec d'autres analyses.
11. Ses conditions de déclenchement et de suppression.
12. Ses dépendances aux fenêtres temporelles.

Produire une cartographie complète des analyses impactées, y compris celles dont nous n'avons pas connaissance actuellement.

## 11. Audit des mécanismes de propagation

Lorsqu'une justification est créée, modifiée ou supprimée, déterminer ce qui se produit réellement.

Examiner :

- La confirmation de persistance.
- La mise à jour du calendrier.
- Les événements de notification.
- Les versions de données.
- Les caches.
- Les workers.
- Les recalculs.
- Les mémorisations de résultats.
- Les états obsolètes.
- Les risques de concurrence.
- Les changements de période.
- Les autres onglets ouverts.
- Les éventuelles synchronisations entre appareils.

Vérifier si une justification correctement enregistrée peut rester sans effet analytique à cause d'un résultat mis en cache ou d'une absence d'invalidation.

## 12. Audit des tests existants

Identifier les tests unitaires, d'intégration, end-to-end et de non-régression relatifs au périmètre.

Distinguer les tests qui vérifient réellement le comportement utilisateur des tests qui vérifient uniquement des fonctions isolées.

Identifier les scénarios non couverts.

Ne pas considérer un mécanisme comme opérationnel uniquement parce qu'une fonction portant un nom évocateur existe dans le code.

---

# PARTIE III — MODÈLE CONCEPTUEL CIBLE

## 13. Séparer les dimensions d'une journée

Ne pas représenter nécessairement une journée sportive par un unique statut exclusif.

Une journée peut simultanément être :

- Un jour de repos prévu.
- Une journée comprise dans un épisode de maladie.
- Une journée sans séance principale.
- Une journée comportant quelques séries GTG.
- Une journée dont le contexte a été renseigné manuellement.

Ces informations ne sont pas contradictoires.

Étudier un modèle distinguant au minimum les dimensions suivantes.

### D1 — Intention initiale

Ce que le programme historique prévoyait.

### D2 — Activité réellement enregistrée

Ce que l'utilisateur a effectivement réalisé.

### D3 — Résolution sportive

Séance réalisée, partielle, déplacée, manquée, repos prévu, repos déplacé ou autre état pertinent.

### D4 — Contexte

Maladie, fatigue, blessure, contrainte, motivation ou autre motif.

### D5 — Origine de l'information

Déclaration utilisateur, déduction automatique, import ou autre origine existante.

### D6 — Niveau de résolution

Confirmé, déduit, ambigu, non renseigné ou autre état justifié.

### D7 — Portée

Journée entière, séance, exercice, groupe musculaire, période ou autre portée pertinente.

### D8 — Historique de modification

Création, correction, confirmation, suppression volontaire et provenance.

Ce modèle est conceptuel. Cursor doit examiner les structures existantes avant de proposer sa traduction technique.

## 14. Distinguer données sources et données dérivées

Les déclarations explicites de l'utilisateur constituent des données sources.

Les interprétations automatiques constituent des données dérivées, sauf mécanisme de confirmation explicite.

Une déduction automatique doit rester identifiable comme telle, même lorsqu'elle est conservée durablement.

Étudier la manière de préserver :

- Les données sources.
- Les résultats de résolution.
- Les corrections utilisateur.
- La version des règles de résolution.
- Les dépendances aux données historiques.
- Les raisons ayant conduit à une interprétation.

Un recalcul ne doit pas effacer une déclaration manuelle.

Une évolution d'algorithme ne doit pas faire disparaître silencieusement un repos précédemment résolu.

## 15. Taxonomie des justifications

La liste suivante constitue une proposition initiale à confronter à l'existant.

| Catégorie | Sous-catégories ou distinctions possibles |
|---|---|
| Repos | Programmé, déplacé, supplémentaire |
| Santé | Maladie, blessure, douleur, gêne |
| Fatigue | Physique, mentale, générale |
| Motivation | Manque d'envie, difficulté de régularité |
| Organisation | Manque de temps, obligations, travail |
| Conditions extérieures | Déplacement, matériel, environnement |
| Pause volontaire | Vacances, interruption choisie |
| Autre | Motif personnalisé |
| Inconnu | Absence non renseignée |

Cursor doit étudier les catégories supplémentaires qui pourraient être pertinentes au regard des fonctionnalités déjà présentes dans Momentum.

Ne pas multiplier les catégories si elles n'apportent aucune différence fonctionnelle ou analytique.

Pour chaque catégorie proposée, définir :

- Sa signification exacte.
- Sa différence avec les catégories proches.
- Les données complémentaires éventuellement nécessaires.
- Sa portée.
- Son caractère temporaire ou durable.
- Les analyses auxquelles elle doit contribuer.
- Les analyses qu'elle ne doit pas influencer.
- Ses effets sur l'adhérence.
- Ses effets sur la continuité.
- Ses effets sur la récupération.
- Ses effets sur les recommandations.
- Ses risques de mauvaise interprétation.
- Les conditions dans lesquelles elle doit rester neutre.

Produire une matrice cible exhaustive.

## 16. Ne pas confondre motif et traitement analytique

Une catégorie de justification ne doit pas nécessairement imposer une conséquence uniforme.

Une blessure à la main peut empêcher les tractions tout en permettant certains exercices de jambes.

Une maladie peut entraîner une interruption complète ou une séance adaptée.

Un déplacement peut empêcher l'accès à certains équipements sans empêcher toute activité sportive.

Une fatigue peut conduire à un repos supplémentaire ou à une diminution du volume.

Le traitement analytique doit donc prendre en compte la portée réelle de la contrainte, lorsque cette information est disponible.

En l'absence d'information suffisante, ne pas inventer cette portée.

---

# PARTIE IV — RÉSOLUTION INTELLIGENTE DES REPOS ET DES CYCLES

## 17. Objectif

Comprendre la structure du programme réellement suivi, plutôt que comparer mécaniquement chaque date à un calendrier fixe.

Le système doit distinguer :

- L'adhérence au contenu du programme.
- L'adhérence aux dates prévues.
- L'adhérence à l'ordre des séances.
- L'adhérence au volume prévu.
- L'adhérence aux temps de récupération.
- La réalisation globale du cycle.

Ces dimensions doivent rester distinctes.

## 18. Cas de référence : programme ABC – repos – ABC

### Cas R01 — Semaine conforme

Prévu : A B C R A B C  
Réalisé : A B C — A B C

Résultat attendu :

- Six séances réalisées sur six.
- Repos du jeudi identifié.
- Aucune séance manquée.
- Aucune intervention utilisateur nécessaire si la résolution est suffisamment certaine.

### Cas R02 — Repos déplacé au mercredi

Prévu : A B C R A B C  
Réalisé : A B — C A B C

Résultat attendu :

- Six séances réalisées.
- Repos déplacé du jeudi au mercredi.
- Programme intégralement réalisé.
- Écart de calendrier identifiable.
- Absence de fausse pénalisation pour une séance C prétendument manquée.

### Cas R03 — Repos déplacé à la fin de la semaine

Prévu : A B C R A B C  
Réalisé : A B C A B C —

Résultat attendu :

- Reconnaissance du cycle complet.
- Repos déplacé au dimanche.
- Analyse distincte des six journées consécutives d'entraînement.
- Pas de conclusion automatique selon laquelle cette organisation est bénéfique ou dangereuse.

### Cas R04 — Deux journées sans entraînement

Prévu : A B C R A B C  
Réalisé : A B — C A — B

Résultat attendu :

- Cinq séances réalisées.
- Identification d'un repos probable si les preuves le permettent.
- Identification d'une séance potentiellement manquante ou reportée.
- Conservation de l'ambiguïté lorsque les preuves sont insuffisantes.
- Possibilité de correction utilisateur.

Ne pas considérer automatiquement le premier jour vide comme le repos et le second comme l'absence.

### Cas R05 — Maladie durant un repos prévu

Un épisode de maladie couvre plusieurs journées, dont le jeudi initialement prévu comme repos.

Résultat attendu :

- Conservation de l'information « repos prévu ».
- Conservation du contexte « maladie ».
- Comptabilisation correcte des seules séances effectivement affectées.
- Aucun double comptage de la journée.

### Cas R06 — Repos suivi d'une séance ajoutée tardivement

Une journée a été identifiée comme repos. Une séance y est ensuite ajoutée rétrospectivement.

Résultat attendu :

- Réévaluation des données dérivées.
- Préservation des déclarations manuelles.
- Signalement d'un conflit si nécessaire.
- Recalcul des analyses dépendantes.

### Cas R07 — Séance reportée au cycle suivant

Une séance prévue le dimanche est réalisée le lundi suivant.

Résultat attendu :

- Examiner s'il s'agit d'un report ou d'une séance du nouveau cycle.
- Ne pas attribuer automatiquement la même séance aux deux cycles.
- Préserver l'écart calendaire.
- Laisser l'utilisateur trancher si l'association est ambiguë.

## 19. Stratégie de résolution

Étudier un mécanisme capable d'associer les séances prévues aux séances réellement réalisées.

Les critères potentiels comprennent :

- L'identité de la séance.
- La version du programme.
- L'ordre des séances.
- Leur composition.
- Leur date.
- Les reports explicites.
- Les habitudes historiques.
- Les repos programmés.
- Les justifications existantes.
- Les limites du cycle.

Ne pas utiliser uniquement la similarité du nom d'une séance.

Ne pas associer une même séance réalisée à plusieurs obligations prévues.

Ne pas forcer une correspondance lorsque plusieurs interprétations sont plausibles.

Cursor doit comparer les approches possibles, notamment les règles déterministes, l'alignement de séquences et les mécanismes déjà présents.

Privilégier une solution explicable, reproductible, testable et compatible avec l'architecture existante.

Aucune dépendance à un LLM ne doit être nécessaire pour les résolutions déterministes fondamentales.

## 20. Gestion de la certitude

Étudier plusieurs niveaux de résolution :

- Déclaration manuelle.
- Confirmation manuelle d'une proposition.
- Déduction automatique fortement étayée.
- Déduction probable.
- Situation ambiguë.
- Situation non résolue.

Ne pas afficher de pourcentage de confiance artificiellement précis si celui-ci ne repose sur aucune calibration réelle.

Chaque proposition automatique doit pouvoir expliquer les éléments qui la soutiennent.

Exemple :

« Repos déplacé au mercredi : la séance C initialement prévue ce jour-là a été réalisée le jeudi, et les six séances du cycle sont présentes. »

## 21. Clôture et rattrapage des cycles

Le système doit pouvoir résoudre les cycles terminés, y compris lorsque Momentum n'était pas ouvert au moment de leur clôture.

Étudier :

- La clôture hebdomadaire.
- La clôture de cycles personnalisés.
- Le traitement des cycles anciens non résolus.
- La réouverture logique d'un cycle après correction.
- Le recalcul ciblé.
- L'idempotence.
- Les frontières entre cycles.
- Les données historiques insuffisantes.

Ne pas déduire massivement des repos sur tout l'historique sans validation préalable des règles et mesure de leur fiabilité.

---

# PARTIE V — INTRODUCTION DES ÉPISODES CONTEXTUELS

## 22. Objectif

Ne plus obliger l'utilisateur à renseigner indépendamment chaque journée lorsqu'une même cause concerne plusieurs jours.

Introduire, si l'existant le permet, une représentation d'épisode contextuel.

Exemples :

- Maladie de six jours.
- Blessure affectant plusieurs semaines.
- Déplacement de quatre jours.
- Période de fatigue.
- Pause volontaire.

## 23. Informations potentielles d'un épisode

Étudier les champs suivants :

- Identifiant stable.
- Catégorie principale.
- Catégories complémentaires.
- Date de début.
- Date de fin facultative.
- État en cours ou terminé.
- Notes facultatives.
- Origine.
- Portée.
- Journées concernées.
- Séances affectées.
- Exercices éventuellement affectés.
- Date de première reprise observée.
- Historique des modifications.

Ne pas imposer la saisie de données médicales détaillées.

Les informations supplémentaires doivent rester facultatives et proportionnées à leur utilité sportive.

## 24. Distinction des différentes temporalités

Ne pas confondre :

- La durée déclarée de la maladie.
- La durée sans entraînement.
- La durée depuis la dernière séance.
- Le nombre de séances prévues affectées.
- La durée avant la première reprise.
- La durée avant le retour aux performances de référence.

Ces valeurs peuvent être différentes.

Une maladie de six jours ne correspond pas nécessairement à six séances manquées.

La fin déclarée d'une maladie ne correspond pas nécessairement à la date de reprise sportive.

## 25. Gestion des épisodes

Prévoir conceptuellement :

- Création sur une journée.
- Création sur une période.
- Épisode sans date de fin connue.
- Prolongation.
- Raccourcissement.
- Correction rétroactive.
- Fusion d'épisodes.
- Séparation d'un épisode.
- Suppression volontaire.
- Chevauchement de plusieurs épisodes.
- Exception sur une journée particulière.
- Association avec des séances réalisées pendant l'épisode.

Toute opération doit préserver la cohérence des données sources.

Ne pas fusionner automatiquement deux épisodes uniquement parce qu'ils possèdent le même motif et des dates proches.

## 26. Épisodes traversant plusieurs fenêtres temporelles

Un épisode de maladie couvrant deux semaines doit rester un événement unique.

Chaque fenêtre analytique doit mesurer uniquement la portion de l'épisode qui la concerne, tout en pouvant accéder à son contexte global.

Ne pas créer artificiellement deux maladies parce qu'une frontière hebdomadaire sépare leurs journées.

---

# PARTIE VI — ADHÉRENCE ET INTERPRÉTATION DU PROGRAMME

## 27. Conserver les indicateurs bruts

L'adhérence brute doit rester disponible.

Exemple :

24 séances prévues.  
17 séances réalisées.  
5 séances non réalisées pendant une maladie.  
2 autres séances non réalisées.

Adhérence brute :

17 / 24 = 70,83 %.

Cette information ne doit pas être remplacée silencieusement par un indicateur plus favorable.

## 28. Introduire une adhérence contextualisée

Étudier un indicateur complémentaire permettant d'évaluer le respect du programme en dehors de certaines contraintes identifiées.

Dans l'exemple précédent, si les cinq séances affectées par la maladie sont exclues du dénominateur contextualisé :

17 / 19 = 89,47 %.

Cette formule constitue une proposition de travail, non une formule définitivement validée.

Cursor doit étudier :

- Les formules existantes.
- Les unités utilisées.
- Les séances partielles.
- Les séances supplémentaires.
- Les reports.
- Les séances remplacées.
- Les motifs multiples.
- Les contraintes partielles.
- Les dénominateurs nuls.
- Les changements de programme.
- Les périodes historiques incomplètes.

Si aucune séance éligible n'existe, retourner un état non applicable plutôt qu'un score artificiel de 0 % ou 100 %.

## 29. Définir les règles par motif

Ne pas considérer que toute justification doit neutraliser une absence.

Étudier une politique différenciée.

Un repos programmé n'est normalement pas une obligation d'entraînement.

Une maladie peut justifier une exclusion de certaines obligations dans un indicateur contextualisé.

Un manque de motivation peut rester pertinent pour l'analyse de l'adhérence comportementale.

Un manque de temps peut être pertinent pour l'analyse de la compatibilité du programme avec les contraintes de vie.

Un repos supplémentaire peut constituer une adaptation pertinente, mais ne doit pas être automatiquement présenté comme une décision optimale.

Produire plusieurs politiques possibles si nécessaire, avec leurs avantages, limites et conséquences.

Ne pas introduire de pondérations arbitraires sans justification.

## 30. Comptabilité des obligations sportives

Étudier un modèle permettant de distinguer :

- Obligations initialement prévues.
- Obligations réalisées.
- Obligations partiellement réalisées.
- Obligations reportées.
- Obligations remplacées.
- Obligations affectées par une contrainte.
- Obligations non réalisées sans motif connu.
- Obligations restant à résoudre.

Garantir qu'une même obligation ne puisse pas être comptée plusieurs fois.

Les séances supplémentaires doivent être identifiées séparément et ne pas masquer automatiquement les séances prévues manquées.

---

# PARTIE VII — CONTEXTUALISATION DES ANALYSES EXISTANTES

## 31. Principe général

L'intégration ne doit pas se limiter à modifier quelques formulations textuelles.

Il faut déterminer si le contexte doit intervenir :

- Dans les données d'entrée.
- Dans les populations comparées.
- Dans les dénominateurs.
- Dans les seuils.
- Dans les fenêtres d'observation.
- Dans les conditions de déclenchement.
- Dans les scores.
- Dans la hiérarchisation.
- Dans la déduplication.
- Dans les formulations.
- Dans les recommandations.

## 32. Classification des analyses

Pour chaque analyse existante, attribuer une ou plusieurs politiques.

| Politique | Comportement |
|---|---|
| Conservation | Le résultat brut reste pertinent |
| Contextualisation | Le résultat est conservé mais expliqué |
| Ajustement | Le calcul nécessite une adaptation justifiée |
| Segmentation | La période doit être divisée en phases |
| Report | L'analyse doit attendre davantage de données |
| Suppression conditionnelle | La conclusion serait trompeuse dans ce contexte |
| Regroupement | Le constat appartient à un événement plus global |
| Nouvelle analyse | Le contexte rend possible une analyse inexistante |

Cette classification doit être réalisée à partir de l'inventaire réel des analyses.

## 33. Matrice initiale de comportement

| Domaine | Comportement cible envisagé |
|---|---|
| Volume réalisé | Conservation des faits |
| Répétitions | Conservation des faits |
| Charges | Conservation des faits |
| Fréquence réelle | Conservation et contextualisation |
| Prévu/réalisé | Contextualisation des écarts |
| Adhérence | Distinction brute/contextualisée |
| Régularité | Distinction interruption/décrochage |
| Progression | Comparaisons adaptées |
| Stagnation | Vérification des périodes sans mesure |
| Régression | Prudence après interruption |
| Récupération | Distinction repos/maladie |
| Sollicitation musculaire | Conservation du ledger réel |
| Recommandations | Adaptation aux contraintes connues |
| Prévisions | Réévaluation de la fiabilité |
| Feedbacks | Formulations contextualisées |

Cursor doit compléter cette matrice avec toutes les analyses réellement découvertes.

## 34. Exemples de transformations attendues

### Exemple A — Absence liée à une maladie

À éviter :

« Tu as manqué cinq séances cette semaine. Ta régularité se dégrade. »

À privilégier :

« Ton programme a été interrompu pendant une période de maladie. Cinq séances prévues ont été affectées. Cette interruption explique une partie de la diminution du volume enregistré. »

### Exemple B — Repos déplacé

À éviter :

« Tu n'as pas réalisé ta séance C mercredi. »

À privilégier :

« Ta séance C a été réalisée jeudi. Ton repos a été déplacé au mercredi et le contenu du cycle a été intégralement réalisé. »

### Exemple C — Reprise des tractions

À éviter :

« Après deux séances manquées, ton volume de tractions a diminué de 20 %. »

À privilégier, si le contexte et les données le permettent :

« Lors de ta première séance de tractions après l'interruption liée à la maladie, tu as réalisé 80 % de ton volume de référence avant l'interruption. »

### Exemple D — Reprise volontairement adaptée

À éviter :

« Tu as perdu 20 % de ta force. »

À privilégier :

« Le volume réalisé est inférieur de 20 % à ta référence. Les données disponibles ne permettent pas de déterminer si cette diminution correspond à une adaptation volontaire ou à une diminution de tes capacités. »

## 35. Analyses comportementales

Ne pas déduire une baisse de motivation d'une absence dont le motif déclaré est une maladie.

Ne pas déduire une absence de discipline d'un repos programmé ou déplacé.

Ne pas déduire une contrainte de santé d'une simple diminution du volume.

Ne pas présenter une absence non renseignée comme une absence injustifiée au sens moral ou comportemental.

Le système doit distinguer ce qu'il sait de ce qu'il ignore.

---

# PARTIE VIII — ANALYSES DE REPRISE APRÈS INTERRUPTION

## 36. Objectif

Construire une compréhension longitudinale de la reprise sportive.

La reprise ne doit pas être analysée uniquement comme une comparaison entre deux séances éloignées dans le temps.

Étudier quatre phases :

1. Référence avant interruption.
2. Interruption.
3. Premières séances de reprise.
4. Stabilisation ou évolution ultérieure.

## 37. Construction de la référence

Éviter de prendre systématiquement la dernière séance avant interruption comme unique référence.

Étudier des références fondées sur plusieurs séances comparables.

Comparer notamment :

- Dernière séance comparable.
- Moyenne récente.
- Médiane récente.
- Référence robuste.
- Tendance antérieure.
- Autres méthodes déjà utilisées dans Momentum.

La méthode doit tenir compte de la quantité et de la qualité des données.

Ne pas inventer une référence si l'historique est insuffisant.

## 38. Comparabilité des performances

Examiner les paramètres réellement disponibles dans Momentum.

Notamment :

- Identité de l'exercice.
- Variante.
- Charge.
- Répétitions.
- Séries.
- Durée isométrique.
- Assistance.
- Temps de repos, lorsqu'il est disponible et fiable.
- Ordre dans la séance.
- Difficulté.
- Conditions d'exécution.
- Structure de la séance.

Respecter les exclusions analytiques déjà définies dans Momentum, notamment concernant les données qui ne doivent pas être utilisées ou dont la fiabilité est insuffisante.

Ne pas introduire le RPE comme donnée nécessaire sans réexaminer les décisions existantes.

## 39. Dimensions de la reprise

Étudier les indicateurs suivants, selon les données disponibles.

### 39.1. Reprise du volume

Volume réalisé après interruption comparé à une référence antérieure.

### 39.2. Reprise de la charge

Évolution des charges ou résistances utilisées dans des conditions comparables.

### 39.3. Reprise des premières séries

Comparer les premières séries lorsque cette comparaison apporte une information pertinente.

### 39.4. Maintien de performance

Observer la distribution des performances entre les séries.

### 39.5. Reprise de la fréquence

Mesurer le retour à la fréquence habituelle d'entraînement.

### 39.6. Reprise par exercice

Identifier les exercices pour lesquels les performances de référence sont retrouvées ou non encore retrouvées.

### 39.7. Reprise par groupe musculaire

Exploiter les données musculaires existantes pour étudier la reprise des sollicitations.

### 39.8. Reprise du programme

Observer le retour à la structure habituelle du programme.

### 39.9. Reprise de la dynamique de progression

Distinguer le retour à une performance antérieure de la reprise d'une tendance de progression.

### 39.10. Stabilité de la reprise

Éviter de conclure à un retour durable au niveau précédent sur la base d'une seule séance exceptionnelle.

## 40. Indicateurs de durée

Étudier la pertinence des mesures suivantes :

- Temps entre la dernière séance et la reprise.
- Nombre de séances nécessaires pour retrouver la référence.
- Nombre de sollicitations nécessaires par exercice.
- Temps calendaire avant retour à la référence.
- Temps avant stabilisation.
- Évolution des performances au fil des séances.

Ne pas assimiler le retour du volume à un retour complet de la force, de l'endurance ou de l'état de santé.

## 41. Gestion des reprises non linéaires

La reprise peut être irrégulière.

Une première séance peut retrouver la référence, puis être suivie d'une séance moins performante.

Un exercice peut retrouver son volume habituel avant un autre.

Une nouvelle interruption peut survenir avant la stabilisation.

Le moteur doit pouvoir représenter ces situations sans imposer une progression artificiellement linéaire.

## 42. Conditions de déclenchement

Ne pas déclencher une analyse de reprise approfondie après chaque repos ordinaire.

Étudier les critères permettant de distinguer :

- Repos normal.
- Interruption inhabituelle.
- Épisode contextualisé.
- Interruption significative pour un exercice.
- Interruption significative pour un groupe musculaire.
- Reprise nécessitant un suivi.

Ces critères doivent être justifiés et compatibles avec la fréquence habituelle de l'utilisateur.

Une interruption de trois jours peut être importante pour un exercice réalisé quotidiennement et insignifiante pour un exercice réalisé une fois par semaine.

---

# PARTIE IX — ANALYSES SPÉCIFIQUES DU REPOS

## 43. Repos global et repos musculaire

Distinguer :

- Journée sans séance principale.
- Journée sans activité sportive enregistrée.
- Repos programmé.
- Repos déplacé.
- Repos supplémentaire.
- Repos relatif d'un groupe musculaire.
- Journée comportant du GTG.
- Journée comportant une activité sportive extérieure au programme.

Ne pas considérer automatiquement qu'une journée sans séance principale correspond à une absence totale de sollicitation.

## 44. Nouvelles analyses potentielles

Étudier la pertinence des analyses suivantes :

- Respect des repos programmés.
- Fréquence des déplacements de repos.
- Fréquence des repos supplémentaires.
- Nombre de journées consécutives d'entraînement.
- Répartition des repos au sein des cycles.
- Temps entre deux sollicitations musculaires.
- Performances observées après différentes durées de repos.
- Variabilité de l'organisation hebdomadaire.
- Relations observées entre repos et volume ultérieur.
- Relations observées entre repos et maintien de performance.
- Adaptations récurrentes du programme.
- Compatibilité du programme avec le rythme réel de l'utilisateur.

Ne pas produire de conclusions causales à partir de simples associations.

Ne pas créer des analyses redondantes avec les moteurs de récupération ou de charge musculaire déjà présents.

## 45. Repos supplémentaire

Un repos supplémentaire peut être :

- Une adaptation volontaire.
- Une réponse à une fatigue déclarée.
- Une conséquence d'une contrainte.
- Une interruption inexpliquée.

Il ne doit être ni automatiquement pénalisé ni automatiquement valorisé.

Le traitement doit dépendre des faits et du contexte disponible.

---

# PARTIE X — CONTEXTUALISATION DES SÉANCES PARTIELLES

## 46. Étendre le contexte au-delà des journées vides

Étudier la possibilité de contextualiser une séance réalisée.

Exemples :

- Séance écourtée.
- Exercice interrompu.
- Exercice supprimé.
- Charge réduite.
- Volume réduit.
- Exercice remplacé.
- Séance adaptée.
- Séance complète réalisée pendant un épisode contextuel.

## 47. Portée du contexte

Le contexte doit pouvoir être global ou ciblé, si l'architecture le permet.

Une douleur affectant un exercice ne doit pas automatiquement neutraliser l'analyse de tous les exercices de la séance.

Une blessure localisée ne doit pas automatiquement être interprétée comme une incapacité sportive générale.

Étudier les mécanismes existants relatifs aux séances interrompues, aux exercices non réalisés et aux adaptations du programme.

Ne pas créer un nouveau système concurrent si ces mécanismes existent déjà.

## 48. Protection des données de séance

La contextualisation d'une séance ne doit pas modifier ses données sources.

Privilégier une association non destructive entre le contexte et les identifiants existants.

Toute proposition nécessitant une modification du stockage des séances doit être signalée comme un arbitrage majeur, et non implémentée automatiquement.

---

# PARTIE XI — REGROUPEMENT ET DÉDUPLICATION ANALYTIQUE

## 49. Problème

Une maladie de plusieurs jours peut produire simultanément :

- Une baisse du volume.
- Des séances non réalisées.
- Une diminution de fréquence.
- Une baisse d'adhérence.
- Une interruption des sollicitations musculaires.
- Une modification des performances de reprise.

Ces constats peuvent être exacts tout en étant redondants lorsqu'ils sont présentés comme six problèmes indépendants.

## 50. Structure cause, événement, conséquence

Étudier une représentation permettant de relier :

- Cause déclarée.
- Événement sportif.
- Conséquences mesurées.
- Analyses associées.
- Recommandations éventuelles.
- Niveau de certitude.

Exemple :

Cause : maladie déclarée.

Événement : interruption de six jours.

Conséquences : cinq séances prévues affectées, volume réduit, fréquence musculaire modifiée.

Analyse suivante : suivi de la reprise.

## 51. Règles de déduplication

Ne pas supprimer les données quantitatives utiles.

Regrouper les constats qui décrivent le même phénomène sous des formulations différentes.

Conserver séparément les analyses qui apportent une information réellement distincte.

Une maladie ne doit pas servir à masquer un autre problème indépendant observé avant ou après celle-ci.

## 52. Priorisation

Étudier une priorisation fondée sur :

- L'importance de l'événement.
- Sa pertinence dans la période sélectionnée.
- Sa récence.
- Sa durée.
- Le nombre de séances affectées.
- Le niveau de certitude.
- La nouveauté de l'information.
- L'existence d'une analyse plus informative.
- La possibilité d'une action utilisateur.

Ne pas introduire un score de priorité arbitraire sans examiner les mécanismes existants.

---

# PARTIE XII — EXPÉRIENCE UTILISATEUR : SPORT → CALENDRIER

## 53. Objectifs ergonomiques

Rendre la justification :

- Rapide.
- Compréhensible.
- Fiable.
- Facultativement détaillée.
- Facilement modifiable.
- Accessible sur ordinateur et mobile.
- Compatible avec les périodes longues.
- Transparente quant à ses effets.

Ne pas transformer chaque journée sans entraînement en formulaire obligatoire.

## 54. Justification rapide

Permettre de renseigner les motifs principaux avec un minimum d'interactions.

Étudier l'organisation actuelle du calendrier avant de proposer une nouvelle interface.

Préserver les interactions existantes qui fonctionnent correctement.

## 55. Justification détaillée

Permettre facultativement :

- De préciser un motif.
- D'ajouter une note.
- De définir une portée.
- De sélectionner une période.
- D'associer un épisode existant.
- D'indiquer qu'un épisode est toujours en cours.

Ne pas imposer des détails inutiles.

## 56. Sélection d'une période

Permettre de qualifier plusieurs journées consécutives en une seule opération.

Afficher clairement les dates concernées.

Prévoir le traitement des journées déjà renseignées.

Ne pas écraser silencieusement les justifications existantes.

## 57. Représentation des statuts

Distinguer visuellement :

- Les séances réalisées.
- Les repos prévus.
- Les repos déplacés.
- Les repos déduits.
- Les repos confirmés.
- Les journées contextualisées.
- Les journées ambiguës.
- Les journées non renseignées.
- Les journées futures.

Étudier des indicateurs visuels qui ne reposent pas exclusivement sur la couleur.

Éviter une surcharge du calendrier.

## 58. Explication des déductions automatiques

En cliquant sur un repos déduit, l'utilisateur doit pouvoir comprendre pourquoi Momentum l'a identifié.

Il doit pouvoir :

- Consulter les éléments ayant conduit à la déduction.
- Confirmer.
- Corriger.
- Annuler.
- Laisser la situation indéterminée.

Une correction utilisateur doit être durable et ne pas être annulée lors du prochain recalcul.

## 59. Résolution groupée des ambiguïtés

Étudier une vue de régularisation des cycles.

Exemple :

Six séances prévues, cinq réalisées.

Deux journées sans entraînement.

Un repos déplacé probable.

Une journée restant à qualifier.

Permettre à l'utilisateur de résoudre ces situations sans parcourir individuellement tout son historique.

Ne pas générer de notifications répétitives pour des situations que l'utilisateur a volontairement laissées indéterminées.

## 60. Confirmation de persistance

L'interface ne doit pas afficher un enregistrement réussi avant que la persistance soit effectivement confirmée.

Prévoir des états cohérents :

- Enregistrement en cours.
- Enregistrement confirmé.
- Échec.
- Modification non enregistrée.
- Nouvelle tentative.

Étudier la nécessité d'un mécanisme d'annulation rapide après une modification.

## 61. Historique des épisodes

Étudier une restitution permettant de consulter les épisodes anciens et leurs conséquences.

Ne pas créer automatiquement un nouvel onglet si une intégration dans le calendrier existant est plus cohérente.

Comparer les options d'architecture de navigation.

---

# PARTIE XIII — EXPÉRIENCE UTILISATEUR : SPORT → RÉCAP → ANALYSES

## 62. Intégration dans l'existant

Examiner la structure complète de l'onglet Récap et de son sous-onglet Analyses.

Identifier les emplacements dans lesquels les nouvelles informations doivent être intégrées.

Ne pas ajouter arbitrairement une nouvelle section si elle reproduit une section existante.

## 63. Vue de continuité sportive

Étudier une restitution synthétique comprenant, selon leur pertinence :

- Journées entraînées.
- Repos programmés.
- Repos déplacés.
- Repos supplémentaires.
- Journées contextualisées.
- Journées non résolues.
- Séances affectées.
- Épisodes principaux.
- Adhérence brute.
- Adhérence contextualisée.
- État de reprise.

Préciser si les catégories affichées sont exclusives ou peuvent se chevaucher.

Les totaux doivent rester mathématiquement cohérents.

## 64. Fiche d'épisode

Étudier une fiche permettant d'accéder à une analyse approfondie d'une interruption.

Informations potentielles :

- Motif déclaré.
- Durée.
- Programme concerné.
- Séances affectées.
- Conséquences quantitatives.
- Groupes musculaires concernés.
- Comparaison avant/après.
- État de reprise.
- Limites des données.
- Analyses associées.

Permettre une navigation entre le calendrier, les séances et les analyses correspondantes.

## 65. Visualisation de la reprise

Étudier des graphiques permettant de distinguer :

- Les performances avant interruption.
- La période sans mesure.
- Les séances de reprise.
- La référence.
- L'évolution ultérieure.

Ne jamais représenter les performances non mesurées pendant une interruption comme des valeurs nulles.

Ne pas afficher une courbe continue trompeuse à travers une période sans données.

## 66. Explicabilité des indicateurs

Permettre de comprendre :

- La période analysée.
- Les données utilisées.
- La référence retenue.
- Les séances exclues.
- Les motifs d'exclusion.
- La formule.
- Les limites.
- Les différences entre résultat brut et contextualisé.

L'utilisateur doit pouvoir vérifier pourquoi une justification a modifié une analyse.

---

# PARTIE XIV — FENÊTRES TEMPORELLES ET HISTORIQUE

## 67. Compatibilité avec les périodes existantes

Respecter les huit fenêtres temporelles de Momentum :

- Aujourd'hui.
- 7 jours.
- 30 jours.
- 3 mois.
- 6 mois.
- 1 an.
- 2 ans.
- Toujours.

Vérifier leurs définitions exactes dans le code.

Ne pas considérer les fenêtres comme huit analyses indépendantes devant systématiquement produire les mêmes constats.

## 68. Pertinence selon la période

Une maladie récente peut constituer l'événement principal d'une analyse à sept jours.

Elle peut devenir un élément secondaire dans une analyse à trente jours.

Elle peut contribuer à une analyse historique des interruptions sur une année.

Adapter la restitution à l'échelle temporelle.

## 69. Données de référence hors fenêtre

Certaines analyses de reprise nécessitent une référence antérieure à la fenêtre actuellement sélectionnée.

Étudier comment utiliser cette référence sans modifier artificiellement les statistiques propres à la fenêtre.

Distinguer clairement les données utilisées pour construire une comparaison des données comptabilisées dans la période affichée.

## 70. Analyses longitudinales

Étudier la pertinence des analyses suivantes sur plusieurs mois ou années :

- Fréquence des interruptions.
- Durée des épisodes.
- Répartition des motifs.
- Évolution de la continuité.
- Comparaison des reprises.
- Exercices retrouvant rapidement leur référence.
- Contraintes organisationnelles récurrentes.
- Adaptations fréquentes du programme.
- Relations observées entre charge, fatigue déclarée et interruptions.
- Évolution du rythme réel par rapport au programme.

Exiger un historique suffisant avant de produire des conclusions générales.

---

# PARTIE XV — INTÉGRATION AVEC LES AUTRES SYSTÈMES DE MOMENTUM

## 71. Source de vérité commune

Étudier comment exposer un contexte sportif résolu aux consommateurs existants.

Architecture conceptuelle :

Données de séances + programme historique + déclarations utilisateur  
→ Résolution du contexte sportif  
→ État sportif contextualisé  
→ Moteurs analytiques existants  
→ Regroupement et restitution.

Ne pas imposer cette architecture si Momentum possède déjà une structure plus adaptée.

## 72. Momentum Intelligence

Étudier comment Momentum Intelligence pourrait exploiter le contexte sans devenir une deuxième source de vérité.

L'assistant devrait pouvoir comprendre :

- Pourquoi l'utilisateur ne s'est pas entraîné.
- Quels repos ont été déplacés.
- Quels cycles ont été réalisés.
- Quels épisodes sont en cours.
- Quelles performances sont comparables.
- Quelles conclusions restent incertaines.

Les interprétations conversationnelles doivent s'appuyer sur les données et moteurs existants.

## 73. GTG

Préserver strictement le traitement distinct du GTG.

Une activité GTG ne doit pas automatiquement :

- Valider une séance principale prévue.
- Annuler un repos programmé.
- Effacer une justification.
- Transformer une journée de maladie en journée normalement entraînée.

Ses sollicitations réelles doivent néanmoins rester accessibles aux moteurs concernés.

## 74. Ledger musculaire

Réutiliser les données de sollicitation musculaire existantes.

Ne pas construire un deuxième ledger indépendant pour les interruptions et les reprises.

Préserver les faits musculaires et contextualiser leur interprétation.

## 75. Garmin et activités extérieures

Examiner les interactions avec les données Garmin et les autres activités enregistrées.

Distinguer une activité physique d'une séance du programme.

Une marche ne doit pas automatiquement valider une séance A, B ou C.

Respecter les exclusions analytiques déjà décidées dans Momentum.

## 76. XP, défis, scores et mécanismes de continuité

Ne pas présumer que ces systèmes doivent être modifiés.

Auditer leur comportement réel.

Déterminer notamment :

- Si un repos interrompt une série de continuité.
- Si une maladie provoque une pénalité.
- Si une justification peut créer artificiellement de l'XP.
- Si un repos déplacé est traité comme une absence.
- Si une correction historique modifie des récompenses.
- Si des effets contradictoires existent entre les différents systèmes.

Présenter les arbitrages nécessaires avant toute modification.

## 77. Mobile

Examiner les conséquences du chantier sur l'architecture mobile actuelle ou prévue.

Éviter de créer une fonctionnalité utilisable uniquement sur ordinateur.

Les données sources, les corrections et les résolutions doivent rester cohérentes entre les interfaces.

---

# PARTIE XVI — PERSISTANCE CIBLE ET INTÉGRITÉ

## 78. Exigences de conservation

Les justifications et épisodes doivent bénéficier de garanties adaptées à leur caractère historique.

Étudier :

- Identifiants stables.
- Schémas versionnés.
- Migrations non destructives.
- Compatibilité historique.
- Sauvegardes.
- Restaurations.
- Export.
- Import.
- Gestion des doublons.
- Gestion des références orphelines.
- Transactions.
- Échecs d'écriture.
- Recalculs idempotents.

Ne pas imposer la création d'une nouvelle base ou d'un nouveau store avant d'avoir examiné les structures existantes.

## 79. Évolution du code

Une évolution compatible du logiciel ne doit pas faire disparaître une justification correctement enregistrée.

Prévoir des tests simulant plusieurs versions de données.

Examiner les mécanismes de migration déjà utilisés avec succès dans Momentum.

## 80. Suppression volontaire

Une suppression volontaire doit être distinguée d'une perte accidentelle.

Si l'utilisateur retire une justification automatique, le système ne doit pas nécessairement la recréer immédiatement.

Étudier la représentation des corrections négatives et des refus explicites.

## 81. Récupération des données anciennes

Si des justifications historiques sont récupérables, proposer un plan spécifique.

Distinguer :

- Données manuelles retrouvées.
- Données automatiques retrouvées.
- Données partielles.
- Données reconstruites.
- Données ambiguës.
- Données irrécupérables.

Une reconstruction ne doit jamais être présentée comme une récupération certaine.

## 82. Confidentialité

Les motifs liés à la santé constituent des informations personnelles sensibles.

Respecter le fonctionnement local et les garanties de confidentialité existantes de Momentum.

Ne pas transmettre automatiquement ces informations à un service externe.

Ne pas rendre nécessaire une API payante.

Examiner les implications des exports, sauvegardes, diagnostics et éventuels journaux techniques.

---

# PARTIE XVII — PERFORMANCES ET PROPAGATION

## 83. Exigences de performance

L'introduction du contexte sportif ne doit pas provoquer :

- Des recalculs complets inutiles.
- Des ralentissements du calendrier.
- Des blocages de l'interface.
- Des recalculs concurrents redondants.
- Des résultats obsolètes.
- Une dégradation des performances après sauvegarde.
- Une multiplication injustifiée des workers.
- Une augmentation incontrôlée des données dérivées.

## 84. Recalcul ciblé

Étudier les dépendances d'une justification modifiée.

Identifier les journées, cycles, épisodes, exercices, groupes musculaires et fenêtres réellement concernés.

Privilégier un recalcul proportionné.

## 85. Cohérence après modification

Une modification du calendrier doit être visible dans les analyses dépendantes sans nécessiter un redémarrage manuel de Momentum.

Examiner les mécanismes existants de versionnement des données, d'invalidation et de notification.

Réutiliser les infrastructures fiables déjà présentes.

## 86. Mesure des performances

Établir une baseline avant implémentation.

Mesurer notamment :

- Temps d'enregistrement.
- Temps de confirmation.
- Temps de mise à jour du calendrier.
- Temps de propagation analytique.
- Temps de changement de période.
- Temps de traitement historique.
- Consommation des ressources.

Définir les objectifs chiffrés après inspection des performances existantes.

Préserver les acquis des précédents chantiers d'optimisation.

---

# PARTIE XVIII — CAS LIMITES ET SCÉNARIOS DE VALIDATION

## 87. Catalogue minimal de scénarios

Le futur plan de tests doit couvrir au minimum les scénarios suivants.

| ID | Scénario |
|---|---|
| T01 | Repos programmé correctement identifié |
| T02 | Repos déplacé d'un jour |
| T03 | Repos déplacé en fin de cycle |
| T04 | Deux journées vides pour un repos prévu |
| T05 | Plusieurs repos prévus |
| T06 | Programme sans repos fixe |
| T07 | Cycle non hebdomadaire |
| T08 | Séance reportée au cycle suivant |
| T09 | Séance supplémentaire |
| T10 | Séance partiellement réalisée |
| T11 | Séance libre hors programme |
| T12 | Séance ajoutée rétrospectivement |
| T13 | Séance supprimée ou corrigée |
| T14 | Justification manuelle modifiée |
| T15 | Justification manuelle supprimée |
| T16 | Déduction automatique refusée |
| T17 | Conflit entre déclaration et déduction |
| T18 | Maladie d'une journée |
| T19 | Maladie de plusieurs jours |
| T20 | Maladie traversant deux semaines |
| T21 | Maladie traversant deux mois |
| T22 | Maladie sans date de fin |
| T23 | Repos prévu pendant une maladie |
| T24 | Séance réalisée pendant une maladie |
| T25 | Séance adaptée pendant une maladie |
| T26 | Blessure localisée |
| T27 | Plusieurs motifs simultanés |
| T28 | Épisodes qui se chevauchent |
| T29 | Fusion ou séparation d'épisodes |
| T30 | Reprise sans référence historique |
| T31 | Reprise avec référence suffisante |
| T32 | Reprise volontairement réduite |
| T33 | Reprise supérieure à la référence |
| T34 | Reprise irrégulière |
| T35 | Nouvelle interruption pendant la reprise |
| T36 | GTG pendant un repos |
| T37 | Activité Garmin pendant un repos |
| T38 | Changement de programme |
| T39 | Changement de définition d'une séance |
| T40 | Historique du programme indisponible |
| T41 | Journée entièrement inconnue |
| T42 | Période sans séance prévue |
| T43 | Dénominateur analytique nul |
| T44 | Changement de fenêtre temporelle |
| T45 | Application fermée durant plusieurs cycles |
| T46 | Rattrapage de cycles non résolus |
| T47 | Rechargement de l'application |
| T48 | Redémarrage complet |
| T49 | Migration de données |
| T50 | Évolution compatible du code |
| T51 | Export et restauration |
| T52 | Échec d'enregistrement |
| T53 | Écritures concurrentes |
| T54 | Cache analytique obsolète |
| T55 | Changement de fuseau ou frontière de date |
| T56 | Conservation intégrale des séances historiques |
| T57 | Déduplication de plusieurs analyses liées à une maladie |
| T58 | Conservation d'une analyse indépendante de la maladie |
| T59 | Correction historique d'un épisode |
| T60 | Cohérence entre ordinateur et mobile |

Cursor doit compléter cette liste en fonction des mécanismes réellement découverts.

## 88. Invariants à tester

- Une déclaration manuelle n'est pas écrasée silencieusement.
- Une séance réelle n'est pas modifiée par une justification.
- Une même séance n'est pas associée plusieurs fois à la même obligation.
- Un épisode traversant plusieurs périodes reste un événement unique.
- Une absence de mesure n'est pas une performance nulle.
- Une justification inconnue reste inconnue.
- Les faits bruts restent accessibles.
- Les catégories analytiques ne produisent pas de double comptage.
- Un recalcul identique produit un résultat cohérent.
- Une modification de contexte déclenche les mises à jour nécessaires.
- Une évolution compatible du code conserve les données historiques.
- Une suppression volontaire n'est pas annulée silencieusement.
- Les résultats historiques ne sont pas réécrits à partir du programme actuel.

## 89. Validation du patrimoine sportif

Avant toute future implémentation, établir une baseline des données d'entraînement.

Inclure les éléments pertinents déjà utilisés dans les précédents audits de Momentum :

- Nombre de séances.
- Nombre d'exercices.
- Nombre d'occurrences.
- Nombre de séries.
- Nombre de répétitions.
- Charges.
- Durées isométriques.
- Identifiants.
- Dates.
- Données musculaires dérivées.

Utiliser si possible des empreintes ou des comparaisons déterministes adaptées.

Démontrer que le chantier n'a pas altéré les données sources.

Les anciens résultats Golden peuvent servir de référence méthodologique, mais ne doivent pas être considérés comme la baseline actuelle sans vérification.

---

# PARTIE XIX — LIVRABLES OBLIGATOIRES DE L'AUDIT

## 90. Rapport d'état actuel

Produire un document CURRENT_STATE décrivant l'existant réel.

Inclure les fonctionnalités confirmées, partielles, absentes, défectueuses et incertaines.

## 91. Inventaire des justifications

Produire JUSTIFICATION_INVENTORY.

Inclure toutes les catégories réellement découvertes, leurs définitions, leurs usages et leurs effets.

## 92. Rapport de persistance

Produire PERSISTENCE_AUDIT.

Inclure la cartographie du stockage, les différences avec les séances, les risques de disparition et les preuves disponibles.

## 93. Rapport de récupération historique

Produire HISTORICAL_RECOVERY_REPORT.

Distinguer les données retrouvées, potentiellement récupérables, reconstruites et indisponibles.

## 94. Audit des repos

Produire REST_RESOLUTION_AUDIT.

Documenter les algorithmes existants, leurs déclencheurs, leurs résultats et leurs limites.

## 95. Audit du programme historique

Produire PROGRAM_HISTORY_AUDIT.

Documenter les capacités de reconstruction des obligations sportives anciennes.

## 96. Cartographie analytique

Produire ANALYTICS_IMPACT_MATRIX.

Pour chaque analyse existante :

- Identifiant ou nom.
- Emplacement.
- Moteur.
- Données sources.
- Formule.
- Conditions de déclenchement.
- Traitement actuel des justifications.
- Risques identifiés.
- Traitement cible proposé.
- Dépendances.
- Tests existants.
- Tests manquants.

## 97. Matrice des motifs

Produire JUSTIFICATION_POLICY_MATRIX.

Comparer pour chaque motif :

- Comportement actuel.
- Comportement souhaité.
- Effets sur les indicateurs.
- Effets sur les analyses.
- Effets sur les recommandations.
- Risques.
- Arbitrages nécessaires.

## 98. Cartographie architecturale

Produire ARCHITECTURE_MAP.

Représenter les flux entre stockage, calendrier, programme, résolution, moteurs, workers et interfaces.

## 99. Rapport de propagation

Produire DATA_PROPAGATION_AUDIT.

Documenter les recalculs, invalidations, événements et risques d'états obsolètes.

## 100. Rapport UX

Produire UX_CURRENT_STATE_AND_TARGET.

Examiner précisément les onglets et sous-onglets concernés.

Distinguer les problèmes fonctionnels, ergonomiques, visuels et informationnels.

Proposer des améliorations cohérentes avec l'interface existante.

## 101. Rapport des fonctionnalités découvertes

Produire DISCOVERY_REPORT.

Ce rapport est particulièrement important.

Il doit contenir les fonctionnalités, moteurs, catégories, dépendances et problèmes pertinents qui n'étaient pas explicitement mentionnés dans cette spécification.

Pour chaque découverte :

- Expliquer son fonctionnement.
- Expliquer pourquoi elle concerne le chantier.
- Identifier les risques ou opportunités.
- Proposer son traitement.
- Fournir les preuves correspondantes.

Ne pas limiter l'audit à la confirmation de nos hypothèses initiales.

## 102. Analyse des écarts

Produire GAP_ANALYSIS.

Comparer l'état actuel avec les exigences et orientations de cette spécification.

Identifier :

- Ce qui existe déjà et doit être conservé.
- Ce qui existe mais doit être fiabilisé.
- Ce qui existe mais doit être connecté.
- Ce qui doit être enrichi.
- Ce qui doit être remplacé, sous réserve d'autorisation.
- Ce qui doit être créé.
- Ce qui nécessite un arbitrage.

## 103. Plan de tests

Produire TEST_PLAN.

Inclure les scénarios fonctionnels, analytiques, historiques, de persistance, de performance et de non-régression.

## 104. Registre des risques

Produire RISK_REGISTER.

Pour chaque risque :

- Description.
- Cause.
- Périmètre.
- Gravité.
- Probabilité estimée et justification.
- Détection.
- Prévention.
- Mesures de récupération.
- Critères de blocage.

## 105. Registre des décisions

Produire DECISION_REGISTER.

Distinguer :

- Exigences utilisateur fermes.
- Décisions antérieures confirmées.
- Propositions de Cursor.
- Propositions issues de cette spécification.
- Arbitrages ouverts.
- Décisions nécessitant une validation utilisateur.

## 106. Proposition de spécification consolidée

Produire TARGET_SPEC_PROPOSAL.

Consolider cette vision avec les découvertes de l'audit.

Ne pas simplement recopier le présent document.

Corriger les hypothèses erronées, compléter les omissions et proposer les solutions réellement adaptées à Momentum.

## 107. Proposition de prochain lot

Produire NEXT_LOT_PROPOSAL.

Définir le premier lot d'implémentation recommandé.

Inclure :

- Objectif.
- Périmètre.
- Hors périmètre.
- Dépendances.
- Fichiers potentiellement concernés.
- Risques.
- Tests.
- Contrat de clôture.
- Critères GO/NO-GO.
- Stratégie de retour arrière.

---

# PARTIE XX — STRATÉGIE DE DÉVELOPPEMENT PROVISOIRE

## 108. Phase CSC-0 — Audit

Lecture seule.

Établir les preuves, cartographier l'existant et identifier les arbitrages.

## 109. Phase CSC-1 — Intégrité et persistance

Sécuriser la conservation des justifications.

Traiter les éventuelles données historiques récupérables.

Ne pas modifier le patrimoine des séances.

## 110. Phase CSC-2 — Résolution des journées et cycles

Fiabiliser la reconnaissance des repos et des reports.

Introduire la gestion des ambiguïtés et corrections.

## 111. Phase CSC-3 — Modèle contextuel

Enrichir les motifs.

Introduire les épisodes et leurs portées si leur pertinence est confirmée.

## 112. Phase CSC-4 — Contextualisation des moteurs existants

Adapter les analyses actuelles.

Préserver les indicateurs bruts.

Introduire les politiques contextualisées validées.

## 113. Phase CSC-5 — Analyses de reprise

Développer les références, comparaisons et suivis nécessaires.

## 114. Phase CSC-6 — Cohérence et déduplication

Regrouper les conséquences d'un même événement.

Vérifier les interactions entre moteurs.

## 115. Phase CSC-7 — Expérience utilisateur

Améliorer le calendrier, la gestion des épisodes et la restitution analytique.

Des adaptations minimales d'interface peuvent être nécessaires dans les phases précédentes pour tester leurs fonctionnalités.

## 116. Phase CSC-8 — Validation transversale

Vérifier l'historique, les performances, les migrations, les fenêtres temporelles et la non-régression globale.

Ce découpage est provisoire.

Cursor doit proposer un ordre différent si les dépendances réelles le justifient.

---

# PARTIE XXI — CONTRAT DE CLÔTURE GLOBAL

## 117. Conditions fonctionnelles

Le chantier ne pourra être considéré comme abouti que si :

- Les justifications sont durablement conservées.
- Les repos cohérents sont automatiquement reconnus.
- Les repos déplacés sont correctement interprétés.
- Les situations ambiguës restent corrigeables.
- Les déclarations utilisateur restent prioritaires.
- Les épisodes peuvent couvrir plusieurs journées.
- Les séances partielles peuvent être contextualisées lorsque cela est pertinent.
- Les interruptions sont correctement distinguées des absences ordinaires.
- Les analyses de reprise sont exploitables.
- Les informations restent cohérentes entre les interfaces.

## 118. Conditions analytiques

- Les données brutes sont préservées.
- Les calculs contextualisés sont explicables.
- Les motifs inconnus ne sont pas inventés.
- Les performances non mesurées ne deviennent pas nulles.
- Les conclusions comportementales injustifiées sont évitées.
- Les conséquences d'un même événement sont correctement regroupées.
- Les comparaisons de reprise utilisent des références pertinentes.
- Les huit fenêtres temporelles restent cohérentes.
- Les mécanismes existants sont réutilisés lorsque cela est pertinent.
- Les nouvelles analyses apportent une information distincte.

## 119. Conditions techniques

- Aucune altération des séances historiques.
- Migrations compatibles et non destructives.
- Sauvegardes et restaurations vérifiées.
- Recalculs cohérents.
- Absence de régression significative des performances.
- Tests reproductibles.
- Gestion des échecs.
- Traçabilité des modifications.
- Respect des contraintes locales et de confidentialité.

## 120. Conditions de qualité utilisateur

- Justification rapide.
- Saisie détaillée facultative.
- Correction simple.
- Origine des déductions compréhensible.
- Absence de sollicitations répétitives inutiles.
- Navigation cohérente.
- Restitution utile et non redondante.
- Confiance restaurée dans la conservation des données.

---

# PARTIE XXII — CONSIGNES D'EXÉCUTION IMMÉDIATE

## 121. Autorisations

Pour cette première intervention, tu es autorisé à :

- Inspecter le code.
- Examiner les schémas.
- Cartographier les dépendances.
- Examiner les tests.
- Exécuter des vérifications non destructives.
- Étudier les données de test ou des copies isolées.
- Produire les livrables d'audit.
- Formuler des propositions.
- Identifier les arbitrages.

## 122. Interdictions

Tu n'es pas autorisé à :

- Implémenter les fonctionnalités cibles.
- Modifier le stockage des séances.
- Modifier les données réelles de l'utilisateur.
- Lancer une migration destructive.
- Restaurer automatiquement des données.
- Supprimer des stores.
- Recalculer massivement l'historique réel.
- Modifier les formules analytiques.
- Refondre l'interface.
- Ajouter des dépendances de production.
- Modifier les comportements existants.
- Effectuer un push.
- Considérer cette spécification comme une autorisation globale d'implémentation.

Les seuls nouveaux fichiers autorisés sont les livrables documentaires d'audit, dans un emplacement isolé et clairement identifié.

## 123. Niveau d'investigation attendu

Ne réalise pas un audit superficiel fondé sur les noms de fichiers ou de fonctions.

Suis les chemins d'exécution.

Vérifie les consommateurs réels.

Recherche les mécanismes indirects.

Identifie les branches inactives.

Examine les interactions entre les fonctionnalités.

Vérifie les effets observables.

Lorsque cette spécification évoque une fonctionnalité dont nous ignorons l'existence exacte, il t'appartient de découvrir son état réel.

Lorsque tu identifies une dimension pertinente que nous n'avons pas envisagée, développe-la dans le rapport.

Ne te contente pas de confirmer nos intuitions.

## 124. Exigences de preuve

Pour chaque constat important, fournir autant que possible :

- Chemin du fichier.
- Fonction ou composant.
- Référence de lignes.
- Schéma de données.
- Chemin d'exécution.
- Test existant.
- Résultat observé.
- Limites de la vérification.

Distinguer explicitement :

- Preuve inspectée.
- Résultat de test.
- Comportement observé.
- Hypothèse.
- Déduction.
- Proposition.
- Information non vérifiable.

## 125. Format de restitution finale

Terminer l'audit par une synthèse comprenant :

1. L'état réel du système de justification.
2. La liste exhaustive des motifs existants.
3. Les causes confirmées ou potentielles de disparition.
4. Les capacités réelles de reconnaissance des repos.
5. Les analyses qui exploitent effectivement les justifications.
6. Les analyses qui les ignorent.
7. Les fonctionnalités connexes découvertes.
8. Les risques pour le patrimoine sportif.
9. Les écarts avec la vision cible.
10. Les décisions nécessitant une validation.
11. Le premier lot recommandé.
12. Les preuves manquantes.
13. Un verdict GO, GO conditionnel ou NO-GO pour ce premier lot.

Le verdict ne constitue pas une autorisation de commencer l'implémentation.

Arrête-toi après la restitution de l'audit et attends la validation explicite de l'utilisateur.

---

# INTENTION FINALE

Momentum ne doit pas simplement savoir que l'utilisateur s'est entraîné ou ne s'est pas entraîné.

Il doit être capable de comprendre la différence entre une obligation non réalisée, un repos, un report, une adaptation, une interruption contrainte et une absence inexpliquée.

Il doit savoir conserver ces informations, les relier aux données sportives, adapter ses analyses, mesurer les reprises et expliquer ses conclusions.

L'objectif n'est pas de rendre artificiellement les statistiques plus favorables.

L'objectif est de rendre les statistiques, les analyses et les recommandations plus fidèles à la réalité sportive de l'utilisateur.

La qualité du système devra être évaluée autant par les erreurs d'interprétation qu'il évite que par les nouvelles analyses qu'il rend possibles. 