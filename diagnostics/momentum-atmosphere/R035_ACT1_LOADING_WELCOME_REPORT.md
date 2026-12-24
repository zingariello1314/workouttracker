# R035-ACT.1 — Loading et Welcome Gate

HOLD levé. Les deux surfaces sont choisissables sans PIN.

## Chargement

- Point d’accroche réel : `AuthPersistenceGate` (« Restauration de votre session… »).
- Si le compte de boot a `loading: atmosphere`, Atmosphere s’affiche.
- Progression : `mapSignalsToLoadingLayers` / `LoadingPreview`, sans pourcentage inventé.
- Message conservé : restauration de session.
- Les widgets métier restent masqués (`privacyRedacted`) tant que la session n’est pas résolue.
- Fallback : overlay historique. Le fallback ne déverrouille pas.

## Welcome Gate

- Point d’accroche réel : `HomePage` tant que `introPlaybackDone` est faux.
- Atmosphere n’accorde aucune authentification.
- « Entrer dans Momentum » appelle le même `onUnlockHomeWelcome` que l’écran historique, y compris `lockNow` si un verrou peut s’engager.
- Si App Lock est actif, le Gate de verrouillage reste au-dessus.

## Recette isolée `localhost:3001`

Voir `proof/r035_act1_recipe.json` :

- MODE-10 / ACT1-18 : chargement Atmosphere sans PIN
- MODE-11 : chargement Atmosphere avec PIN
- MODE-12 / ACT1-20 : Welcome sans PIN
- MODE-13 : Welcome avec protection
- ACT1-21 : après reload verrouillé, App Lock Atmosphere reste en place

Le boot A4 Lab n’est pas requis.
