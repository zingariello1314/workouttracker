# R031 — Matrice exhaustive SPEC V1 + complément adaptatif R018

Légende statut : **GO** démontré cette campagne ou preuve citée · **INHERIT** acquis tour antérieur avec preuve · **PARTIAL** · **OPEN** · **HOLD** · **N/A** · **NOT_TESTED**

Règle porte : une exigence **absente** du tableau R030 **n’est pas** acquise par héritage. La SPEC n’est pas modifiée rétroactivement.

Sources : `Momentum_Atmosphere_SPEC_V1.md` (= `spec complementaire.md`), `R018_LEGACY_AND_RUNTIME_VALIDATION_REPORT.md` §H, `A3_3_ADAPTIVE_BUSINESS_VALIDATION_REPORT.md`, `ATMOSPHERE_CODE_MAP.md`, preuves `proof/r031_*` + héritages R023–R030.

Niveaux : **MUST** / **SHOULD** / **MAY** / **REG** (registre ingénierie / adaptatif sans tag SPEC).

---

## 0 — Méta et contraintes non négociables (SPEC §0)

| ID | Exigence | Niveau | Statut | Preuve exacte | Réserve |
|---|---|---|---|---|---|
| SPEC-0.1-LVL | Niveaux MUST/SHOULD/MAY appliqués à la recette | MUST | GO | Cette matrice | — |
| SPEC-0.2-01 | Préserver bibliothèque fonds / paramètres / comportement | MUST | INHERIT GO | Wallpaper bank + R030 rotation | — |
| SPEC-0.2-02 | Maîtrise utilisateur fond / musique / couleurs / heure / modules | MUST | PARTIAL | Studio + prefs ; immersion simultanée limitée | Soak immersif ouvert |
| SPEC-0.2-03 | Ne pas imposer palettes arbitraires | MUST | INHERIT GO | Fonds réels catalogue | — |
| SPEC-0.2-04 | Socle sans achat iBaila / API payante | MUST | GO | Capture native + GSMTC | — |
| SPEC-0.2-05 | Réutiliser données Momentum (pas 2e base séances/défis/GTG/XP) | MUST | GO | Harness → LocalWorkoutRepository scope isolé | Live user gated |
| SPEC-0.2-06 | Préserver auth, historique, règles métier, perf | MUST | PARTIAL | Auth/App Lock GO ; perf immersive OPEN | Soak immersif |
| SPEC-0.2-07 | UI fonctionnelle, pas maquettes factices | MUST | PARTIAL | Widgets/mutations isolées GO ; seek live PARTIAL | — |
| SPEC-0.2-08 | Pas rewrite hors périmètre / pas commit sans ordre | MUST | GO | Aucun commit R031 | — |
| SPEC-0.2-09 | Atmosphere ≠ verrouillage Windows ; pas mobile imposé | MUST | GO | Périmètre web local | — |
| SPEC-0.3-REF | Traçabilité attentes §0.3 (écran, musique, calendrier, séance…) | MUST | PARTIAL | Couverture par lignes ci-dessous | Voir OPEN/HOLD |

---

## 1–2 — Vision, états, sécurité (SPEC §1–2)

| ID | Exigence | Niveau | Statut | Preuve exacte | Réserve |
|---|---|---|---|---|---|
| SPEC-2-AUTH-AUDIT | Auditer frontière esthétique vs authentification réelle | MUST | GO | App Lock canonique + Unlock preview≠experimental | Activation prod HOLD |
| SPEC-2-ROUTE-GATE | Routes/actions sensibles inaccessibles avant auth | MUST | INHERIT GO | UNLOCK-29 unit + R028 matrice | — |
| SPEC-2-NO-PRELOAD | Pas de préchargement données sensibles non autorisé | MUST | INHERIT GO | allowSensitiveRead / privacyLocked | — |
| SPEC-2-SESSION-EXP | Expiration : fermer panneaux, annuler requêtes, purger caches | MUST | INHERIT PARTIAL | App Lock ; purge complète Chromium limitée | — |
| SPEC-2-NO-RETRO-MUT | Réauth n’autorise pas mutation refusée | MUST | INHERIT GO | assertMutationAllowed | — |
| SPEC-2-NOT-OS-LOCK | Ne pas promettre sécurité verrouillage OS | MUST | GO | Documenté SPEC/rapport | — |

---

## 3 — Wallpaper Engine (SPEC §3)

