# MA3 — FIG FINAL VERIFICATION (complément ciblé)

Complément versionné aux preuves historiques `MA3-FIG-FINAL-SHARE.zip` (empreinte externe déjà corrigée : `a1625934…`).  
**Pas de nouvelle phase. Pas de MA4. Aucun commit. Aucune direction artistique.**

Stockage de test : `diagnostics/ma3-fig-final-verify/assistant-home` (isolé).  
Fixtures résiduelles dans `~/.momentum-assistant` : **documentées, non supprimées** (`RESIDUAL-PERSONAL-HOME-FIXTURES.json`).

---

## Réponses aux 16 questions

| # | Question | Verdict |
|---|----------|---------|
| 1 | Backend actif expose `privacy-lock` ? | **Oui** (OpenAPI live après redémarrage uvicorn) |
| 2 | Verrouillage depuis Sport ? | **Oui** via pont hôte `/api/v1/assistant-host/privacy-lock` (MI démonté). AppLock Header peut no-op si `currentUser` guest — pont host exécuté depuis Sport |
| 3 | Anciens jetons refusés 2 onglets ? | **Oui** (401/401 après lock) |
| 4 | Si révocation échoue ? | `closedOnFailure=false` ; `serverRevocationConfirmed=false` ; filet `privacy_locks.json` ; `pendingFailureFlag` ≠ garantie |
| 5 | Lock après redémarrage assistant ? | **Oui** — contrat réel : état durable disque (plus volatil mémoire seule) |
| 6 | Travaux après unlock + réappairage ? | **Oui** — reprise Qwen retrouve le marqueur synthétique |
| 7 | FIG-5 Sport pendant génération ? | **Partiel** — gen active tab2 + Sport/lock exécutés ; grille 5×5 comparative incomplète (overlay) |
| 8 | Écarts perf ? | Échantillon `baseline_0` : nav 64 ms, interact 1260 ms, 4 long tasks ; pas de régression sévère attribuée |
| 9 | Suppression Workspace ? | **Oui** via `POST {action:'delete'}` |
| 10 | Cause HTTP 405 ? | `do_DELETE` global → 405 ; le client n’utilise pas DELETE. FIG-3 avait marqué 405 comme pass à tort |
| 11 | Qwen reprise naturelle ? | **Oui** (marqueur + correction après restart/unlock) |
| 12 | Idempotence clients ? | **Oui** après correctif `requestId` (1 message ; conflit explicite) |
| 13 | Stockage après crash ? | `PRAGMA integrity_check = ok` sur DB isolée |
| 14 | Stop propriétaires depuis Momentum ? | **Oui** — `assistant-host/stop` : assistant + Ollama owned arrêtés, ports fermés |
| 15 | Données en clair ? | **Titres** oui (confirmé FIG-6) ; corps messages protégés DPAPI si actif |
| 16 | Réserves bloquant MA4 technique ? | Voir verdicts + liste ci-dessous |

---

## Correctifs dans le périmètre (preuve ≠ code mort)

1. **`pair-challenge` décorateur mal placé** sur `_user_durable_id` → 422 `query.user` — corrigé.
2. **`PairingStore` verrou durable** `privacy_locks.json` + filet host si live échoue.
3. **AppLock** purge `sessionStorage` même sans Runtime monté.
4. **Idempotence stream** : même `requestId` → replay ; contenu différent → `idempotency_conflict`.

---

## Chronologie Chromium (extraits)

1. Backend OpenAPI : `privacy-lock` / `privacy-unlock` présents.
2. Compte synthétique + home isolé ; appairage Trinity OK.
3. Chat Qwen marqueur `FIGV_SECRET_*` ACK OK ; works list 200.
4. Onglet 2 appairé ; génération longue démarrée.
5. Tab1 → Sport → lock (event + pont host) → ack 200 `locked`.
6. Anciens jetons A/B → 401.
7. Challenge verrouillé → HTTP **403** `owner_locked` (refus effectif).
8. Restart assistant pendant lock → `privacy_locks.json` conserve owner ; challenge toujours refusé.
9. Unlock host OK ; réappairage OK ; reprise Qwen OK.
10. Ops delete : DELETE=405, POST delete=OK, plus présent.
11. Idempotence SSE : `userMsgCount=1`, conflit signalé.
12. Lifecycle stop host : assistant+ollama owned down.

Preuves brutes : `docs/momentum-assistant/ma3-fig-final-verification-evidence/`  
JSON machine : `MA3-FIG-FINAL-VERIFICATION.json`

---

## Confidentialité (limites documentées)

| Champ | Protection config test |
|-------|------------------------|
| Corps messages | Chiffrement DPAPI CurrentUser (si activé) |
| Titres travaux | **En clair** (confirmé, non « éventuel ») |
| pinned / archived / ids | Métadonnées en clair |
| Jeton maître | Fichier ACL local, jamais au navigateur |

Aucune migration chiffrement titres dans cette intervention.

---

## Trois verdicts

| | Verdict |
|--|---------|
| **A — Clôture définitive MA3** | **GO conditionnel renforcé** — preuves Chromium lock/Sport/Qwen/delete/idempotence/lifecycle acquises ; FIG-5 grille 5×5 et auth hybrid AppLock restent conditionnels |
| **B — Ouverture technique MA4 (fixtures)** | **GO conditionnel** — après autorisation explicite ; pas d’ouverture auto |
| **C — Accès données personnelles réelles** | **NON** |

### Conditions restantes avant C

1. Hydratation auth réelle (plus guest) pour AppLock Header → host sans pont de secours.
2. FIG-5 5×5 comparative complète sans overlay bloquant.
3. Décision produit sur chiffrement des titres.
4. Validation métier bornée hors FIG.

---

## Archive

Procédure anti-circularité respectée : manifeste → ZIP → empreinte **externe uniquement**.  
Voir `MA3-FIG-FINAL-VERIFICATION.sha256` (hors ZIP).
