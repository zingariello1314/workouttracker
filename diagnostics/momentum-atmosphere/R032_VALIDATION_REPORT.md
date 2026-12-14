# R032 — Synchronisation musicale, typographie et roadmap

**Commits :** aucun · **Prod Atmosphere :** non activée · **Compte personnel :** aucune écriture  
**Acquis conservés :** R031 (±1 défis, Garmin sleep, mailbox/token, Spotify enum, Cover Flow, allowlist :4173, soak R030 30 min idle).

Export : `proof/r032_diagnostic_export.json`  
Matrice : `R032_REQUIREMENTS_MATRIX.md`

---

## Synthèse

| Axe | Fermé cette passe | Ouvert |
|---|---|---|
| 1 Métier | QQ bridge `atm-iso-xp-*` ; programme ContextDB isolé + update sans F5 | QQ live hors iso ; layout cal exhaustif = héritage R030 |
| 2 A4 | Boot expérimental U10/L07/historique + focus ; Loading studio | Signaux boot layers PARTIAL ; **activation HOLD** |
| 3 Sync/typo/401 | Clock v3 ; timing LRC irrégulier ; offset couches ; typo stable 8 styles ; 401 single-flight ; MaxListeners = extension | Seek live UI ; vidéo stubs ; LRCLIB auto live PARTIAL |
| 4 PERF | Préflight : capture process + Edge réactif + paroles + widgets sur dist non-HMR | **Soak non lancé** (`videoPlaying=false`, stubs 132 B) |

Pas de GO intermédiaire. Pas d’activation.

---

## AXE 3 — Playback Clock (CLOCK-SYNC-01/02)

| Couche | Statut |
|---|---|
| Observation user (vidéo 52,9 s pendant mods R031) | Décalages ~2 s ; restart piste non suivi ; puis timer jugé OK |
| Hypothèse | Lag GSMTC vs seek réel ; restart < 8 s |
| Cause démontrée | `NATIVE_BACK_JUMP_MS=8000` ratait restart 6s→0 ; intent seek mono mixte en tests |
| Correction | `a2c-runtime-clock-v3` : restart near-zero ; `ageCorrectedNative` ; `noteSeekIntent({ nowMono })` |
| Preuve | `proof/r032_clock_sync.json` GO · vitest playbackClock 16 cas |

Contrat : un seul clock partagé (Root → `clockSnap` → MediaPlayer + LyricsPanel). Pas de compteur autonome lyrics. MediaPlayer n’extrapole que si `timelineProp` absent.

Limite mesurée : précision cible <1 s en régime native fiable ; lags GSMTC 2–5 s → HOLD (pas de snap-back).

---

## AXE 3 — LYR-TIMING / OFFSET / TYPO

**Timing** — fixture irrégulière + seeks : `lyricsTiming.irregular.test.js` GO. Ligne active = `resolveActiveLyric(position souveraine)`. Animation n’invente pas la cadence.

**Offset** — couches documentées (`lyricsOffsetStore.js`) : clock ≠ file LRC ≠ user (piste/global/scène) ≠ transition visuelle. Signe : négatif = plus tôt. Mémorisation par trackKey via inspecteur.

**Typo** — cause : fit max sur phrase active. Fix : `basePx` widget ; phrases courtes non gonflées ; longues shrink ≤15 %. Preuve : short 28px / long 25px même base ; 8 styles capturés `r032_typo_*.png`.

---

## AXE 3 — MEDIA-SESSION / LIFECYCLE

**401** — `labFetch` : renew single-flight + 1 retry. Preuve `r032_media_401.json`. OFF reste prioritaire (revoke explicite).

**MaxListeners / ObjectMultiplex / contentscript.js** — non reproduit en Chromium Playwright `--disable-extensions`. Origine probable : extension navigateur utilisateur. `setMaxListeners` non augmenté.

---

## AXE 1 / 2

- Métier : `r032_metier_qq_prog.json` — XP QuietQuest isolé engine OK ; programme `r032-ctx-prog` ContextDB ; update dimanche 2 exos sans F5.
- A4 : `r032_a4_boot_full.json` — Studio Unlock U10 + écran historique + Loading L07 + focus. Activation **HOLD**.

---

## AXE 4 — Préflight immersif

Build : `vite build` → preview `:4173` (`AtmosphereLabRoot-ee7ac7b6`).

| Gate | Résultat |
|---|---|
| Consent / origin | OK (429 ponctuel sous spam — pas d’assouplissement allowlist) |
| Capture Spotify process + énergie | GO (`real-process`, energy 0.2–0.9) |
| Edge réactif | GO (levels 0.26–0.96) |
| Paroles | GO |
| Widgets Sport | GO |
| Vidéo en lecture | **NO** — `welcome-videos/*.mp4` stubs ~132 B ; `playErr: no supported sources` |

**Soak 30 min :** non démarré (règle préflight). R030 soak idle préservé.

---

## Porte restante

1. Remplacer stubs vidéo par médias réels → `videoPlaying=true`  
2. Soak immersif 30 min runner R030 + Auto sous charge  
3. Seek GSMTC UI live  
4. QQ live equivalence  
5. Autorisation HOLD activation  

---

*Fin du rapport R032.*
