# Chronologie & causes de durée — MA3 FIG résiduel A + MA4-A (session arrêtée)

**Statut :** document de relation uniquement — aucune correction prescrite ici.  
**Périmètre :** intervention arrêtée par l’utilisateur car trop longue (~1 h+).  
**Fuseau :** Europe/Paris (horodatages locaux Windows / ISO UTC des artefacts).

---

## 1. Ce que le prompt initial impose (et pourquoi ça coûte du temps)

Le brief dual-track initial (MA3 résiduel FIG + préparation MA4-A isolée) combine des exigences qui, **prises ensemble**, allongent mécaniquement le mur d’horloge, même sans « mauvaise volonté » du banc.

| Exigence du prompt | Effet direct sur la durée | Conséquences en cascade |
|---|---|---|
| **Auth réelle** (AuthPage, pas `seedServerAuth` / pas inject `currentUser`) | Chaque scénario Chromium recommence login UI (~5–20 s) + hydratation tokens | Échec hydratation → guest → PIN/lockReady faux → re-runs ; pas de raccourci test |
| **Verrouillage via contrôle produit uniquement** (Header / Home unlock → `lockNow`, pas privacy-lock direct de test) | Attente UI `lockReady` + clic + HTTP pont hôte | Si le clic ne produit pas d’HTTP, diagnostic long ; si `lockNow` part, reverrouillage host avant pair |
| **Révocation / échec fermé** prouvés (challenge `403 owner_locked`, tokens morts, `closedOnFailure`) | Chaîne lock → probes → unlock propriétaire → re-pair | Une étape ratée invalide les suivantes ; tentation de rejouer toute la chaîne |
| **Assertions conversationnelles isolées** (ACK marqueur, correction, pas miroir user) | Génération Qwen réelle (Ollama) + attentes DOM ou SSE | Timeouts 90–180 s par message si sélecteurs UI absents ; double ACK / parsing |
| **Benchmark Sport 5× avec / sans génération** | 10 navigations Sport + 1 génération parallèle | Minutes même quand Sport est « OK » (~0,5–0,6 s/nav) |
| **Campagne Chromium de consolidation « complète »** | Enchaîne auth + PIN + fixture + pair + chat + onglet 2 + lock + unlock PIN + repair + chat2 + 5×5 | Conçue pour ~10–15+ min ; chaque échec mid-course pousse à **relancer** |
| **Home isolé assistant** (`diagnostics/.../assistant-home`) + API résiduelle `:8001` vs défaut produit `:8000` | Route Playwright 8000→8001 obligatoire (`VITE_AUTH_SERVER_BASE=http://localhost:8000`) | Mauvaise réécriture → lock sur mauvais home / pas d’HTTP observé → fausses pistes |
| **Ne pas contourner la sécurité** | Interdit les seeds qui raccourciraient le chemin | Obligatoire de rester sur chemins lents « légitimes » |
| **MA4-A en parallèle** (cartographie, registre, fixtures, archive) | Travail utile mais concurrent au Chromium | Charge cognitive + I/O disque ; ne débloque pas le lock Chromium |
| **Preuves / archives / SHA / verdicts** | Travail de fin de piste | Souvent reporté tant que Chromium n’est pas vert → allonge la session perçue |
| **Consigne ultérieure** : tests ciblés, **une** consolidation, pas de campagne 14 min pour une fix locale | Réduit le coût *si* respectée tôt | Avant ce virage, le pattern était « fixer → relancer campagne » |

**Lecture utile :** le temps n’est pas seulement « Chromium lent ». C’est le **produit cartésien** de (parcours UI réel) × (host privacy) × (générations LLM) × (isolement ports/homes) × (politique anti-contournement) × (rejeux après échec).

---

## 2. Causes profondes techniques observées (pas des symptômes seuls)

### 2.1 Produit — reverrouillage après « Unlock the app »

- **Cause :** `HomePage.onUnlockHomeWelcome` appelle `lockNow()` si `lockReady` (`HomePage.jsx`).  
- **Déclencheur banc :** `waitHomeReady` clique « Unlock the app » pour sortir du shell home.  
- **Effet :** après PIN + unlock préflight, un simple reload / `waitHomeReady` **repose** le verrou hôte → `pair/challenge` en `403 owner_locked` **avant** le test de lock intentionnel.  
- **Nature :** comportement **produit** AppLock → pont `privacy-lock`, pas un bypass de sécurité du banc.  
- **Conséquences :** échecs `trinity_paired` / `challenge_before_lock_ok` ; chat sauté ; cascade d’assertions rouges ; relances consolidation.

