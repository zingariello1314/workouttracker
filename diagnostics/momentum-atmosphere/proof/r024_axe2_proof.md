# R024 AXE 2 — preuve A4 (boot expérimental, U10, accès transversal)

Chromium headless (Playwright, profil éphémère), Vite `:3012` `VITE_AUTH_MODE=local`. Aucun commit.
Runner : `scripts/atmosphere/r024_boot_transversal_proof.mjs`. Données brutes : `r024_boot_proof.json`
(run local connecté), `r024_boot_proof_unauth_3001.json` (run :3001 serveur, identité refusée → chemin non connecté).

## 1. Start → Loading Studio → Atmosphere → unlock canonique → Accueil (flag OFF par défaut)

Flag : `?atmosphereBoot=1` (persiste `momentum.atmosphere.bootFlow`) / `?atmosphereBoot=0` (purge). Dev/localhost seulement.
Réutilise `loadingBootHost` (couches réelles), `beginCanonicalUnlock`, `atmosphereHandoffConsumer` (HomePage).

| Vérification | Résultat |
|---|---|
| Flag OFF : `/` ne redirige pas | PASS |
| `/?atmosphereBoot=1` → Lab `?atmosphereLab=1&atmosphereBoot=1&atmosphereExperimentalLock=1` | PASS |
| Loading Studio visible (`atm-boot-loading`, couches immediate/interactive/media/sport) | PASS (chronologie dans le JSON) |
| Bouton Déverrouiller désactivé tant que immédiat+interactif ≠ ready, puis activé (même instant que l'overlay disparaît) | PASS (`btn.disabled:true` → `false`, `bootCriticalReady` ≈ 258 ms) |
| Media/Sport ne bloquent pas (restent `pending`/`ready`/`skipped` visibles, jamais simulés) | PASS (`media: pending`, `sport: ready` à l'ouverture) |
| Clic → accueil `/`, Welcome Gate non rejoué, handoff consommé, `bootDone=1` | PASS |
| Rechargement : pas de boucle de redirection | PASS |
| `?atmosphereBoot=0` : flag purgé, `/` normal | PASS |
| Non connecté : clic → `require-auth` → `/?returnAtmosphere=1`, aucun handoff, pas d'auth | PASS (run :3001) |

## 2. U10 — état prêt vs historique

- Cause de l'écart R023 : la capture « historique » était l'état **désactivé** (ardoise) du Welcome Gate ; le bouton Lab était toujours `disabled={false}`.
- Correctif A4 : `UnlockButton` reçoit `ready` (couches critiques) → `MomentumLegacyUnlockButton disabled={!ready}` : le Lab traverse désormais disabled→ready comme le Welcome Gate. Même composant des deux côtés.
- **Point d'attention (non tranché par moi)** : `git show HEAD:src/components/ui/MomentumBrandedLoading.jsx` montre que le bouton historique **prêt** est un dégradé cyan (`from-sky-500 to-cyan-400`, texte slate-950, halo cyan). Le composant partagé a ensuite été réécrit en « ardoise/verre » (modif concurrente, 01:01) : Lab et Welcome Gate sont donc cohérents entre eux, mais l'état prêt ne correspond plus au HEAD. À arbitrer par l'utilisateur.
- Preuves visuelles : `r024_u10_historical_disabled.png`, `r024_u10_historical_ready.png`, `r024_u10_lab_ready.png` (le Welcome Gate prêt n'a pas été atteint dans le dernier run — machine saturée, timeout 45 s).

## 3. Accès transversal sans remount (flag `?atmosphereTransversal=1`)

Overlay monté **au-dessus** de l'app (pas de navigation de page) ; Lab sous les providers de l'app (pas de second AuthProvider).

Run onglet Finance, champ saisi (`50`), scroll 179 px :

| Vérification | Résultat |
|---|---|
| Navigations de la frame principale pendant l'aller-retour | 0 |
| Nœud DOM de l'onglet identique après retour (`sameNode`) | PASS |
| Valeur du champ préservée | PASS (`50`) |
| Scroll préservé | PASS (179) |
| Onglet inchangé (`tabUnchanged`) | PASS (`finance`) |
| Sortie par le parcours canonique `return-context` | PASS |
| Handoff écrit | NON (`handoffWritten:false`) |
| Auth inchangée | PASS |

Captures : `r024_transversal_before_open.png`, `r024_transversal_atmosphere_open.png`, `r024_transversal_back_on_tab.png`.

## 4. Handoff ≠ autorisation

- Unitaire (`src/dev/atmosphereLab/boot/atmosphereBootFlags.test.js`, 10 tests PASS) : `isAuthorization:false`, handoff falsifié rejeté, `return-context` sans auth → `require-auth`, App Lock actif → `show-pin`.
- Chromium (premier run) : handoff forgé + profil vierge → `isAuthenticated:false`, aucun jeton ; overlay : aucun handoff écrit.

## Limites
- Preuve handoff-forgé et référence « Welcome Gate prêt » non rejouées dans le dernier run (lancement Chromium en timeout, machine saturée).
- App Lock configuré (PIN) non rejoué en Chromium ; couvert en unitaire seulement.
- Pendant l'overlay, l'app dessous reste active (fond WebGL non mis en pause) : coût perf non mesuré.
