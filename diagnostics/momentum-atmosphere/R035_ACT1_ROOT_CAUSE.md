# R035-ACT.1 — Cause racine et dissociation produit

**Date :** 24 décembre 2026  
**Entrée quotidienne :** `http://localhost:3001/`  
**Compte personnel :** `87d06f9f5405a80352af928b7414a1e6` — non modifié  
**Commit :** aucun

## Pourquoi le GO précédent ne correspondait pas

La recette R035-ACT isolée créait un PIN avant d’activer Atmosphere. Le compte historique quotidien n’avait **aucun code**. Le bouton restait visible, le refus était hors champ, la sélection ne persistait pas.

Cette cause a été corrigée : Atmosphere est sélectionnable sans PIN.

## Ce que cette correction ne résolvait pas

Atmosphere n’est pas seulement une apparence d’App Lock.

Le produit historique comprend aussi :

- un chargement de démarrage ;
- un Welcome Gate ;
- un écran immersif / veille ;
- un vrai verrouillage lorsque la protection est active.

Jusqu’à R035-ACT.1, Loading et Welcome restaient en HOLD, le boot A4 redirigeait vers le Lab, et l’apparence Atmosphere restait trop liée à la présence d’un code.

## Dissociation

| Dimension | Rôle | Dépend d’un PIN ? |
|---|---|---|
| Apparence | historique ou Atmosphere | non |
| Protection | aucun code, PIN 4, PIN 6, code texte | c’est la protection elle-même |
| Surfaces | chargement, Welcome Gate, immersif, App Lock | non pour le choix d’apparence |
| Scènes | commune ou distincte | non |

Sans code, Atmosphere est un **écran immersif non sécurisé**.  
Avec un code, Atmosphere devient l’apparence du **véritable App Lock**.  
`unlockWithoutCode` refuse toujours si un code est configuré.

Diagnostics runtime : `document.documentElement.dataset.atmMode` vaut `immersive-unsecured`, `secure-lock`, `loading`, `welcome` ou `historical`.
