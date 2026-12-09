# MA3-C.0 — Risque enregistré (depuis MI-ART v3.1)

**Statut :** risque documenté uniquement. **MA3-C non ouverte.**  
**Addendum de référence :** `MA3-C-ADDENDUM-MI-ART-v31.md` (2026-12-09) — acquis techniques acceptés ; campagne **non** autorisée par l’addendum seul.

## Risque A — Reconstruction Flux (thread principal)

Constructions géométriques Flux (intégration RK2) synchrones sur le thread principal.

### Preuves (Node, 2026-12-08)

Voir `docs/mi-art-v31/MI-ART-v31-bench.json` :

- cold balanced ≈ 64 ms
- cold high ≈ 134 ms
- 20 changements de densité ≈ 991 ms total (≈ 50 ms / tick)

Changement de **matière** seul : bake ~5 ms sans nouvelle intégration (cache trajectoires).

### Périmètre MA3-C.0 suggéré (quand autorisé)

1. Debounce / preview économique pendant curseurs
2. Rebuild définitif au relâchement
3. Worker seulement si long tasks UI le justifient
4. Garantir qu’aucun fragment streaming LLM ne déclenche `buildFluxGeometry`
5. Classifier chaque opération : RK2 · bake · géométrie Three · transform · couleur · mount/unmount renderer

## Risque B — Nouveau moteur SoftParticleCloud

Le passage Points → `InstancedMesh` + `SphereGeometry(1,8,6)` change le profil de coût.

- **Ne pas** réutiliser les anciennes mesures `THREE.Points` / `gl_PointSize`.
- Mesurer instances, sommets/triangles, draw calls, update matrices/couleurs, GPU/VRAM, teardown.
- Calibration taille : manifeste ≈ 3 px CSS vs empreinte capture ~10–11 px (vérifier DPR/FOV/projection ; ne pas retoucher l’art pour forcer l’égalité).

## Référence branchée à l’ouverture

État **MI-ART v3.1** (pas MA3-B nu) : SHARE-v2, boards-v2-manifest, VERIFICATION-CONTRADICTOIRE, REPORT, COMPLEMENT.

## Hors scope de cette note

Direction artistique Flux, didacticiel TRINITY, SyncLab, exécution campagne MA3-C, MA3 bis, MA4.
