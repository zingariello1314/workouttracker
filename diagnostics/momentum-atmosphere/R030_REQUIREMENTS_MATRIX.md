# R030 — Matrice cumulative SPEC historique + évolutions

Légende : **GO** démontré · **INHERIT** acquis tour antérieur · **PARTIAL** · **OPEN** · **HOLD** activation non autorisée

| ID | Exigence | Origine | Statut R030 | Preuve |
|---|---|---|---|---|
| MOD-01 | Modularisation Lab | R026 | INHERIT GO | R027 |
| UNIT-ATM | Unitaires Atmosphere | R023+ | INHERIT GO 55 | — |
| SPA | Fallback SPA | R027 | INHERIT GO | — |
| CAL-STRIPE | Familles barres Sport | SPEC+R018 | GO | r030_calendar_parity |
| CAL-REST | Repos justifié ≠ empty | SPEC | GO | rest cells DOM |
| CAL-SLEEP | Sommeil si Garmin | SPEC | OPEN (absent modèle seed) | — |
| CAL-STATS | Récap mensuel valeurs | SPEC | GO | statsText |
| MET-SAVE | Persist widgets isolés | R017+ | GO | atm-iso-r017 |
| MET-GTG | Passage densité compacte | R029 | GO | r030_metier_widget |
| MET-CHAL | man≠auto | R029 | GO (+2 man résiduel) | challengeOk |
| MET-XP | Dédup XP canonique | SPEC | GO | xp 1=1 |
| A4-13 | App Lock matrice serveur | R028 | INHERIT 13/13 | — |
| A4-ID | Identité serverLogin | R029 | INHERIT GO | — |
| A4-MAIL | Email mailbox isolée | R030 | GO | r030_a4_email_scroll |
| A4-SCROLL | restoreScroll mesuré | R028/30 | GO | finalY=320 |
| A4-ACT | Activation prod | SPEC | HOLD | — |
| AUD-LOOP | WASAPI loopback | R029/30 | GO | real-loopback |
| AUD-KIND | Modes source explicites | R030 | GO | captureKind |
| AUD-SPOT | Process Spotify | A1C | OPEN | CSPA absent |
| ART-LYR | 8 styles + sync LRC | SPEC | GO (LRC local) | r030_artistic |
| ART-EDGE | Ambient/Pulse/Liquid | SPEC | GO | edge families |
| ART-WP | Rotation wallpaper | SPEC | GO | w201→w210 |
| ART-CF | Cover Flow | SPEC | PARTIAL | present, 0 img |
| ART-SPOT-CTL | Seek Spotify UI | SPEC | OPEN | bridge |
| PERF-PROF | Economy/Bal/Qual/Auto | SPEC | GO | DPR costs |
| PERF-SOAK | 30 min non-HMR | R024/30 | GO (audio idle) | r030_perf_soak completed |
| WS | Campagne WS | R027 | INHERIT 27/0 | — |
| LOG-REDACT | Redaction logs | R028 | INHERIT | — |
| PRIV | Isolation / no personal write | Règle | GO | ephemeral UD |

Complément adaptatif R018 et SPEC V1 : exigences non listées ici restent couvertes par héritage R023–R029 sauf lignes OPEN/HOLD ci-dessus.