| ID | Exigence | Niveau | Statut | Preuve exacte | Réserve |
|---|---|---|---|---|---|
| SPEC-3-IMG-FIXED | Images fixes Momentum conservées | MUST | INHERIT GO | Catalogue / R030 w201→w210 | — |
| SPEC-3-ANIM | Fonds animés / vidéo mécanismes existants | MUST | PARTIAL | Code WallpaperStudio ; **videoPlaying=false** préflight R031 | Preuve lecture vidéo soak |
| SPEC-3-IMPORT | Imports locaux image/vidéo | SHOULD | PARTIAL | UI Studio | Contrôles taille E2E limité |
| SPEC-3-COVER-ART | Pochette lecture si fournisseur expose | MUST | PARTIAL | Cover Flow seed thumbs GO ; pochette GSMTC live NOT_TESTED R031 | Session Spotify playing |
| SPEC-3-GENERATIVE | Ambiance générative locale | MUST | PARTIAL | Edge / ambiances ; pas « fausse vidéo officielle » | Démo immersive |
| SPEC-3-ASSOC | Association média↔morceau/album/artiste | SHOULD | OPEN | WallpaperStudio associations | Pas de preuve R031 dédiée |
| SPEC-3-CLIP | Artwork animé / clip | MAY | N/A | Conditionnel licences | — |
| SPEC-3-NEUTRAL | Fond neutre secours | SHOULD | INHERIT GO | Fallback catalogue | — |
| SPEC-3-ROTATION | Modes fixe / séquentiel / aléatoire / intervalle | REG | INHERIT GO | R030 artistic wallpaper | Pause/revert immersif PARTIAL |
| ART-WP-PAUSE-REVERT | Pause / revert associations wallpaper | REG | PARTIAL | Code présent CODE_MAP | Preuve R031 insuffisante |

---

## 4 — Horloge (SPEC §4)

| ID | Exigence | Niveau | Statut | Preuve exacte | Réserve |
|---|---|---|---|---|---|
| SPEC-4-CLOCK-CORE | Socle : ultra-condensée, minimaliste, verticale | MUST | INHERIT GO | Lab clock styles | — |
| SPEC-4-CLOCK-SHOULD | Éditoriale / analogique / flip | SHOULD | PARTIAL | Variantes code | Recette visuelle complète ouverte |
| SPEC-4-CLOCK-MAY | Contour / SVG / animations | MAY | PARTIAL | Styles présents | — |

---

## 5–10 — Musique, lecteur, capture, ambiance (SPEC §5–10)

| ID | Exigence | Niveau | Statut | Preuve exacte | Réserve |
|---|---|---|---|---|---|
| SPEC-6-NO-DEV-API | Sans compte Spotify Dev / API payante | MUST | GO | WASAPI + GSMTC | — |
| SPEC-6-NO-PIRACY | Pas streaming/téléchargement ; pas contourner DRM | MUST | GO | Commandes native only | — |
| SPEC-7-PLAYER | Lecteur flottant titre/artiste/état/commandes/progression | MUST | PARTIAL | MediaPlayer + bridge ; seek live OPEN | Preuve seek UI |
| SPEC-7-PLAYER-FMT | Formats compact / pochette / vertical / paroles | SHOULD | PARTIAL | Layouts code + lyrics 8 styles R030 | — |
| SPEC-7-A11Y | Clavier accessible en immersif | MUST | PARTIAL | Focus studio Unlock GO ; lecteur immersif limité | — |
| SPEC-8-CAPTURE-OPTIN | Opt-in capture, portée claire, stop révocation, pas PCM disque | MUST | GO | Consent API :4173 200 ; origin allowlist | — |
| SPEC-8-FEATURES-ONLY | Features bornées au frontend | MUST | INHERIT GO | AUDIO-REAL | — |
| SPEC-8-NO-BYPASS | Pas contourner capture protégée | MUST | GO | Silence/partial sans fake energy | — |
| AUD-LOOP | WASAPI loopback | REG | INHERIT GO | R029/R030 | — |
| AUD-KIND | Labels source explicites | REG | INHERIT GO | R030 | — |
| AUD-SPOT | Process Spotify enum | REG | GO | `r031_spotify_enum.json` | Dépend app lancée |
| AUD-SPOT-PLAYING | Session audio non silence | REG | OPEN | Préflight energy=0 | User doit lire un morceau |
| ART-LYR-8 | 8 styles LRC locaux | REG | INHERIT GO | R030 artistic | — |
| ART-LYR-AUTO | Paroles auto sur vrai changement de piste | REG | GO | `r031_coverflow_lyrics.json` trackChanged | LRC seed Lab (pas fournisseur externe) |
| ART-EDGE | Ambient / Pulse / Liquid | REG | INHERIT GO | R030 ; réactivité live OPEN silence | — |
| ART-CF | Cover Flow historique / navigation / perspective | REG | GO | imgCount=3 non_empty_ok | Inertie/perspective visuelle limitée |
| ART-SPOT-CTL | Seek / commandes depuis UI réelle | REG | PARTIAL | Code MediaPlayer/onCommand | Preuve GSMTC live absente |
| ART-MOTION | Motion Engine | REG | PARTIAL | CODE_MAP / lab | Démo immersive insuffisante |
| ART-CONTRAST-FONT | Contrastes et polices | REG | PARTIAL | Lyrics fontsLoaded R030 | Inspecteurs PARTIAL |
| ART-INSPECTORS | Inspecteurs Studio domaine | REG | INHERIT PARTIAL | DomainInspectors CODE_MAP | — |
| ART-SMART-GUIDES | Smart Guides + resize | REG | INHERIT PARTIAL | smartGuides.test + stage pointer | — |
| ART-STUDIO-FIDELITY | Fidélité Studio / immersion / transitions | REG | PARTIAL | Studio faithful scale | Transitions insuffisamment démontrées |

