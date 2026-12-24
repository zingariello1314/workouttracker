# R034-ACT — Persistance

## Clés

| Donnée | Clé | Portée |
|---|---|---|
| Choix d’écran | `momentum.atmosphere.lockScreen.v1` | par `userId` |
| Pack scènes compte | `momentum.atmosphere.scenes.v3.user.<userId>` | par compte + origine |
| Pack Lab historique | `momentum.atmosphere.scenes.v3` | origine, conservé après claim |
| Claim | `momentum.atmosphere.scenes.v3.claimedBy` | premier compte |
| Sauvegardes | `momentum.atmosphere.scenes.v3.backup.*` | avant claim / import / recover |
| Session lock Atmosphere | `momentum.appLock.sessionLocked` | sessionStorage, Atmosphere seulement |
| App Lock code | IndexedDB `MomentumAppLockDB` | par compte, inchangé |

Schéma scènes : **v6**. Les zéros et champs `_userEdited` sont conservés par le store existant.

## Origines

`localhost` ≠ `127.0.0.1`. Un pack créé sur l’autre hôte n’apparaît pas tout seul. Parcours Paramètres : sauvegarder / importer, sans écrasement silencieux.

## Preuve navigateur (compte isolé, `http://localhost:3001`)

- Choix Atmosphere persisté (`ACT-02`, `ACT-14`)
- Scène active persistée (`ACT-03`)
- Sauvegarde Studio (`ACT-05`, nom `ActScene …`)
- Rechargement pendant lock : reste verrouillé (`ACT-13`)
- Claim pack global → pack compte, global conservé (`ACT-15`/`16`)
- Retour historique : scènes toujours présentes (`ACT-20`)

La confirmation UI n’est affichée qu’après relecture de la préférence / du pack.

## Compte personnel

Aucune lecture destructive ni mutation. Si la composition personnelle est sur une autre origine ou un autre profil navigateur, utiliser **Sauvegarder mes scènes** puis **Importer**, ou **Récupérer ma composition** si le pack Lab global est encore sur la même origine.
