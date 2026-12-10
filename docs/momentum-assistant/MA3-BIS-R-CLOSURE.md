# MA3 bis-R — Restitution (ChatGPT)

## Verdict global

**GO conditionnel**

- Clôture définitive MA3 bis : **GO conditionnel**
- Autorisation d’ouverture MA4 : **GO conditionnel** (pas d’ouverture automatique ; accès métier production toujours interdit)

## Portes R0–R8

| Porte | Verdict | Preuve |
|------|---------|--------|
| R0 Empreinte / manifeste | **GO** | `ma3bis-r-evidence/R0-FINGERPRINT.json` + `MANIFEST.json` / `MANIFEST.sha256` |
| R1 R-MA2-04 réseau | **GO_OBSERVATION_PLUS_CODE_CONTROL** | `R1-NETWORK.json` — isolation absolue **non** revendiquée |
| R2 Verrouillage / révocation | **GO conditionnel** | API `scope=owner` + câblage UI ; Chromium 11 étapes **partiel** |
| R3 Contrat authz métier factice | **GO** | `R3-AUTHZ.json` (12/12) — aucun accès MA4 production |
| R4 Lifecycle Ollama | **GO** | `R4-LIFECYCLE.json` + capture `screenshots/R4-lifecycle-ui.png` ; abort GPU **non** vérifié |
| R5 Résilience travaux | **GO** | `R5-RESILIENCE.json` (7/7) |
| R6 Continuité conversationnelle | **GO** | `R6-CONTINUITY.json` (couches séparées, FakeProvider) ; Qwen live non exécuté |
| R7 Frontend + Sport | **GO conditionnel** | Ops Workspace présentes ; System/Cycle de vie UI ; Sport sans écriture destructive |
| R8 Stockage / DPAPI | **GO** | `R8-STORAGE.json` ; wipe forensique **non** revendiqué |

## Corrections effectuées (cause réelle)

1. **Révocation au verrouillage** — `lockNow` ne faisait que masquer ; désormais événement `momentum:app-locked`, epoch `mi.assistant.privacyEpoch`, `revokeSession({scope:'owner'})`, `PairingStore.revoke_owner`.
2. **Contrats authz factices** — module `assistant/momentum_assistant/authz/` (identité serveur, scopes, isolation, absente/inconnue, lock/revoke).
3. **Manifeste** — exclusion de l’auto-référence ; empreinte séparée `MANIFEST.sha256` ; anonymisation diagnostics.

## Tests exécutés

- `scripts/ma3bis_r0_fingerprint.py`
- `scripts/ma3bis_r1_network.py` (phases pré-start / post-start / inférence / post-stop)
- `scripts/ma3bis_r2_lock_revoke.py` (unitaire + live 8791)
- `scripts/ma3bis_r3_authz.py`
- `scripts/ma3bis_r4_lifecycle.py`
- `scripts/ma3bis_r5_resilience.py`
- `scripts/ma3bis_r6_continuity.py`
- `scripts/ma3bis_r7_frontend_sport.py`
- `scripts/ma3bis_r8_storage.py`
- Chromium : auth Momentum, onglet MI, Système / Cycle de vie, navigation Sport (lecture seule)

## Tests non exécutés / incomplets

- Chromium R2 étapes 3–11 complètes (création travail UI, lock UI, multi-onglets, caches, unlock/réappairage UI)
- Workspace lazy-load resté sur « Chargement… » pendant l’automation
- Qwen live (continuité sémantique modèle réel) après redémarrage
- Perf Workspace avec/sans génération active
- Abort calcul GPU

## Limites résiduelles

- R1 : observation TCP + contrôle code ≠ isolation absolue / pare-feu durable.
- R2 : preuve API de révocation ; preuve UI Chromium incomplète (rejouer après HMR/rebuild).
- R4 : arrêt stream/provider documenté ; GPU non instrumenté.
- R8 : DPAPI = compte Windows courant ; DELETE SQL ≠ effacement forensique.
- MA4 : fixtures uniquement — **aucun** accès arbitraire IndexedDB/FS métier.

## Conditions impératives avant MA4 produit

1. Rejouer le parcours Chromium verrouillage 11 étapes avec frontend à jour (câblage lock→revoke).
2. Conserver l’interdiction d’accès métier production tant que les contrats authz ne sont pas branchés sur des outils réels **bornés**.
3. Ne pas ouvrir VIE / MA5 / mémoire personnelle / chantier F3.
4. Aucun commit sans autorisation explicite.

## Archive

Voir `docs/momentum-assistant/ma3bis-r-shareable-archive.zip` et `ma3bis-r-evidence/ARCHIVE-META.json` (SHA-256 archive + manifeste).

## Verdict final

**GO conditionnel** — réserves techniques majeures (réseau documenté, révocation API, authz factice, lifecycle, résilience, stockage) levées avec preuves. Ouverture MA4 **non automatique** ; reste conditionnée au parcours Chromium de verrouillage complet et à l’absence d’accès métier production.
