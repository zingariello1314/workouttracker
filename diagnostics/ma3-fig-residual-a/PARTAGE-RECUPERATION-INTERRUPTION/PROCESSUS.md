# Processus au moment de la récupération

**Contrôle :** 2026-12-11 ~01:51 (Europe/Paris)  
**Action d’arrêt :** **aucune** — aucun processus tué (identification seule).

## Processus de test Chromium / scripts résiduels

| Critère | Résultat |
|---|---|
| `node … ma3_fig_residual_a_chromium.mjs` | **Absent** (PID consolidation 37440 / 36968 / 34520 morts) |
| `node … home_lock_pair` / `chat_sport` | **Absent** |
| Playwright / Chromium headless de campagne | **Aucun** processus Playwright identifié |

## Processus encore actifs (propriété `ZINGRIELLO\zinga`) — **services / IDE, pas tests**

| PID | Image | Rôle identifié | Arrêt recommandé ? |
|---|---|---|---|
| 32304 | node | Vite `--port 3001` (dev server projet) | Non (service banc / app) |
| 34680 | node | `npx vite --port 3001` (lié) | Non |
| 37608 | python | `uvicorn zlib_server:app --port 8001` | Non (API résiduelle) |
| 24872 / 1680 | python | `momentum_assistant --home …/ma3-fig-residual-a/assistant-home start` | Non (assistant isolé) |
| 28932 / 36428 | node | graft MCP CLI | Non (outil IDE) |
| 33472 | node | helper Cursor | Non |
| 10864 | python | worker multiprocessing (lié autre python :8000) | Non sans analyse |
| chrome * | chrome.exe | Chrome **utilisateur** (extensions, XR, audio) — pas `--headless` / pas Playwright | Non |

**Conclusion :** les tests interrompus ne tournent plus. Les processus restants sont des **services de développement** ou le **navigateur personnel** ; ils n’ont pas été arrêtés.
