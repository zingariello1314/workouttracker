# MA3-A — Vérification complémentaire (clôture)

Date : 2026-11-29  
HEAD : `6443f1e07450f39d6bd9f183fc49dcfa59f80988` (aucun commit)  
Preuves : `MA3A-VERIFICATION-EVIDENCE.json`  
Conserve : `MA3A-CLOSURE.md` + `MA3A-FINAL-EVIDENCE.json`  
Pas de MA3-B.

## A. Révisions

- Modifications verify : tests `tests/ma3a-verify/`, `playwright.ma3a-verify.config.js`, cloisonnement sessions + shutdown master-only, docs LIFECYCLE/CONTRACTS.
- **playwright-report-perf/** : modifié le 2026-11-29 ~20:38 par le `--list` MA3-A (réécriture report) — **pas restauré** ; nouvelles preuves dans `assistant/eval/ma3a-verify/` uniquement.
- Chantier P8 / sport : non modifié dans cette vérification.

## B. Baseline navigateur

Commande réelle :

```
npx playwright test --config=playwright.ma3a-verify.config.js
→ 4 passed (2.4m)
```

| Point | Résultat |
|-------|----------|
| A/B 3 runs | `browser-baseline-AB.json` — enabled=false, pas de session, pas de DevBridge |
| Référence historique pré-MA3-A | **Non reconstruite** (arbre local mixte P8+MA3-A ; pas de checkout destructif) |
| A vs B | Sur l’arbre actuel, B ≡ A (infra dans le bundle mais inactive) |
| Long Tasks | Présents au démarrage app (ex. 363–536 ms) — **préexistants / shell Momentum**, non attribués au streaming assistant (désactivé) |
| Clic « Intelligence » | Timeout overlay sidebar — **préexistant UX**, pas une régression assistant |
| C–H | `situations-C-H.json` + preuves E/F chromium |

## C. Appairage Chromium

`pairing-browser.json` : mauvais code 401, redeem 200, reuse 401, session≠shutdown (403), cross-session conversation **404**, revoke→401.  
TTL code 60 s ; session 43200 s ; rate limit 8/60 s.

## D. Streaming E2E

`stream-e2e-chromium.json` : Chromium → assistantClient/fetch → service → Ollama → **Qwen** ; événements `state`, `text.delta`, `text.done` ; réponse `PONG` ; **FakeProvider: false**.

## E. Annulation

- Guard in-page Chromium : late/stale rejetés (`cancel-visible-browser.json`).
- E2E Ollama : cancel_requested 853 ms, acked 981 ms, deltas SSE post-cancel **non affichés** (`cancel-e2e-ollama.json`).
- `inferenceAbortProven: false` (R-MA2-01 ouvert).

## F. Cycle de vie

Voir `v2/LIFECYCLE-SOURCE-OF-TRUTH.md`.  
UI **ne démarre/arrête pas** encore le service (MA3-C). Préférence ≠ exécution.

## G. Tests

| Suite | Résultat |
|-------|----------|
| unittest assistant | 48 OK |
| vitest generationGuard | 3 OK |
| Playwright ma3a-verify | **4/4 passed** |
| npm run test:perf (Garmin historique) | Non réexécuté (évite écraser preuves ; instruments listés précédemment) |

## H. Contrats MA3-B

`v2/CONTRACTS-INVENTORY-MA3A.md` — routes, auth master/session, ce que chaque espace peut raccorder.

## Portes V1–V7

| Porte | Verdict |
|-------|---------|
| **V1** Préservation | **GO** |
| **V2** Baseline navigateur | **GO** (référence actuelle contrôlée ; historique non reconstruit) |
| **V3** Sécurité appairage | **GO** |
| **V4** Communication E2E | **GO** |
| **V5** Annulation visible | **GO** |
| **V6** Performance | **GO conditionnel** (désactivé sans coût réseau ; long tasks démarrage préexistants ; saisie/sauvegarde sport non mesurées en profondeur) |
| **V7** Transition MA3-B | **GO** |
| **MA3-A définitive** | **GO conditionnel** |

### Avant MA3-B
Autorisation explicite ; ne pas figer la DA ; document artistique 30 sections à fournir.

### Reporté MA3-C
Démarrage/arrêt/redémarrage depuis Système ; réconciliation prefs↔processus ; preload/Windows explicites.

### Risques bloquants avant MA4
R-MA2-04 (confidentialité renforcée), R-MA2-05/06 (outils/analytique).

## Chemins ChatGPT

- `docs/momentum-assistant/MA3A-VERIFICATION-CLOSURE.md`
- `docs/momentum-assistant/MA3A-VERIFICATION-EVIDENCE.json`
- `assistant/eval/ma3a-verify/` (preuves brutes)
- Docs V2 inchangés + `LIFECYCLE-SOURCE-OF-TRUTH.md` + `CONTRACTS-INVENTORY-MA3A.md`
