# MI-ART v3.1 — Rapport (pas de clôture)

## Verdict technique sur le défaut graphique

**Cause démontrée :** `THREE.Points` / `PointsMaterial` avec `size ≈ 1.5` et `sizeAttenuation: true` interprétait la taille en **unités monde**, produisant de grands sprites **carrés** translucides sans masque circulaire.

Ce n’était pas un artefact de capture / `preserveDrawingBuffer`.

**Correctif branché :**
- `sizeAttenuation: false` → taille en pixels écran (bornée 0.8–4.5)
- texture alpha circulaire soft + `alphaTest`
- filet `gl_PointCoord` + `discard` via `onBeforeCompile`
- `NormalBlending`, opacités réduites, comptes de particules abaissés
- `frameloop="demand"` aussi dans le Laboratoire

Fichier central : `src/modules/intelligence/visuals/points/softPointMaterial.js` (branché dans Flux / Spectre / Constellation).

**Audit pixels** (capture Lab) : ~0,12 % de pixels quasi-blancs au centre — plus d’accumulation de grands carrés.

## Isolation des couches

Dans le Laboratoire : Complet / Filaments seuls / Particules seules / Filaments + particules, plus case « Afficher les particules » et curseur taille (px).

## Préférences (B)

- Défaut code : `labRepresentation: 'flux'`, forme `vortex`.
- Un affichage Accueil « SPECTRE » correspond à une **préférence persistée**, pas à une incohérence renderer (préférences non effacées).
- Migration : `particlePixelSize` borné ; anciennes tailles monde non réutilisées comme pixels.

## Laboratoire (F)

Cause layout : `display:flex` en **row** mettait le texte d’aide à côté du canvas.

Correctif : colonne (`flex-direction: column`), scène `.mi-lab-preview__scene` à hauteur explicite, instruction sous la scène.

## Accueil (G)

Contraste textes secondaires relevé, glyphes capacités et illustration observation retravaillés, champ de conversation regroupé en « instrument ».

## Prototypes matière (D)

- **A** lignes (défaut) — `LineSegments` + vertex colors
- **B/C** hybride / fibres — `FluxHybridAccent` (`TubeGeometry` regroupées + `MeshStandardMaterial`), sélectionnable au Lab (Lignes / Hybride / Fibres)

## Performance (H)

Génération mesurée ~70–120 ms (sync). Laboratoire en `demand`. Debounce slider / worker : encore ouvert.

## Hors scope respecté

Didacticiel TRINITY, SyncLab, timelines/audios, nouvelle phase MA : **non touchés**.  
**Aucun commit de clôture.**

## Captures

Voir `docs/mi-art-v31/captures/` et `MI-ART-v31-evidence.json`.

## Limites restantes (honnêtes)

La sculpture Flux reste perfectible artistiquement (silhouette, matérialité spéculaire, planches multi-angles). Le correctif carrés est le prérequis ; la validation artistique fondateur reste nécessaire avant toute clôture.
