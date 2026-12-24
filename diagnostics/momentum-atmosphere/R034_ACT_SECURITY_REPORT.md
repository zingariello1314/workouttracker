# R034-ACT — Sécurité et confidentialité

Atmosphere **n’est pas** un verrouillage Windows. La seule autorité reste App Lock.

## Frontière

- Overlay plein écran z=10000
- Shell Momentum `inert` + `aria-hidden` pendant le lock
- PIN = `unlockWithCode` uniquement
- Code incorrect : reste verrouillé (`ACT-10`)
- Rechargement Atmosphere : session lock restaurée (`ACT-13`) — l’écran historique conserve le comportement « pas de lock au chargement »
- Échec de rendu : `LockScreen` historique, **pas** de déverrouillage automatique
- Widgets métier : `privacyLocked` masque session / défis / GTG comme avant
- Consentements média / WASAPI inchangés

## Observé

| Contrôle | Résultat |
|---|---|
| Overlay produit + PIN visible | PASS navigateur |
| `inert` sur l’app | PASS |
| Mauvais code | PASS |
| Unlock valide | PASS |
| Reload lock | PASS |
| Retour historique | PASS |
| Isolation clés compte | PASS (un compte isolé) |

## Hors preuve complète

- Campagne clavier exhaustive / retour navigateur / route directe
- Crash WebGL forcé en recette (`ACT-19` : stratégie en place, non injectée)
- Expiration session longue

Welcome Gate historique inchangé : le bouton d’accueil peut encore appeler `lockNow` si un code est configuré.