### 2.2 Banc — réécriture API `localhost:8000` → `:8001`

- **Cause config :** `.env.local` / `.env` fixent `VITE_AUTH_SERVER_BASE=http://localhost:8000`.  
- **`getMomentumApiV1Base()`** retombe donc sur `:8000` (ghost personnel) alors que le banc résiduel utilise uvicorn `:8001` + home isolé.  
- **Bug Playwright observé :** `route.continue({ url })` sous Windows **ne propageait pas** de façon fiable → `privacyHits=[]` malgré clic Header.  
- **Correctif banc (fait plus tard) :** `route.fetch` + `route.fulfill`.  
- **Conséquences avant correctif :** classification erronée possible (« lock UI sans host ») ; home personnel vs résiduel divergents ; ~30 s de tests ciblés « verts partiels » puis EXIT=1.

### 2.3 Banc — sélecteurs chat UI absents

- **Symptôme :** `getByRole('textbox', { name: /Message/i })` timeout 8–20 s.  
- **Cause probable :** Espace de travail MI non monté / overlay / libellé différent — **pas** une panne Ollama.  
- **Preuve :** SSE `POST /v1/conversations/{id}/messages` avec `Accept: text/event-stream` renvoie `ACK_*` en **~350 ms**.  
- **Conséquences :** jusqu’à 90–180 s d’attente inutile par message si on reste sur DOM seul ; échec consolidation chat alors que le modèle répond.

### 2.4 Infra — uvicorn `:8001` « zombie »

- **Symptôme :** port LISTENING, TCP connect OK, HTTP `/api/v1/health` **timeout**.  
- **Effet :** tout privacy-lock / auth via pont semble mort ; tentation de redémarrer « tout ».  
- **Action prise :** redémarrage **ciblé** de `:8001` seulement (assistant `:8791` et Vite `:3001` conservés).

### 2.5 Harness agent — shells ~30 s / PowerShell + stderr

- **Symptôme :** commandes `node … 2>&1 | Tee-Object` marquées `aborted` ~31 s ; `console.error` → `NativeCommandError` PowerShell.  
- **Conséquences :** tests longs tués mid-flight ; relance détachée via `Start-Process` ; double exécution ; logs tronqués.

### 2.6 Pattern méthodologique initial (avant virage « ciblé »)

- Corriger une hypothèse locale → **rejouer la campagne Chromium complète** (~14 min).  
- Multiplie le temps par le nombre d’hypothèses (auth, route 8000, lock DOM, unlock post-welcome, chat DOM, bouton Header manquant…).

---

## 3. Ce qui était déjà démontré (ne pas recompter comme « à refaire »)

| Artefact | Moment approx. | Résultat |
|---|---|---|
| `REVOCATION-FAILURE.json` | 10/12 ~22:06 | PASS — filet disque + `owner_locked` (~14 ms fenêtre mesurée) |
| Login AuthPage réel | campagnes + home-lock-pair | PASS — non-guest, token access |
| `HOME-LOCK-PAIR.json` | 11/12 ~00:55 | PASS ~25 s — lock Header → privacy-lock 200 → challenge 403 → unlock → redeem |
| `WORKS-PRESERVED.json` | 11/12 ~00:56 | PASS ~4 s API — works après lock/unlock/re-pair |
| `CHAT-API-PROBE.json` | 11/12 ~01:09 | PASS — SSE ACK ~348 ms |
| `CHAT-SPORT.json` | 11/12 ~01:14 | PASS ~25 s — chat SSE + Sport 5×/5× |
| MA4-A zip + SHA | 11/12 ~00:56 | Archive + `RAPPORT_MA4A_PREPARATION.md` |
| Cartographie graft (exploration) | [Read-only exploration MA4-A](b62de48e-35f6-4728-87c1-62fec6198a34) | SoT sport / 8 fenêtres / GTG distinct — déjà reprise dans `diagnostics/ma4-a-prep/` |

---

## 4. Chronologie des manipulations (session)

Ordre logique / horaire local. « Manipulation » = action agent (script, process, patch banc, pas commit produit métier hors banc).

### Phase A — Brief dual-track & première approche large

