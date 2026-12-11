# Modifications / ajouts **banc de test** (non produit)

Tout ce qui suit est diagnostic / scripts / docs d’audit — **pas** le runtime utilisateur Momentum.

## Scripts (copiés dans `scripts-cibles/`)

| Fichier | Rôle |
|---|---|
| `ma3_fig_residual_a_home_lock_pair.mjs` | Test ciblé Home/lock/unlock/pair |
| `ma3_fig_residual_a_chat_sport.mjs` | Test ciblé chat SSE + Sport 5×/5× |
| `ma3_fig_residual_a_revocation_failure.py` | Révocation / closed-on-failure |
| `ma3_fig_residual_a_chromium.mjs` | Campagne consolidation (banc) |
| `_chat_api_probe.py` | Probe SSE API chat |

## Evidence & diagnostics

| Chemin | Rôle |
|---|---|
| `diagnostics/ma3-fig-residual-a/evidence/*` | JSON / logs / screenshots (sources) |
| `diagnostics/ma3-fig-residual-a/assistant-home/` | Home isolé assistant (token, locks, works) — **non recopié** ici (secrets) |
| `diagnostics/ma3-fig-residual-a/CHRONOLOGIE_ET_CAUSES_DUREE.md` | Chronologie (hors ce pack si non listée ; reste dans le repo) |
| `diagnostics/ma4-a-prep/**` | Prep MA4-A isolée |
| `docs/momentum-assistant/ma4-a-prep/**` | Rapport + zip + sha (recopiés dans `ma4-a-separe/`) |
| `docs/momentum-assistant/ma3-fig-residual-a/` | Docs résiduels éventuels |

## Contenu banc dans les scripts de consolidation (exemples)

Sans être du code produit : réécriture Playwright `8000→8001`, `ownerPrivacyUnlock` de banc, filet SSE chat, timeout global `FIG_RESIDUAL_TIMEOUT_MS`, `mark`/`assert` de campagne.

## Non inclus volontairement dans le pack partageable

- `SYNTH-CREDENTIALS.local.json`
- `assistant-home/token`, `works.db*`
- Homes personnels `LocalAppData\MomentumAssistant`
