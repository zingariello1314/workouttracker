# CSC-0.1 — Mécanismes de reprise existants

**Cible préparée :** CSC-5. Aucune implémentation.

## Mécanisme principal trouvé

`detectLifePhase` (`userTrainingState.js:99-129`) :

- `DEVELOPING` si `tenureDays < 45`
- `BEGINNER` si tier débutant
- `RETURNING` si ≥ 3 dates d’entraînement, **maxGap ≥ 18**, et une date dans les 21 jours précédant la dernière
- `PLATEAU` / `REBUILDING` selon progression et charge
- sinon `null`

Le gap interne entre deux séances est `jours entre dates - 1`.

## Scénarios de gap (calcul aligné sur le code)

| Interruption | maxGap | RETURNING si ≥ 3 séances et reprise récente |
|---|---|---|
| 3 j | 3 | non |
| 6 j | 6 | non |
| 10 j | 10 | non |
| 18 j | 18 | oui |
| 30 j | 30 | oui |

## Ce qui n’existe pas dans ce seuil

- pas d’adaptation à la fréquence (1×/semaine vs 6×/semaine)
- pas de lecture de `dayJustifications.maladie`
- pas de reprise par exercice dans ce seuil de phase
- pas de distinction séance partielle vs reprise progressive dans `detectLifePhase`

D’autres moteurs (progression, trajectoires, P7) existent, mais le seuil 18 j reste un interrupteur fixe de phase.

## Comparaison de fréquences

Six jours sans séance est un trou normal pour une pratique hebdomadaire, et une interruption pour une pratique quasi quotidienne. Le code actuel ne fait pas cette distinction au moment de poser `RETURNING`.
