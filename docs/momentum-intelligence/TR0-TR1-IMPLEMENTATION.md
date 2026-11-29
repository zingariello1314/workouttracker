# TR0/TR1 — Implémentation Momentum Intelligence + didacticiel TRINITY

## Fichiers créés

| Chemin | Rôle |
|---|---|
| `src/modules/intelligence/IntelligenceTab.jsx` | Onglet principal (lazy) |
| `src/modules/intelligence/IntelligenceHome.jsx` | Accueil + paramètres TRINITY |
| `src/modules/intelligence/preferences/trinityPreferences.js` | Persistance dédiée |
| `src/modules/intelligence/trinity/*` | Didacticiel (machine, audio, typewriter, UI, CSS) |
| `public/trinity-assets/` | Assets locaux (gitignore) + placeholders |
| `scripts/trinity-sync-assets.mjs` | Import local autorisé |
| `docs/momentum-intelligence/*` | Audit & docs |

## Fichiers modifiés

- `src/App.jsx` — lazy `IntelligenceTab`, case `intelligence`
- `src/components/layout/Navigation.jsx` — onglet principal
- `src/utils/translations.js` — `nav.intelligence`
- `src/backgrounds/backgroundTargets.js` — cible de fond
- `.gitignore` — `.local/` + médias `public/trinity-assets`

## Architecture

```
IntelligenceTab
 ├─ shouldPlayTrinityIntro? → TrinityTutorial (portal fullscreen)
 └─ IntelligenceHome (slots futurs + settings)
```

États : `WELCOME → INITIALIZATION → PERSONAL_CODE → AUTHENTICATION → TRAINING_SELECTION → TRAINING_SEQUENCE → FINAL_SIMULATION → DISCONNECTION_CONFIRMATION → EXIT_TRANSITION → INTELLIGENCE_HOME` (+ `SKIPPED`).

## Performances

- Chunk lazy : aucun chargement au boot Momentum tant que l’onglet n’est pas ouvert.
- Audio non préchargé au démarrage app.
- Portal démonté → stop audio, clear timers, restore `overflow`.
- Pas d’état global par lettre / frame.
- `prefers-reduced-motion` respecté.

## Préférences (`momentum.intelligence.trinity.v1`)

- enabled, frequency (`first_open`|`every_open`|`on_demand`|`never`)
- hasSeenIntro, audioEnabled, volume, reduceMotion
- Skip ponctuel ≠ désactivation permanente
