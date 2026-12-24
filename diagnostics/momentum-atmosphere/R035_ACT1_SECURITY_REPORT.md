# R035-ACT.1 — Sécurité

Atmosphere sans code **n’est pas** un App Lock. Atmosphere avec code **reste** App Lock.

## Garanties vérifiées en recette isolée

- Aucun formulaire PIN si aucun code (MODE-02, `no-pin-form-without-code`)
- Indication explicite d’absence de protection (MODE-04)
- Retour sans code uniquement en mode non sécurisé (MODE-03)
- PIN 4 / PIN 6 / code texte (MODE-05, MODE-06, MODE-07)
- Mauvais code : reste verrouillé (ACT1-15)
- Tentative d’entrée sans code alors qu’un PIN est actif : reste verrouillé (MODE-08)
- Overlay de verrouillage au premier plan (MODE-19)
- Reload pendant verrouillage : App Lock restauré (ACT1-21)
- `unlockWithoutCode` refuse si un code est configuré
- `canBypassActiveLock` reste `false` (MODE-20)
- Welcome et Loading n’accordent aucune autorisation

## Fallback

- Échec de rendu + code configuré → `LockScreen` historique, toujours verrouillé
- Échec de rendu + aucun code → bouton « Entrer dans Momentum », jamais un déverrouillage silencieux
- La préférence Atmosphere n’est pas écrasée par un fallback

Hors preuve complète : idle 5 min chronométré, crash WebGL injecté, second navigateur réel, récupération e-mail de bout en bout.
