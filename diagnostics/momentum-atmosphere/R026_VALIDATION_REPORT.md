# R026 — Rapport de validation (en cours)

**Commits :** aucun · **Prod Atmosphere :** non activée · **Compte personnel :** aucune écriture test

---

## MOD-01 — Modularisation approfondie

**Statut : GO** (vérifiée)

| Surface | Avant → Après | Preuve |
|---|---|---|
| CSS | 3603 → 25 + 21 modules | cascade sélecteurs **494/494** identiques (`r026_mod01_css_cascade.json`) |
| LabRoot | ~1672 → ~1316 | hooks media/audio ; esbuild OK |
| SceneStudio | ~1221 → ~444 | inspecteurs domaine |
| Stage | ~793 → ~537 | `useStagePointerGeometry` |
| LyricsPanel | ~669 → ~581 | `LyricsStyleBody` |
| sportDataGateway | ~735 → ~343 | calendarBuild + canonicalViews |

Détail : `R026_MOD01_MODULARIZATION.md` · carte : `src/dev/atmosphereLab/ATMOSPHERE_CODE_MAP.md`

Tests unitaires Atmosphere ciblés : **PASS** (layout calendrier, cells, gateway, guides, clock, schema, bootFlags).

---

## AXE 1 — Calendrier canonique (CAL-33/34/35)

**Statut : code GO / preuve Chromium parité Sport restante**

- Marqueurs `markersMode` ≠ densité `headerMode`
- Stats mensuelles Sport (`computeCalendarMonthSportStats`) sous chaque mois
- Tiroir jour retiré (surface synthétique)
- Notes : `proof/r026_cal33_notes.md`

---

## AXE 2 — App Lock / transversal / récupération

**Statut : code GO** (matrice Chromium à rejouer)

- `NO_ACCOUNT_PASSWORD` → réauth `serverLogin` si auth serveur (`AppLockContext`)
- Transversal : montage home/today + sonde `__ATM_TRANSVERSAL_REFRESH__`
- Notes : `proof/r026_axe2_notes.md`

---

## AXE 3 — AUDIO-REAL + artistique

**Statut : code GO / smoke Chromium à rejouer**

- Hook audio + idle 0 ; Edge défauts idle
- Notes : `proof/r026_audio_real_notes.md`
- Artistique R025 déjà GO — pas de régression ciblée ici

---

## AXE 4 — Garanties

**Statut : partiel → avancé**

- Unitaires calendrier / boot / gateway : PASS
- WS Atmosphere client/backend : pas de log verbeux features (vérifié)
- SPA `GET /` : plugin `spaIndexFallbackPlugin` dans `vite.config.js` (nécessite redémarrage Vite) — workaround `/index.html` déjà utilisé par scripts R025
- Export : `proof/r026_diagnostic_export.json`
