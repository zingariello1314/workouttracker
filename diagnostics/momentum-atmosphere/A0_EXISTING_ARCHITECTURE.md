# A0 — Cartographie de l’existant (audit code)

*Audit en cours — pas de modification de la frontière de sécurité.*  
*Date d’ouverture : 2026-12-11*

---

## 1. Deux surfaces distinctes (ne pas confondre)

| Surface | Rôle réel | Fichiers clés |
| ------- | --------- | ------------- |
| **Welcome Gate** (accueil) | Overlay plein écran au premier affichage Home : étapes de préchargement + bouton « Déverrouillez l’app ». **Transition de présentation**, pas un PIN. | `HomePage.jsx`, `MomentumBrandedLoading.jsx` (`MomentumWelcomeGate`), `useWelcomeGateSignals.js`, `MomentumWelcomeGateSteps.jsx` |
| **App Lock** (PIN / code) | Verrouillage volontaire (cadenas, inactivité, retour foreground). **Frontière d’auth / privacy** : révoque jetons MI, event `momentum:app-locked`, API `privacyLock`. | `AppLockContext.jsx`, `LockScreen.jsx`, `appLockStorage.js`, `appLockDbGateway.js` |

### Verdict préliminaire sur le « verrouillage »

- Le bouton cyan / « Unlock the app » de la vidéo = **Welcome Gate** après init (session, profil, avatar, fonds, robot, tabs sport).  
- Le **App Lock** = véritable gate post-config PIN/code ; **non activé au chargement** (`setIsLocked(false)` après hydrate).  
- **MUST :** ne pas fusionner les deux ni fragiliser App Lock pendant A0.

---

## 2. Démarrage / Welcome Gate

### Point d’entrée

- `src/main.jsx` → `<App />` (sauf modes spéciaux query : `anatomyPreviewCapture=1`, et désormais `atmosphereLab=1`).  
- Vite : port **3001** (`package.json` `dev`).

### Signaux `useWelcomeGateSignals`

Chemin critique documenté dans le hook :

1. Session / auth  
2. Profil + avatar (preload image)  
3. Fonds d’accueil sélectionnés  
4. Image choisie prête  
5. Spline / robot  
6. Preload tabs sport (`getCoreSportTabsPreloadProgress`)  
7. Timeout de secours fond (8 s) → `backgroundReleased`

### UI

- `MomentumWelcomeGate` : fond lock (rotation) + panneau étapes + bouton unlock désactivé tant que `sequenceReady` faux.  
- Assombrissement : overlay radial + couche sombre (`MomentumLockBackground` variant `gate`).  
- Problème artistique (spec) : UI technique **posée sur** le fond, peu de dialogue avec l’ambiance.

### Dépendances / coûts au démarrage

- Auth + profile card  
- Preload images lock/home  
- Preload onglets sport core  
- Spline (timeout 25 s sur grand écran)  

À mesurer en A0 (baseline perf) sans modifier.

---

## 3. App Lock (sécurité)

| Aspect | Observation |
| ------ | ----------- |
| Persist | `getAppLockRecord` / `saveAppLockRecord` (IndexedDB + gateway) |
| Modes | `pin4`, `pin6`, alphanumérique |
| Lockout | délai après échecs |
| Recovery | `LockForgotRecovery.jsx`, `appLockRecoveryApi.js` |
| Proxy API | Vite `/api/app-lock` → FastAPI `:8000` |
| Privacy | purge `mi.assistant.sessionToken`, epoch privacy, `host.privacyLock()` |

**A0 :** cartographier seulement — ne pas changer la frontière.

---

## 4. Fonds d’écran (réutilisables)

### Modules

| Module | Rôle |
| ------ | ---- |
| `utils/wallpaperTargets.js` | Résolution URLs lock vs home, entrées pondérées |
| `utils/wallpaperPlayback.js` | Rotation / ordre / advance on click |
| `utils/lockWallpaperImage.js` | Helpers lock |
| `utils/lockWallpaperPreload.js` | Préchargement / bootstrap legacy |
| `utils/homepageWallpaperSettings.js` | Réglages home |
| `utils/homepageImagePreferences.js` | Like / hide / poids |
| `utils/sharedWallpaperSrc.js` | Src partagée |
| `hooks/useLockWallpaperUrls.js` | `useLockWallpaperPlayback` |
| `hooks/useHomeWallpaperPlayback.js` | Playback home |

### Capacités déjà présentes (à prolonger, pas remplacer)

- Bibliothèque images (+ items lock dédiés)  
- Likes / hidden / poids  
- Rotation (intervalle, ordre random/séquentiel)  
- Advance on click  
- Preload  
- Support image **et** média animé côté home (`HomeWelcomeMediaLayer` kind/src/loop)  

**Contrainte Atmosphere :** Wallpaper Engine = **orchestrateur** au-dessus de ce catalogue, pas une 2ᵉ bibliothèque incompatible.

---

## 5. Design system (aperçu)

- Tailwind + Framer Motion (`CARD_EASE`, overlays)  
- Styles scorebook calendrier (OKLCH) — hors lock mais palette perceptuelle déjà utilisée ailleurs  
- Pas de Clock Studio / Edge Lighting existants  
- **Ne pas** créer un nouveau design system global en A0 ; prototypes labo isolés OK  

---

## 6. Points d’entrée métier (lecture seule — pour A3)

*Cartographie à approfondir ; aucune modification A0.*

| Domaine | Sources / mutations (lecture seule A0) |
| ------- | -------------------------------------- |
| Calendrier | `CalendarHeatmap.jsx`, scorebook CSS/OKLCH |
| Programme actif | sport program context cloud + `WorkoutContext` |
| Séance / Aujourd’hui | `TodayTab`, autofill services |
| Coches / séries / charges | mutations `updateData` workout |
| Défis | panels défis / challenges (ex. Pushup) |
| GTG | `gtgXpService`, `GtgTodaySchedulePanel` → `updateData` + `invalidateSportXpCache` |
| XP / grades | `useSportXP`, `sportXpDailyAnalytics`, `SportGradeXpInsights` |
| Analyses | recap — **ne pas init dans le labo** |

Sources de vérité = stores / gateways existants. Atmosphere Quick Actions devront appeler les **mêmes** mutations.

---

## 7. Implications pour le labo A0

- Monter via `?atmosphereLab=1` sans charger Welcome Gate / App / sport.  
- Réutiliser URLs fonds si possible via imports utils purs ; sinon assets de démo + note « brancher catalogue live en A1 ».  
- Media Bridge / WASAPI = prototypes séparés (Python) + contrat mock frontend clairement étiqueté.
