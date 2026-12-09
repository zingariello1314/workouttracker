# Règles permanentes d’intégration frontend (MA3-C+)

Applicable à MA3-C et aux phases MA ultérieures.

## Principe

**L’avancement technique n’est plus conditionné par une validation artistique définitive.**

Les chantiers artistique et technique évoluent indépendamment. Les réserves artistiques non bloquantes sont documentées dans `ARTISTIC-RESERVES-REGISTER.md` ; elles ne bloquent pas MA3-C.

## Avant toute intervention frontend

1. Vérifier si une interface correspondante existe.
2. Identifier composants, états, contrôles, contrats préparés.
3. Chercher un composant similaire ailleurs dans Momentum.
4. Déterminer ce qui manque réellement.
5. Réutiliser prioritairement l’existant.

Ne pas créer une nouvelle interface seulement parce que l’actuelle n’est pas encore raccordée.

## Classification obligatoire

| Classe | Sens | MA3-C |
|--------|------|-------|
| **F0** | Raccordement invisible | Autorisé |
| **F1** | Complément fonctionnel minimal | Autorisé |
| **F2** | Extension structurée respectant le DS | Autorisé si indispensable |
| **F3** | Décision artistique importante | **Interdit** — reporter au chantier artistique |

## Interdictions

- Cartes génériques / grille de stats décorative
- Nouvelle palette, polices, espacements globaux
- Modification unilatérale Flux / Spectre / Constellation
- Second shell / conteneur englobant MI
- Workspace transformé en chatbot générique
- Remplacement du design system
- Nouvelle page si une subdivision existe
- Pseudo-technique décoratif

## Réversibilité

Séparer : état fonctionnel · logique métier · contrat · présentation · styles · représentation artistique.
