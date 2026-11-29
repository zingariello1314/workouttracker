# Matrice de traçabilité MA3-B

| ID | Exigence | Interface / composant | Phase suite |
|----|----------|----------------------|-------------|
| ART-01 | Identité Trinity ≠ modèle | `miTheme`, Lab, Accueil | — |
| ART-02 | Palette obsidienne/titane | `mi.css`, `miTheme.js` | Validation user |
| ART-03 | Typo Syne/Instrument/Plex | `IntelligenceShell` fontsource | Validation user |
| ART-04 | Flux 3D WebGL | `visuals/flux/*`, `TrinityVisual` | Polish |
| ART-05 | Spectre / Constellation distincts | `visuals/spectre`, `constellation` | — |
| ART-06 | Pas d’animation permanente | frameloop demand / hide | — |
| UX-01 | Accueil rencontre | `AccueilSpace.jsx` | — |
| UX-02 | Dashboard commandement | `DashboardSpace.jsx` | MA4/5/9 data |
| UX-03 | Workspace 3 zones | `WorkspaceSpace.jsx` | MA3 bis persist |
| UX-04 | Activité observations | `ActivitySpace.jsx` | MA9 |
| UX-05 | Mémoire 4 vues | `MemorySpace.jsx` | MA8 |
| UX-06 | Lab visuel fonctionnel | `LabSpace.jsx` + prefs | — |
| UX-07 | Lab vocal préparé | `LabSpace` section voice | MA6 |
| UX-08 | Personnalité locale | prefs `personality*` | MA3-C wire |
| UX-09 | Système 12 subdivisions | `SystemSpace.jsx` | MA3-C lifecycle |
| INT-01 | Shell / fond / sidebar | non touchés hors MI | — |
| INT-02 | Didacticiel intact | `trinity/*` | — |
| HON-01 | Maturité ≠ dispo | `capabilityCatalog.js` | — |
| HON-02 | Pas de fausses métriques | System metrics `—` | — |
| PERF-01 | Pas d’état Trinity global | prefs locales MI | — |
| PERF-02 | Libération WebGL | unmount Canvas | Mesures B7 |
| SEC-01 | Pas d’exec code modèle | composants contrôlés | MA5 bis |
| OUT-01 | Hors MA3-C/bis/MA4 | documenté | — |