---

## 11–14 — Widgets, scènes, calendrier, séance (SPEC §11–14)

| ID | Exigence | Niveau | Statut | Preuve exacte | Réserve |
|---|---|---|---|---|---|
| SPEC-11-WIDGET-ID | Identité widget, capacités, tailles, auth, coût | REG | INHERIT PARTIAL | sceneSchema + sizing tests | — |
| SPEC-12-CAL | Calendrier 1/3 mois activité quotidienne | MUST | INHERIT GO | R030 calendar parity | — |
| CAL-STRIPE | Familles barres Sport | MUST | INHERIT GO | R030 | — |
| CAL-REST | Repos justifié ≠ empty | MUST | INHERIT GO | R030 data-kind=rest | — |
| CAL-SLEEP | Sommeil si marqueur Garmin/Sport | MUST | GO | `r031_calendar_sleep.json` | — |
| CAL-STATS | Stats mensuelles repliées exhaustives | MUST | INHERIT GO | R030 statsText | — |
| CAL-MARKERS | Marqueurs / GTG / étirements / 6 périodes | MUST | INHERIT GO | R027–R030 | — |
| SPEC-13-SESSION | Programme réel, exceptions, séries/reps/charges, coche, autofill, enregistrement | MUST | GO | `r031_metier_reserves.json` + R030 save | UI Sport live hors iso PARTIAL |
| MET-SAVE | Persist widgets isolés | REG | INHERIT GO | atm-iso-r017 | — |
| MET-GTG | GTG densité compacte | REG | INHERIT GO | R030 | — |
| MET-CHAL-SEP | Manuel ≠ automatique | REG | GO | R031 challenge + refuse auto | — |
| MET-CHAL-PM1 | Exactement ±1 par action | REG | GO | `r031_challenge_bump.json` | — |
| MET-XP | Dédup XP canonique | REG | GO | R030 + R031 reserves | — |
| MET-PROG-NO-F5 | Programme sans rechargement forcé | REG | INHERIT PARTIAL | Invalidation bus A3.3 | E2E live limité |
| MET-QQ-EQ | Équivalence QuietQuest réelle | REG | PARTIAL | Bridge isolé MUT-05 | Live equivalence OPEN |
| MET-HARNESS | Harness isolé ≠ chemin divergent | REG | GO | Même mutations canoniques | — |

---

## Unlock / Loading / A4 (SPEC §2+14 + R018)

