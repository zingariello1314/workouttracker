# AF2 — notes navigateur

## Protocole
1. Unlock (si gate présent)
2. Sport → Session feedback
3. Répondre effort = 9 (sans sauvegarder)
4. Vérifier apparition « Questions contextuelles »
5. Fermer sans Save

## Protection données
Aucune écriture IndexedDB sur le compte personnel.

## Observations session 2026-12-09
- Unlock peut réapparaître après `navigate` / reload (parfois `disabled`)
- Feedback ouvert live OK entre deux unlock ; effort→contextuel non re-capturé en fin de session (gate)
- Feedback rapide AF1 déjà capturé : `../mafe-af1/screenshots/af1-feedback-rapide-live.png`
- Apparition conditionnelle AF2 : **prouvée** en tests UI (`SessionFeedback.test.jsx` partiel vs plan + justification « programme enregistré »)
- Live effort→contextuel : à rejouer manuellement si Unlock stable — **sans Save** sur compte perso
