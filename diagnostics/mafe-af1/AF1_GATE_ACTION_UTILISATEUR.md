# Porte AF1 → AF2 — Action utilisateur indispensable

AF2 **n’est pas démarré**. Le Unlock reste requis ; aucun contournement.

## État actuel

| Garantie | Statut |
|----------|--------|
| Architecture / catalogue / tests unitaires AF1 | GO technique |
| Tombstones + anti-résurrection sync (code + tests) | Renforcé (session actuelle) |
| Occurrences multiples via `storageKey` (tests) | Renforcé |
| Export/import map `sessionFeedbacks` (tests synthétiques) | Renforcé |
| Parcours navigateur réel + IndexedDB | **BLOQUÉ — Unlock** |
| Persistance réelle après reload | **Non démontrée** (pas de mock = preuve) |

## Procédure exacte (à faire de ton côté)

1. Dans l’onglet navigateur Momentum (`http://localhost:3001`), cliquer **Unlock the app**.
2. Répondre ici : « Unlock fait » (ou équivalent).
3. **Ne pas** me demander d’écrire dans ton profil personnel.
4. Idéalement : profil / stockage de test isolé (compte anonyme / autre storageKey).
5. Ensuite je poursuivrai uniquement le parcours Feedback isolé :
   - ouvrir Feedback,
   - notes exécution ≠ personnelle,
   - évaluer un exercice,
   - enregistrer,
   - recharger la page,
   - réouvrir et vérifier,
   - captures dans `diagnostics/mafe-af1/`.

Sans ton Unlock, AF2 reste en attente.
