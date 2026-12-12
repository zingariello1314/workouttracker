# Atmosphere — Rapport de clôture A3.2

**Date :** 2026-12-12  
**Révision :** a3.2-local-uncommitted  
**Lab :** `http://127.0.0.1:3001/?atmosphereLab=1`  
**Export :** `diagnostics/momentum-atmosphere/proof/a3_2_diagnostic_export.json`  
**Commit Git :** aucun (interdit sans autorisation)  
**Vidéo de reprise :** `Enregistrement de l'écran 2026-12-12 015737.mp4` (~262 s)

## Verdict

**GO conditionnel A3.2.** Connexions musicales contrôlables, calendrier Sport canonique en lecture seule, widgets séance/défis/GTG branchés sur l’agrégat IndexedDB. **Mutations persistantes métier encore bloquées** (porte volontaire). WS auth testé (4 passed). Profilage 30 min non exécuté. **A4 non démarré.**

Clock `a2c-runtime-clock-v2` et Lyrics Engine non réécrits.

---

## A. Connexions musicales

### Cause exacte (MEDIA-01/02/04)

Le badge « Media Bridge live » signifie que le pont GSMTC répond — **pas** que la session sélectionnée expose un titre.

Cause racine : **session GSMTC vide ou Chrome** encore sélectionnée / mémorisée, pendant que Spotify joue. Score de sélection trop permissif pour les sessions sans métadonnées. La « réparation » après chrome + enregistrement était une **corrélation** : la re-sélection manuelle (ou refresh) changeait la source ; la sauvegarde de scène n’était pas nécessaire.

### Correctifs

| Élément | Détail |
|---|---|
| Scoring | `has_metadata=False` → −120 ; `preferred_app_hint` → +180 (`atmosphere_media_bridge.py`) |
| Auto-heal | LabRoot bascule vers Spotify/famille préférée si live sans méta, **sans** save scène |
| Media Connection Studio | Politiques auto / app préférée / manuelle / désactivée + fallback documenté |
| États | `diagnoseMediaLink` sépare bridge / session / méta / timeline / commandes / audio / paroles |
| Chrome UI | Bouton renommé **Interface** (plus de confusion Google Chrome) |
| MEDIA-06 | Liste flottante de titres en bas à gauche remplacée par un chip « Connexion musicale » |

### Preuves

- Code + Studio accessible depuis chrome / lecteur / inspecteur (même état `mediaPrefs`)
- Vitest sport batch 13 OK ; WS 4 OK
- Rejeu humain Spotify/Chrome recommandé pour clôturer MEDIA-* en **closed**

### Limites

- Compatibilité GSMTC non universelle (apps non exposées = non détectées)
- Capture audio reste consentement indépendant ; changement de source ≠ autorisation capture

---

## B. Calendrier

### Cartographie Sport réutilisée

| Élément | Source |
|---|---|
| Intensité 0–4 | `calculateIntensityLevel` + seuils dynamiques (même logique heatmap Sport) |
| Couleurs | `SPORT_INTENSITY_COLORS` alignées CalendarHeatmap |
| Trait orange | `CALENDAR_PHYSICAL_ACTIVITY_COLOR` `#ff5c00` via `buildCalendarDayAllStripes` |
| Données | `createWorkoutRepository` / IDB — pas de 2ᵉ base |
| Jours | Numéros civils + pad lundi |

### Périodes

1 / 2 / 3 **mois civils** (pas 90 jours glissants pour la vue Sport). Heatmap conserve éventuellement le glissant en présentation secondaire.

### Équivalence

`sportDataGateway.test.js` : couleurs, mois, jours actifs. Comparaison visuelle Sport ↔ Atmosphere sur même fixture : **à finaliser en capture humaine** (réserve partielle).

---

## C. Aujourd’hui

