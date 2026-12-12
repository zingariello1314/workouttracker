# A0 — Architecture cible (justifiée)

Les noms SPEC ne sont **pas** créés automatiquement comme services. Frontières = responsabilités + cadences.

## Frontières retenues

| Bloc | Cadence | Responsabilité | A0 / A1 |
| ---- | ------- | -------------- | ------- |
| **Atmosphere Core** | orchestration | Feature flags, enable/disable, isolation Welcome vs App Lock | Contrat A1 |
| **Wallpaper Engine** | lent (s→min) | Orchestre catalogue existant (`wallpaperTargets`, preload, welcome-videos) | Prolongement |
| **Clock Studio** | 1 Hz isolé | Horloge monumentale, prefs typo | Prototype lab |
| **Media Bridge** | events | GSMTC → snapshot/commands | Probe natif OK |
| **Audio Engine** | 30–60 Hz | FFT → features bornées | Simulé lab ; WASAPI A1 |
| **Color Engine** | track change | Palette OKLCH depuis cover/fond | Prototype lab |
| **Motion / Edge** | rAF isolé | Edge lighting Canvas | Prototype lab |
| **Lyrics Engine** | ligne | LRCLIB + sync | Pas A0 |
| **Scene Studio** | éditeur | Layout prefs (dnd-kit) | A2 |
| **Widget Engine** | métier lent | Calendrier, séance, défis… | A3 — lecture seule des sources |
| **Performance Manager** | métriques | Suspend si hidden ; budgets | Hint fps lab |

## Isolations critiques

1. Audio rAF **ne** déclenche **pas** de setState React global — refs / canvas.
2. Musique **ne** recalcule **pas** XP / séances.
3. Prefs graphiques ≠ données sport.
4. Kill-switch Atmosphere = retour Welcome Gate / Lock actuels.
5. Bridge down → mock UI + fond Momentum.

## Connexions métier (cartographie seule — non branchées)

| Domaine | Sources de vérité (existantes) |
| ------- | ------------------------------ |
| Programme / séance | `WorkoutContext`, sport program context cloud |
| Aujourd’hui / coches | `TodayTab`, autofill services |
| Défis | panels défis / challenges |
| GTG | `gtgXpService`, `GtgTodaySchedulePanel` |
| XP / grades | `useSportXP`, `sportXpDailyAnalytics` |
| Calendrier | heatmap / scorebook |

Atmosphere A3 consommera ces APIs en **lecture** + mutations déjà exposées — pas de duplication de moteurs.

## Divergence SPEC explicite

- Pas de 12 packages npm/Python créés en A0.
- Media Bridge = script + contrat ; pas encore route FastAPI WS.
- Audio Engine WASAPI = **not_tested** en capture réelle (lab = `simulated`).