1. Orientation graft / lecture prompt MA3 résiduel + MA4-A (pas de commit, pas MA5, pas données perso).  
2. Mise en place home isolé assistant + evidence sous `diagnostics/ma3-fig-residual-a/`.  
3. Scripts propriétaires : `ma3_fig_residual_a_chromium.mjs`, révocation `ma3_fig_residual_a_revocation_failure.py`, credentials synthétiques.  
4. Démarrage / maintien services : Vite `:3001`, uvicorn résiduel `:8001`, assistant `--home …/assistant-home` `:8791`, Ollama `:11434` ; ghost `:8000` souvent encore présent.  
5. Tentatives de **campagne Chromium complète** (pattern coûteux) — auth, PIN IndexedDB, Sport, lock Header, chat ACK, 5×5.  
6. Échecs récurrents : hydratation / guest (corrigé côté AuthPage `name=` / parcours réel) ; `challenge_while_locked` encore 200 ; privacy-lock non vu ; FATAL `lock_button_missing_no_fallback_allowed` (artefact `FIG-RESIDUAL-A-FATAL.prev.json`).  
7. Piste MA4-A parallèle : cartographie, `tool-registry.v0.json`, `authz-rules.v0.json`, fixture, validateur, rapport prep.

### Phase B — Virage méthodologique (demande utilisateur « ~1 h, plus de campagne 14 min »)

8. Statut demandé : étape courante / dernier résultat / vrai blocage.  
9. Création / durcissement du test **ciblé** `scripts/ma3_fig_residual_a_home_lock_pair.mjs` (timeout global 90 s).  
10. Constat EXIT=1 : `product_lock_invoked` via Header mais `privacyHits=[]`, challenge encore 200, residual `privacy_locks` vide ; lock personnel ancien ailleurs.  
11. Diagnostic : `route.continue` insuffisant ; passage à **`route.fetch` + `fulfill`** ; clic DOM `aria-label="Verrouiller l'application"` ; écoute `momentum:app-locked` + `request` host.  
12. **home-lock-pair PASS** (~25 s) : privacy-lock 200, challenge 403 `owner_locked`, unlock propriétaire, redeem OK. Classification : **produit** AppLock→host ; banc doit unlock légitime avant pair.  
13. Portage de la même réécriture route + clic DOM dans `ma3_fig_residual_a_chromium.mjs`.  
14. Test API **works_preserved** (script Python one-shot) → `WORKS-PRESERVED.json` PASS.  
15. MA4-A : validation fixture, zip `MA4A-PREP-ARTIFACTS.zip`, SHA256, MAJ courte du rapport prep (table livrables).  
16. Script ciblé `ma3_fig_residual_a_chat_sport.mjs` ; échecs harness PowerShell → `Start-Process` détaché ; chat DOM timeout puis preuve SSE ; fix assertion ACK (preview contenait ACK mais `ok:false`) → **CHAT-SPORT PASS**.  
17. Probe `_chat_api_probe.py` (JSON puis SSE) pour isoler Ollama vs UI.

### Phase C — Consolidation unique (après scénarios ciblés verts)

18. Préflight : `:8001` HTTP zombie → **kill PID uvicorn coincé** + redémarrage ciblé avec `MOMENTUM_ASSISTANT_HOME` résiduel.  
19. Ajout timeout global `FIG_RESIDUAL_TIMEOUT_MS` (défaut 900000) + `process.exit(124)` sur timeout dans la campagne résiduelle.  
20. `mark()` passé de `console.error` à `console.log` (éviter NativeCommandError).  
21. **1ʳᵉ consolidation** (PID ~34520) : auth OK, mais `pair` en 403 car reverrouillage post-`waitHomeReady` — arrêt / analyse.  
22. Patch banc : `ownerPrivacyUnlock` avant first pair + retry challenge si 403 (API privacy/unlock propriétaire — pas un contournement).  
23. **2ᵉ consolidation** (PID ~36968) : pair OK, mais chat UI throw avant filet SSE → ASSERT chat fail.  
24. Patch : `sendChatAwaitAssistant` ne throw plus sur textbox manquant ; filet SSE immédiat.  
25. **3ᵉ consolidation** (PID ~37440) : chat ACK via `api_sse` OK ; works before lock OK ; puis **`ASSERT_FAIL:lock_button_visible`** (`lockReadyHint: null`) → `lock_button_missing_stop` — campagne encore en cours / incomplète quand l’utilisateur a stoppé l’agent.  
26. Arrêt utilisateur : trop long → demande du présent fichier (pas de nouvelle correction dans ce document).

### Phase D — Artefacts MA4-A / exploration

