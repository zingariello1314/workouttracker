# AF3.1 — résultats de tests

## Commande

```bash
npx vitest run src/utils/__tests__/sessionFeedback src/components/__tests__/SessionFeedback --reporter=json --outputFile=diagnostics/mafe-af3-1/vitest-sessionFeedback.json
```

## Résultat

- **173** tests
- **173** passés
- **0** échoués
- **15** fichiers

Dont nouveaux : `src/utils/__tests__/sessionFeedbackAf31.test.js` (sommeil publication, asOf, exclusions, votes logicalKey, contextes, exposition≠sélection, clearPreference).

## Non exécutés

- Suite Vitest globale hors `sessionFeedback*`
- Parcours Playwright E2E complet AF3.1 (votes/save/IDB) — voir `BROWSER.md`
- Tests manuels export/import bundle sport sur compte réel

## Régénération diagnostics

```bash
node diagnostics/mafe-af3-1/generate-af31-pack.mjs
```
