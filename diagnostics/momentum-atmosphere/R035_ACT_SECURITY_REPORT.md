# R035-ACT — Sécurité

Atmosphere n’est pas un verrouillage Windows. L’autorité reste App Lock.

## Garanties

- Condition PIN conservée. Sans code, Atmosphere ne s’active pas.
- Le refus est maintenant visible, avec un parcours vers la configuration du code.
- Overlay produit + `unlockWithCode`
- Mauvais code : reste verrouillé
- Reload Atmosphere : session lock restaurée
- Fallback rendu : écran historique, jamais un déverrouillage
- Welcome / Loading non activés

## Recette isolée `localhost:3001`

Voir `proof/r035_act_recipe.json` : PIN requis, sélection persistée, lock Atmosphere, mauvais code, unlock, reload verrouillé, retour historique.

## Hors preuve complète

- Idle 5 min chronométré
- Crash WebGL injecté
- Second compte navigateur réel
- Campagne clavier exhaustive