| ID | Exigence | Niveau | Statut | Preuve exacte | Réserve |
|---|---|---|---|---|---|
| UNLOCK-25 | U10 Momentum Legacy | REG | GO | `r031_a4_boot_experimental` U01–U10 | — |
| UNLOCK-26 | Pas d’imitation bouton | REG | INHERIT GO | MomentumLegacyUnlockButton | — |
| UNLOCK-27 | Panneau code historique | REG | INHERIT GO | AppLockCodePanel | — |
| UNLOCK-28 | Params A/B/C screen/button/pin | REG | GO | Boot + Studio | — |
| UNLOCK-29 | Handoff ≠ auth | REG | INHERIT GO | unlockHandoff unit | — |
| UNLOCK-30 | Matrice PIN Chromium | REG | INHERIT PARTIAL | R018 ouvert → partiel tours suivants | — |
| LOAD-08/09 | Loading Legacy + signaux | REG | INHERIT PARTIAL | L01–L07 seed L03 R031 | — |
| A4-13 | App Lock serveur 13/13 | REG | INHERIT GO | R028 | Non relancé R031 |
| A4-ID | Identité serverLogin stable | REG | INHERIT GO | R029 | — |
| A4-MAIL | Mailbox isolée | REG | INHERIT GO | R030 | — |
| A4-MAIL-EXP | Expiration / resetToken / attempts / confidentialité | REG | GO | `r031_a4_email_expiry.json` | — |
| A4-SCROLL | restoreScroll 320→320 | REG | INHERIT GO | R030 | — |
| A4-BOOT | Boot → Loading → Atmosphere → unlock → accueil expérimental | REG | GO | `r031_a4_boot_experimental.json` | — |
| A4-A11Y | Clavier / focus / a11y menus U/L | REG | PARTIAL | Focus studio GO | Variantes L01–L07 UI native partielle |
| A4-ACT | Activation Welcome/Lock prod | MUST | HOLD | Non exécutée | Autorisation explicite requise |
| A4-REVERSIBLE | Écran historique + réversibilité | MUST | GO | historicalScreenOption + prefs | — |

---

## Adaptatif métier R018 / A3.3

| ID | Exigence | Niveau | Statut | Preuve exacte | Réserve |
|---|---|---|---|---|---|
| PROG-01/02 | Programme actif ContextDB | REG | INHERIT PARTIAL | A3.3 report | — |
| MUT-04 | Persistance Chromium isolée | REG | INHERIT GO | R017–R031 iso | — |
| MUT-05 | QuietQuest réel | REG | PARTIAL | Bridge isolé | Live OPEN |
| MUT-06 | Isolation stores annexes | REG | INHERIT PARTIAL | atm-iso-* | Audit complet ouvert |
| CAL-14 | Couleurs calendrier Sport | REG | INHERIT GO | R030 stripes + sleep R031 | — |
| SIZE-09 | Layout calendrier borné | REG | INHERIT PARTIAL | A3.3 | — |

---

## Perf / build / sécurité transverse

| ID | Exigence | Niveau | Statut | Preuve exacte | Réserve |
|---|---|---|---|---|---|
| MOD-01 | Modularisation Lab | REG | INHERIT GO | R026/R027 + CODE_MAP | — |
| UNIT-ATM | Unitaires Atmosphere | REG | INHERIT GO | 55 | — |
| SPA | Fallback SPA | REG | INHERIT GO | R027 | — |
| WS | Campagne WebSocket | REG | INHERIT GO | 27/0 | — |
| LOG-REDACT | Redaction logs | REG | INHERIT GO | R028 | — |
| PRIV | Isolation / no personal write | REG | GO | ephemeral UD R031 | — |
| PERF-PROF | Economy/Balanced/Quality/Auto DPR | REG | INHERIT GO | R030 profiles | Auto sous charge immersive OPEN |
| PERF-SOAK-R030 | 30 min non-HMR stable | REG | INHERIT GO | R030 soak (audio idle) | Préservé |
| PERF-PREFLIGHT | Préflight immersif simultané | REG | OPEN | `r031_perf_preflight` soakAllowed=false | Silence Spotify |
| PERF-SOAK-IMM | 30 min immersif max (audio+edge+lyrics+video+widgets) | REG | OPEN | Non lancé (règle préflight) | — |
| ORIGIN-4173 | Consent preview :4173 | REG | GO | ALLOWED_ORIGINS fix | — |

---

## Synthèse porte livraison

| Bloc | Verdict |
|---|---|
| Métier défis ±1 + réserves isolées + calendrier sommeil | **GO** |
| A4 email + boot expérimental | **GO** (activation **HOLD**) |
| Spotify enum + Cover Flow + lyrics track change + origin :4173 | **GO** / PARTIAL seek |
| Soak immersif 30 min conditions simultanées | **OPEN** (préflight bloqué silence) |
| Activation définitive Atmosphere | **HOLD** |
| SPEC MUST explicites non listés ailleurs | Tous couverts ci-dessus (11 MUST taggés SPEC + dérivés §0.2/§13) |

**Conditions restantes avant autorisation de livraison :** voir `r031_diagnostic_export.json` → `deliveryGateRemaining` et rapport R031 §Porte finale.

---

*Fin matrice R031 — pas de modification rétroactive de la SPEC.*
