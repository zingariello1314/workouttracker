# R031 — Dernières corrections et recette de conformité

**Commits :** aucun · **Prod Atmosphere :** non activée · **Compte personnel :** aucune écriture  
**Acquis conservés :** MOD-01, unitaires Atmosphere, SPA, App Lock 13/13, WS 27/0, logs redact, soak R030 30 min non-HMR (audio idle), mailbox+scroll 320, labels audio.

Export : `proof/r031_diagnostic_export.json`  
Matrice : `R031_REQUIREMENTS_MATRIX.md` (exhaustive — absente ≠ acquise)

---

## Synthèse

| Axe | Fermé cette passe | Condition restante avant autorisation livraison |
|---|---|---|
| 1 Métier | ±1 exact (absolu) ; séries/charges/autofill/exceptionnels/durée/rétro isolés ; sommeil Garmin stripe | Équivalence QuietQuest *live* hors bridge isolé (héritage PARTIAL) |
| 2 A4 | Email expiry + resetToken one-shot + attempts ; boot expérimental U01–U10 + L03 + focus studio | Activation définitive **HOLD** |
| 3 Audio/Art | Spotify enum process GO ; Cover Flow historique non vide ; lyrics track change ; :4173 consent OK | Seek UI live ; Edge/paroles/vidéo simultanés sous audio réel |
| 4 PERF | Préflight exécuté ; soak immersif **non démarré** (règle) ; R030 30 min préservé | Préflight `soakAllowed` puis 30 min immersive continue |

**Pas de nouveau GO intermédiaire. Pas d’activation Atmosphere.**

---

## AXE 1 — Anomalies métier

### Double incrément défis — cause et correctif

Preuve : `proof/r031_challenge_bump.json`.

| Étape | Observation |
|---|---|
| Cause exacte | Mutation optimiste UI `+1` puis `bumpChallenge(delta)` ré-appliquait le delta sur une baseline fixture stale → progress `+2` |
| Correctif | `setChallengeProgress` **absolu idempotent** ; `bumpChallenge` délègue ; `persistIsolated` / widget n’écrivent plus en delta additif |
| Preuve | 5→6 (+1) ; clics rapides 6→9 (+3) ; −1 → 8 ; auto=2 inchangé ; noop absolu ; `challenge_auto_readonly` |
| Harness | Même API `createIsolatedIdbSportMutationHarness` — pas de chemin métier divergent inventé |

### Réserves métier

Preuve : `proof/r031_metier_reserves.json` — scope `atm-iso-r017`.

| Réserve | Statut |
|---|---|
| Autofill prescription à la coche | GO `3×12` |
| Séries/reps | GO `4×10` |
| Charges | GO `42.5` |
| Exceptionnels persistés (`dailyVariations`) | GO |
| Durées | GO `60` |
| Saisie rétroactive (date passée) | GO `2026-12-10` |
| XP dédup | GO 1=1 |
| Programme sans F5 / GTG compact / man≠auto | INHERIT R030 + challenge R031 |

### Calendrier sommeil Garmin

Preuve : `proof/r031_calendar_sleep.json` — `sportModelHasSleep=true`, stripe `#a855f7`, kinds `sleep`+`steps`. Stats mensuelles / repos / GTG / étirements / 6 périodes : héritage R030 GO (non régressés).

---

## AXE 2 — Recette A4

### Email

Preuve : `proof/r031_a4_email_expiry.json` — API `8010`, mailbox `proof/r031_mailbox`.

| Contrôle | Résultat |
|---|---|
| Expiration déclarée | 900 s |
| Code inconnu/expiré | 400 |
| Bon verify → resetToken | 200 |
| Réutilisation code | 400 |
| `consume-reset-token` 1er / 2e | 200 / 400 |
| Tentatives multiples | lock message sans fuite HTTP (`leakInHttp=false`) |
| App Lock 13/13, identité, scroll 320 | **non relancés** (acquis) |

### Boot expérimental

Preuve : `proof/r031_a4_boot_experimental.json`.

- Lab → Scene Studio → Unlock Studio : **U01–U10** listés, U10 sélectionné, option écran historique.
- Loading L03 seedée ; focus clavier dans studio (`inStudio`).
- Unlock button présent en aperçu ; `productionSwap=false` ; **activation = HOLD**.

---

## AXE 3 — Artistique et musical

### Spotify / CSPA

Preuve : `proof/r031_spotify_enum.json` + préflight.

- `Spotify.exe` énuméré (`wasapi_process`, pid) lorsque l’app est lancée.
- Signal mesuré : **silence** (pas de lecture) → Edge non réactif — **dépendance utilisateur : lancer Spotify *et* lire un morceau**.
- Pas de substitution silencieuse process → sortie Windows ; consentement loopback reste opt-in origin-bound.

### Paroles / Cover Flow

Preuve : `proof/r031_coverflow_lyrics.json`.

| Contrôle | Résultat |
|---|---|
| Historique non vide | 3 images, classe `non_empty_ok` |
| Provenance | `/wallpaper-bank/thumbs/…` |
| Changement de piste → LRC | Alpha → Josman / Beta, `trackChanged=true` |
| Seek Spotify UI live | **PARTIAL** — bridge `sendMediaCommand`/`MediaPlayer` présents, preuve session GSMTC live absente R031 |

### Historiques artistiques

Motion Engine, associations wallpaper, contrastes/polices, inspecteurs, Smart Guides, resize, transitions : **non clôturés par absence R030** — statut PARTIAL / INHERIT selon matrice (implémentés ou unit-testés, démonstration immersive simultanée insuffisante).

---

## AXE 4 — PERF et non-régression

### Consentement :4173

Cause : `ALLOWED_ORIGINS` sans `http://127.0.0.1:4173` / `localhost:4173` → 403.  
Correctif allowlist uniquement — **pas** d’assouplissement CORS générique. Préflight : `consentApi.status=200`, `originOk=true`.

### Préflight immersif

Preuve : `proof/r031_perf_preflight.json` — **`soakAllowed=false`** → **aucune campagne 30 min lancée**.

| Gate | Valeur |
|---|---|
| session / origin / loopbackFresh / signalFresh | true |
| widgetsOk / wallpaperOk / edgePresent | true |
| edgeReactive | **false** (silence) |
| lyricsOk / videoPlaying / immersiveCore | **false** |

R030 soak 30 min non-HMR (1 long task, mémoire stable, pas de pic tardif, audio idle) : **préservé**, non invalidé.

Profil Auto sous charge immersive : **non rejoué** (bloqué par préflight).

---

## Porte finale — seules conditions restantes

1. Audio Spotify (ou loopback) avec **énergie réelle** pour Edge réactif + paroles actives.  
2. Fond **vidéo** effectivement en lecture sur la scène immersive non-HMR.  
3. Préflight `soakAllowed=true` puis soak 30 min runner R030 avec gates contrôlés en continu.  
4. Preuve seek GSMTC depuis l’UI réelle.  
5. Autorisation **explicite** pour lever le HOLD d’activation Welcome/App Lock.  
6. Clôture honnête des lignes artistiques encore PARTIAL (voir matrice).

---

*Fin du rapport R031.*
