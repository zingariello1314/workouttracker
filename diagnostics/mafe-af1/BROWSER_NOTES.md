# Preuves navigateur AF1

## Bloqueur
Écran « Unlock the app » (gate d’accueil). Impossible d’accéder à Sport/Feedback sans action manuelle utilisateur.
Aucune modification des données personnelles n’a été tentée (conforme §15 G).

## Preuve UI isolée (recommandée)

px vitest run src/components/__tests__/SessionFeedbackAf1.ui.test.jsx
→ 2/2 PASS — parcours synthétique : notes indépendantes + évaluation d’un seul exercice.

## Action manuelle demandée
1. Déverrouiller l’app.
2. Sport → Aujourd’hui (données de test isolées si possible).
3. Ouvrir Feedback.
4. Vérifier : exécution, note personnelle, détails (technique/mental/bilan), « Évaluer certains exercices ».
5. Enregistrer → réouvrir → vérifier persistance.
6. Ne pas utiliser un Feedback historique réel comme cobaye si évitable.
