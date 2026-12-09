# MI-ART v3.1 — Vérification contradictoire & correction ciblée

## Preuves originales — conservées

Non remplacées :

- `MI-ART-v31-REPORT.md`, `MI-ART-v31-COMPLEMENT.md`
- `MI-ART-v31-bench.json`, `MI-ART-v31-evidence*.json`
- `boards-manifest.json`, `boards/*` (11 planches)
- `captures/*` (5)
- `MI-ART-v31-SHARE.zip`
- `docs/momentum-assistant/MA3-C.0-RISK-flux-rebuild.md`

## Anomalies confirmées (examen des planches originales)

| Anomalie | Observation | Cause démontrée |
|----------|-------------|-----------------|
| Particules Flux invisibles | `boards/02-particles-only.png` quasi noir | Après correctif carrés, `gl_PointSize` plafonné (~1 px sur ANGLE/Windows) + chemin map/alphaMap trop sombre |
| Spectre « vide » | `boards/09-spectre.png` quasi noir | Même pipeline `THREE.Points` |
| Attribution diagnostics | Manifeste attachait `__MI_FLUX_LAST_BUILD__` à Spectre/Constellation | Capture lisait toujours le diagnostic Flux |

## Correctifs (ciblés, sans nouvelle direction artistique)

1. **`SoftParticleCloud`** — `InstancedMesh` + `SphereGeometry`, taille dérivée des pixels CSS (FOV/distance), **sans** `gl_PointSize`
2. **`vertexColors: false`** + `setColorAt` — `SphereGeometry` n’a pas d’attribut `color` ; avec `vertexColors: true` le shader lit `color=(0,0,0)` → sphères noires (régression intermédiaire visible dans les planches-v2 avant ce correctif)
3. Plancher de luminance sur les couleurs d’instance (évite buffer `instanceColor` rempli de 0)
4. Spectre : plus de points, cœur rempli, même cloud
5. Diagnostics : `__MI_ACTIVE_REP_DIAG__` / `__MI_SPECTRE_LAST_BUILD__` / `__MI_CONSTELLATION_LAST_BUILD__`
6. Isolation Lab → Accueil déjà en place (`applyLabDiagnostics`)

## Nouvelles preuves (additionnelles)

- `boards-v2/` + `boards-v2-manifest.json`
- Audit visibilité (max canal > 55) : particules **3,81 %**, spectre **9,8 %**, full lignes **63,86 %**, constellation **15,28 %**
- Attribution Spectre : `activeDiag: "spectre"` (pas Flux)
- Archive additionnelle : `MI-ART-v31-SHARE-v2.zip` (originaux + v2 + ce document)
- `MI-ART-v31-SHARE.zip` inchangé

## Hors scope / statut

- Pas de MA3-C
- Pas de clôture artistique MI-ART v3.1
- Pas de commit
- Pas de reconstruction direction artistique / palette / typo
- Validation artistique utilisateur : **en attente**

## Acceptation technique (2026-12-09)

Correctifs techniques **acceptés** par examen externe (SHARE-v2) — **sans** validation artistique définitive et **sans** ouverture MA3-C.

Référence d’intégration future : `docs/momentum-assistant/MA3-C-ADDENDUM-MI-ART-v31.md`  
Empreinte JSON : `MI-ART-v31-ADDENDUM-ACCEPTANCE.json`
