# R035-ACT — Persistance et récupération

## Clés

| Donnée | Clé | Portée |
|---|---|---|
| Choix d’écran | `momentum.atmosphere.lockScreen.v1` | `userId` + origine |
| Pack compte | `momentum.atmosphere.scenes.v3.user.<userId>` | compte + origine |
| Pack historique | `momentum.atmosphere.scenes.v3` | origine, conservé après claim |
| Claim | `momentum.atmosphere.scenes.v3.claimedBy` | premier compte |
| Sauvegardes | `momentum.atmosphere.scenes.v3.backup.*` | avant claim / import / recover |
| Fonds accueil | IndexedDB `HomepageImagesDB` | `homepage_background_user-<userId>` |
| Fonds lock-only | `MomentumAppLockDB.lockBackgroundItems` | compte |

## Scène personnelle inspectée (lecture seule)

Compte `87d06f9f5405a80352af928b7414a1e6` · `localhost:3001` :

- id `scene-music-mxjvjhfc`
- 8 items, `_userEdited: true`
- lyrics `userOffsetMs: 0` conservé
- positions non défaut : lyrics / player / calendar / sessionToday

Aucune réécriture de cette scène pendant R035-ACT.

## Récupération

- Un pack compte « défaut » n’empêche plus de proposer le global personnalisé.
- Une scène déjà personnalisée n’est pas écrasée.
- Conflit d’import : confirmation explicite.

## Compte personnel

Pas de sélection Atmosphere écrite pour le compte personnel. Pas de PIN créé. Pas de mutation métier.