| Point | État |
|---|---|
| Sources | `buildCanonicalTodaySession` → planned + `dailyVariations.additionalExercises` |
| Affichage | Programme, progression, séries, exceptionnels, repos/hors programme |
| Autofill / coche | Brouillon seulement si `canMutate` ; **persist refusé** (`allowPersist:false`) |
| Exceptionnels | Lecture OK ; ajout UI gated |
| XP / doublons | Non applicable tant que persist bloqué |

---

## D. Défis et GTG

| Widget | Source | État |
|---|---|---|
| Défis | `enduranceData.challenges` (ponctuel/récurrent/période/pushups_cumul) | Lecture ; bump manuel uniquement mode `manual` + canMutate |
| GTG | `normalizeGtgData` + `buildGtgDayPlan` | Lecture ; passages brouillon gated ; indépendance renforcée préservée |

---

## E. Ergonomie

- Media Connection Studio livré
- Inspecteur : mois calendrier, détail séance, défis terminés, surface, format lecteur, source musicale (renvoi Studio)
- SIZE-06 : mesure boîte aussi en mode manuel
- SIZE-07 : liste séance scroll + actions sticky, exercices non tronqués arbitrairement
- Collision UX-11 : distinction boîte sélection vs contenu — **open_partial**
- Appearance Studio complète — **open_partial** (surface amorcée)

---

## F. Sécurité

| Test | Résultat |
|---|---|
| WS media sans token | pass |
| WS media token query invalide | pass |
| WS audio sans token | pass |
| `verify_ws_token` null/invalid | pass |
| Outillage | `httpx` + `pytest-asyncio` ajoutés à `backend/requirements-dev.txt` (manquaient dans `.venv`) |

App Lock ≠ Welcome Gate : préservé. Widgets canoniques : `canMutate:false` — pas d’écriture profil.

---

## G. Performances

Scénario 30 min SPEC : **non exécuté** ce tour.  
Isolation : chargement calendrier/sport une fois au mount ; clock sans IDB ; tick média sans rebuild défis.

Risque résiduel : **ouvert**.

---

## H. Preuves visuelles

À produire au rejeu lab (ne pas recycler A3) :

1. Media Connection Studio + sélection Spotify  
2. Perte de source / reconnexion sans save  
3. Calendrier 1/2/3 mois + marqueurs orange  
4. Séance / défis / GTG badge « canonique »  
5. Chip Connexion musicale (plus de tirets flottants)

---

## I. Registre (nouveaux + maj)

Voir `proof/a3_2_diagnostic_export.json` → `anomalyRegister`.

Résumé : MEDIA-03/06 **closed** ; MEDIA-01/02/04/05 **mitigated** ; CAL-03 **closed** ; CAL-01/02/04 **mitigated** ; SPORT-01/03/04 **mitigated** ; SPORT-02 **open_partial** (mutations) ; SIZE-08 / UX-08 / UX-10 / UX-11 **open_partial** ; perf 30m **open**.

---

## J. Instructions utilisateur (court)

1. Recharger `/?atmosphereLab=1`  
2. **Interface** (ex-Chrome) pour afficher la barre  
3. **Connexion musicale** → choisir Spotify → Actualiser  
4. Pas besoin d’Enregistrer la scène pour reconnecter  
5. Calendrier : inspecteur → 1/2/3 mois  
6. Séance/Défis/GTG : données réelles en lecture ; enregistrement profil encore verrouillé  
7. Diagnostics : export `proof/a3_2_diagnostic_export.json`

---

## Conditions A4

| Porte | État |
|---|---|
| Connexions contrôlables sans save | **GO code** — rejeu humain |
| Calendrier Sport canonique 1/2/3 | **GO lecture** — équivalence visuelle à capturer |
| Mutations Aujourd’hui/Défis/GTG | **NO-GO** |
| WS auth | **GO** |
| Perf 30 min | **NO-GO** |
| A4 | **INTERDIT** sans autorisation |

### Verdicts séparés

- Technique : GO conditionnel  
- Métier mutations : NO-GO  
- Ergonomie : GO partiel  
- Artistique : réserves permanentes conservées  
- A4 : interdit