27. Exploration read-only graft [Read-only exploration MA4-A](b62de48e-35f6-4728-87c1-62fec6198a34) : cartographie SoT (WorkoutTrackerDB, ContextDB, Garmin, GTG distinct, 8 fenêtres `today…all`, exclusions). Contenu déjà aligné avec `diagnostics/ma4-a-prep/CARTOGRAPHIE_SOURCES.md` + contrats.  
28. **Pas de suivi correctif requis** sur cette exploration au moment de l’arrêt (livrables prep déjà sur disque).

---

## 5. Où le temps part vraiment (budget typique)

| Activité | Ordre de grandeur | Notes |
|---|---|---|
| Login AuthPage + waits home | 10–40 s | Répété à chaque Chromium |
| Attente `lockReady` / navigation Sport-Header | 5–30 s | Parfois bouton jamais visible (dernière consolidation) |
| Clic lock + privacy-lock HTTP | 1–6 s | Si route OK |
| Challenge / redeem / unlock API | <1 s | Rapide quand home correct |
| Chat UI timeout avant SSE | 8–180 s | **Gaspillage** si textbox absent |
| Chat SSE réel | 0,3–2 s | Preuve que le modèle n’est pas le goulot |
| Sport 5× + 5× | ~10–20 s | Ciblé OK |
| Campagne complète bout-en-bout | 10–15+ min | Surtout waits + 2 chats + tab2 génération longue |
| Relance après échec mid-course | ×N | Principal multiplicateur de la session |
| Harness abort ~30 s | pertes + relances | Coût invisible |
| Diagnostic graft / lecture spans | minutes | Utile, pas le goulot Chromium |
| MA4-A écriture artefacts | minutes | Indépendant Chromium |

**Synthèse :** le mur d’horloge de la session vient surtout de **(re)jeux Chromium complets + attentes UI chat/lock + reverrouillage produit non compensé assez tôt dans le banc**, pas de la lenteur intrinsèque d’Ollama ni des tests API ciblés (révocation, works, home-lock-pair, chat-sport une fois stabilisés).

---

## 6. État au moment de l’arrêt (fait, pas verdict final)

- **Ciblés verts :** auth réelle, home-lock-pair, révocation échec, works_preserved, chat SSE, sport 5×/5×, MA4-A prep archivée.  
- **Consolidation complète :** **non close** — dernière course : lock Header **non visible** après chat/pair/tab2 (`lock_button_visible` fail → stop branche lock).  
- **Process :** consolidation PID 37440 pouvait encore être vivante à l’arrêt agent ; à vérifier / tuer manuellement si besoin.  
- **Aucune** nouvelle phase, **aucune** correction dans ce fichier.

---

## 7. Fichiers touchés / créés par le banc (référence)

| Chemin | Rôle |
|---|---|
| `scripts/ma3_fig_residual_a_chromium.mjs` | Campagne consolidation (+ route fetch, unlock owner, SSE chat, timeout global) |
| `scripts/ma3_fig_residual_a_home_lock_pair.mjs` | Test ciblé lock/unlock/pair |
| `scripts/ma3_fig_residual_a_chat_sport.mjs` | Test ciblé chat + sport |
| `scripts/ma3_fig_residual_a_revocation_failure.py` | Révocation / closed-on-failure |
| `diagnostics/ma3-fig-residual-a/evidence/*` | JSON / logs / probes |
| `diagnostics/ma4-a-prep/**` | Cartographie, contrats, fixtures, validateur |
| `docs/momentum-assistant/ma4-a-prep/*` | Rapport + zip + sha256 |
| `src/components/...` AuthPage `name=` / AppLock retry (session antérieure au virage ciblé) | Ajustements produit mineurs pour auth/lock ready |

---

## 8. Lien prompt ↔ durée (phrase unique)

Le prompt de base demande une **preuve bout-en-bout sous contraintes de production** (auth réelle, lock produit, révocation fermée, chat modèle, sport×10, isolation home/API, anti-bypass) **et** une prep MA4-A : chaque contrainte élève le coût unitaire ; le **rejeu de la campagne complète** après chaque hypothèse a multiplié ce coût jusqu’au virage « tests ciblés + une consolidation » — consolidation elle-même encore freinée par reverrouillage produit + UI chat + Header lock parfois invisible.

---

*Document rédigé à la demande de l’utilisateur après interruption volontaire de l’agent. Pas de plan d’action correctif inclus.*
