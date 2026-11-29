# Standard permanent — rapports de clôture de phase

Chaque phase du projet Momentum Assistant / Momentum Intelligence doit produire un rapport de clôture **exploitable hors dépôt**, notamment pour une validation externe (ex. ChatGPT).

Ce document fixe le **minimum obligatoire**. Chaque phase adapte le contenu à son périmètre, sans omettre les sections.

## A. Identification

- Phase (ex. MA2)
- Date
- Version du paquet / protocole
- Révision Git de référence (SHA)
- État Git initial et final (diff succinct)
- Périmètre autorisé / hors périmètre

## B. Réalisation

- Fonctionnalités effectivement implémentées
- Partiellement implémentées
- Préparées mais non raccordées
- Non réalisées
- Fichiers créés et modifiés

## C. Architecture

- Responsabilités des composants
- Contrats introduits ou modifiés
- Flux de données
- Dépendances
- Décisions importantes
- Écarts avec la roadmap

## D. Vérifications

- Commandes de test réellement exécutées
- Nombre de tests / résultats bruts
- Échoués / ignorés / non réalisés + raisons

## E. Preuves fonctionnelles

- Scénarios reproductibles
- Entrées / sorties observées
- Exemples réels (y compris échecs)
- Comportements après récupération

## F. Performance

- Conditions, matériel, méthode, échantillons
- Résultats (médiane, extrêmes, P95 si n suffisant)
- Limites des mesures

## G. Sécurité et intégrité

- Autorisations, isolation, accès aux données
- Changements persistants hors dépôt
- Confidentialité, risques résiduels

## H. Limites et dette technique

- Défauts connus, hypothèses non vérifiées, incertitudes

## I. Matrice de validation

| Critère | Statut | Preuve | Limite éventuelle |
|---------|--------|--------|-------------------|

Statuts : Démontré | Partiellement démontré | Non démontré | Échoué | Non applicable

## J. Restitution destinée à ChatGPT

Section autonome : faits essentiels, questions ouvertes, arbitrages nécessaires, fichiers/extraits à lire pour vérifier une affirmation importante.

## K. Verdict

- GO / GO conditionnel / NO-GO
- Justification
- Un GO conditionnel **ne masque jamais** une capacité critique non testée
- Aucun verdict n’autorise automatiquement la phase suivante

## Export diagnostic

Chaque phase fournit un artefact machine-lisible (JSON versionné) listant preuves, mesures et limitations, **sans secrets** ni données personnelles.
