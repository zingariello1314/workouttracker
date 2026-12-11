# MA3 — FIG résiduel A

Campagne ciblée (pas de campagne générale MA3). Aucun commit. Aucune direction artistique.

## Cause exacte — hydratation auth

**Verdict : défaut du banc de test (principal), pas une refonte auth produit.**

1. `Header` « Se connecter » ouvre l’onglet `auth` (`setActiveTab('auth')`), pas un modal inline.
2. `AuthPage` utilisait des `Input` **sans** `name`/`autoComplete` username — le sélecteur Playwright `input[name=username]` manquait → `login_form_missing_fallback_inject`.
3. Le banc appelait **toujours** `seedServerAuth` (tokens + IDB injectés), même après un éventuel submit.
4. Conséquence : `AppLock.lockNow` no-op si `currentUser` guest → `lock_via_event_fallback` / `privacy_lock_direct_from_sport`.

Correctifs banc : `scripts/ma3_fig_residual_a_chromium.mjs` (login AuthPage réel, labels, **aucun** seed, **aucun** privacy-lock direct).  
Correctif produit minimal : `name`/`autoComplete` sur les champs login (`AuthPage.jsx`) pour a11y + sélecteurs stables.

Preuve partielle acquise : après login réel → `access=true`, `bodyGuest=false`, `rememberedUserId` hydraté, identité stable après nav MI et reload.

## Cause exacte — re-lock avant appairage

**Verdict : comportement produit**, pas un défaut du pont privacy-lock.

`HomePage.onUnlockHomeWelcome` (`src/components/HomePage.jsx`) appelle `lockNow()` lorsque `lockReady` après le parcours « Unlock the app ». Le banc qui clique ce bouton après configuration PIN déclenche donc `/privacy/lock` légitimement → challenges `owner_locked` jusqu’à `privacy/unlock` propriétaire.

Test ciblé : `scripts/ma3_fig_residual_a_home_lock_pair.mjs` → preuve `diagnostics/ma3-fig-residual-a/evidence/HOME-LOCK-PAIR.json`.

## Verrouillage effectif

- Contrôle produit : `Header` `aria-label="Verrouiller l'application"` → `AppLock.lockNow` → `createAssistantHostClient().privacyLock()`.
- Banc résiduel : **interdit** event fallback et fetch privacy-lock direct.
- État : bouton visible seulement si `lockReady` (`mode` + `codeHash` + `salt`). Le banc écrit désormais `mode:'pin4'` (pas seulement `lockMode`).

## Révocation en fonctionnement / échec

Fichier : `diagnostics/ma3-fig-residual-a/evidence/REVOCATION-FAILURE.json`.

| Question | Réponse mesurée |
|----------|-----------------|
| Quand `privacy_locks.json` est consulté | `get_session` + `create_challenge` (relecture disque) |
| Réévaluation pendant fonctionnement | **oui** (sans redémarrage) |
| Ancien jeton après échec transmission live | **refusé** à la prochaine validation si filet disque posé (mesure ≈ 14–21 ms) |
| Fenêtre résiduelle | ≈ 1 requête en vol / prochaine auth |
| Politique | `closedOnFailure=true` si assistant up + durable OK (`api_v1_assistant_host._privacy_lock`) |

**Non revendiqué :** purge `sessionStorage` seule ≠ révocation immédiate multi-clients.

## Assertions corrigées (contrat)

- `challenge_while_locked_blocked` : HTTP **403** + `owner_locked` ; contrôles positifs avant lock / après unlock.
- `works_preserved_after_repair` : relecture **200** + intersection d’IDs travaux (403 ≠ perte ni récupération).

## Conversation

`sendChat` legacy cherchait `document.body.innerText` (contaminé par le message user).  
Banc résiduel : noeuds assistant uniquement + `messageId` / statut / needle dans la **nouvelle** réponse.

## Sport

Fixture IndexedDB isolée (exercices/séries synthétiques). Grille 5×5 prévue dans le banc ; exécution dépend de l’état lock/pair du run.

## Tests

| Test | Statut |
|------|--------|
| Auth réelle Chromium | Exécuté — OK hydratation |
| Révocation échec API | Exécuté — PASS |
| Pair + chat + lock bouton | Exécuté partiel — voir `assertions.json` / console |
| FIG-5 5×5 complète | Partiel selon run |
| Crash brutal / concurrence clients | **Non exécuté** (dette conservée) |
| Audits réseau/DPAPI/SQLite déjà acceptés | Non recommencés |

## Défauts résiduels

1. Alignement backend host ↔ home isolé (port 8000 fantôme Windows → banc sur **8001** + route Playwright).
2. Visibilité `lockReady` Header après seed PIN IDB (sensible au champ `mode`).
3. Overlay home / stabilité clic « Se connecter ».
4. Titres en clair : décision produit ouverte.
5. Quatre travaux synthétiques home personnel : documentés, non supprimés.

## Verdict MA3 (ce chantier)

**GO conditionnel** maintenu — acquis privacy-lock serveur / lifecycle / delete / idempotence inchangés ; hydratation auth réelle démontrée ; révocation échec fermé proportionné en code + preuve API ; preuves Chromium lock-bouton / chat isolé / FIG-5 à consolider sur run vert.
