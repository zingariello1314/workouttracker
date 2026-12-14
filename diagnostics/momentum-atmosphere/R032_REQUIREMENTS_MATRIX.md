# R032 — Matrice cumulative (SPEC V1 + R018 + tickets R032)

Légende : **GO** · **INHERIT** · **PARTIAL** · **OPEN** · **HOLD** · **N/A** · **NOT_TESTED**

Règle : une ligne PARTIAL ne devient pas GO parce que le code existe. Observation ≠ cause ≠ correction ≠ validation musicale réelle.

Sources : SPEC V1, R018, R031_REQUIREMENTS_MATRIX, tickets R032, `ATMOSPHERE_CODE_MAP.md`, preuves `proof/r032_*`.

---

## Tickets R032 (nouveaux)

| ID | Niveau | Statut | Preuve | Réserve |
|---|---|---|---|---|
| CLOCK-SYNC-01 | MUST | GO | `r032_clock_sync.json` + vitest | Validation musicale live continue recommandée |
| CLOCK-SYNC-02 | MUST | GO | restart/seek/lag/track_change cas | Session live longue NOT_TESTED R032 |
| LYR-TIMING-01 | MUST | GO | `lyricsTiming.irregular.test.js` | LRCLIB version mismatch peut rester non-constant |
| LYR-OFFSET-01 | MUST | GO | `lyricsOffsetStore.js` + inspecteur | Auto-search LRCLIB PARTIAL |
| LYR-TYPO-01 | MUST | GO | `r032_lyr_typo.json` short=base | — |
| LYR-TYPO-02 | MUST | GO | 8 captures `r032_typo_*.png` | Élégance subjective à confirmer user |
| MEDIA-SESSION-01 | MUST | GO | `r032_media_401.json` | 429 sous spam préflight — backoff à surveiller |
| MEDIA-LIFECYCLE-01 | MUST | GO | `r032_media_lifecycle.json` | Si warnings reviennent *sans* extension → réouvrir |

---

## Métier / calendrier (héritage + R032)

| ID | Niveau | Statut | Preuve | Réserve |
|---|---|---|---|---|
| MET-CHAL-PM1 | MUST | INHERIT GO | R031 challenge | — |
| MET-RESERVES | MUST | INHERIT GO | R031 metier_reserves | — |
| CAL-SLEEP | MUST | INHERIT GO | R031 calendar_sleep | — |
| CAL-REST / STRIPE / STATS | MUST | INHERIT GO | R030 | Exhaustivité stats = héritage, non rejoué R032 |
| SIZE-09 layout cal | REG | INHERIT PARTIAL | A3.3 | — |
| MET-QQ-ISO | REG | GO | `r032_metier_qq_prog` atm-iso-xp | — |
| MET-QQ-LIVE | MUST | PARTIAL | Bridge only | Compte live hors mutation |
| PROG-01/02 ContextDB | REG | GO | r032 programme isolé | Live user gated |
| MET-PROG-NO-F5 | REG | GO | update schedule + invalidation | E2E UI live PARTIAL |
| MUT-06 annex stores | REG | INHERIT PARTIAL | iso scope | Audit complet ouvert |

---

## A4 / Unlock / Loading

| ID | Niveau | Statut | Preuve | Réserve |
|---|---|---|---|---|
| A4-13 / MAIL / SCROLL / EXP | MUST | INHERIT GO | R028–R031 | Non relancés |
| A4-BOOT-FULL | MUST | GO | `r032_a4_boot_full.json` | data-boot layers PARTIAL |
| UNLOCK-25–28 U10 | MUST | GO | U10 + historical | — |
| LOAD-L07 | SHOULD | GO | L07 seed + studio | Signaux métriques boot PARTIAL |
| A4-A11Y | SHOULD | PARTIAL | focus studio | Immersif clavier lecteur limité |
| A4-ACT | MUST | HOLD | — | Autorisation explicite |

---

## Audio / artistique

| ID | Niveau | Statut | Preuve | Réserve |
|---|---|---|---|---|
| AUD-LOOP / KIND | MUST | INHERIT GO | R029–R030 | — |
| AUD-SPOT | MUST | INHERIT GO | R031 enum | — |
| AUD-SPOT-PLAYING | MUST | GO préflight | energy>0 R032 | Dépend lecture user |
| ART-LYR-8 | MUST | INHERIT GO | R030 | — |
| ART-LYR-AUTO | SHOULD | PARTIAL | R031 seed + inspecteur LRCLIB | Parcours réseau auto non prouvé R032 |
| ART-CF | SHOULD | INHERIT PARTIAL | R031 seed | Historique GSMTC réel / inertie OPEN |
| ART-SPOT-CTL seek | MUST | PARTIAL | bridge + MediaPlayer | Preuve UI live absente |
| ART-WP vidéo | MUST | OPEN | stubs 132 B | Médias réels requis |
| ART-MOTION / GUIDES / INSPECT | SHOULD | PARTIAL | CODE_MAP / unit | Démo immersive insuffisante |
| SPEC-8 capture opt-in | MUST | GO | consent + labels | — |

---

## Perf / build / priv

| ID | Niveau | Statut | Preuve | Réserve |
|---|---|---|---|---|
| ORIGIN-4173 | MUST | INHERIT GO | R031 allowlist | Non élargi au-delà |
| PERF-SOAK-R030 | MUST | INHERIT GO | R030 (audio idle) | Préservé |
| PERF-PREFLIGHT-R032 | MUST | PARTIAL | `r032_perf_preflight` | videoPlaying false |
| PERF-SOAK-IMM | MUST | OPEN | Non lancé | Bloqué vidéo |
| PERF-AUTO-LOAD | SHOULD | OPEN | — | Pendant soak |
| PRIV | MUST | GO | ephemeral / atm-iso | — |
| MOD-01 / UNIT / SPA / WS | REG | INHERIT GO | R027+ | — |

---

## SPEC MUST explicites (rappel, non dilués)

Tous les MUST taggés SPEC §0.2 / §2 / §3 / §4 / §6–8 / §13 restent tracés comme en R031 ; mises à jour R032 ci-dessus uniquement. **Aucune modification rétroactive de la SPEC.**

---

## Porte livraison (conditions restantes)

1. Vidéos welcome (ou banque) **réelles** → `videoPlaying`  
2. Soak immersif 30 min non-HMR gates continus  
3. Seek GSMTC depuis UI réelle  
4. QQ live equivalence  
5. HOLD activation — OK utilisateur  
6. Lignes artistiques encore PARTIAL (Motion, CF réel, associations)

---

*Fin matrice R032.*
