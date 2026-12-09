# Addendum MA3-C — Intégration des acquis MI-ART v3.1

**Date :** 2026-12-09  
**Statut :** référence technique acceptée ; campagne détaillée C.0–C.5.  
**Autorisation MA3-C :** accordée **séparément** par décision d’ouverture officielle (même jour) — cet addendum seul n’ouvrait pas MA3-C.  
**Commit de clôture :** interdit sans autorisation explicite.  
**MA3 bis / MA4 :** interdits.

---

## 1. Décision

Après examen externe de `docs/mi-art-v31/MI-ART-v31-SHARE-v2.zip`, des planches historiques et v2, et du manifeste actualisé, les corrections techniques suivantes sont **acceptées** :

| Correctif | Statut |
|-----------|--------|
| Suppression des sprites carrés surdimensionnés | Accepté |
| Visibilité des particules Flux | Accepté |
| Rendu Spectre effectif | Accepté |
| Visibilité des nœuds Constellation | Accepté |
| Pipeline `SoftParticleCloud` (`InstancedMesh` / `SphereGeometry`) | Accepté |
| Séparation trajectoires ≠ bake matière | Accepté |
| Isolation des diagnostics Laboratoire | Accepté |
| Attribution diagnostics par représentation | Accepté |

Comparaison externe confirmée :

- Anciennes planches « filaments seuls » vs « composition complète » : écart ≈ **3 pixels**.
- Nouvelles planches correspondantes : écart ≈ **10 957 pixels**.
- Filaments seuls : **strictement identiques** avant/après correction particules.
- Spectre : contribution visuelle effective.

Ces résultats **ne valident pas** la direction artistique.  
Ne pas reconstruire les représentations, ni modifier palette / typographie / préférences utilisateur sans instruction explicite.

---

## 2. Référence réelle pour une ouverture ultérieure de MA3-C

Lors d’une ouverture **autorisée** de MA3-C, la référence branchée est **l’état MI-ART v3.1 actuel**, pas l’ancien état MA3-B.

### Documents obligatoires à examiner

| Document | Rôle |
|----------|------|
| `docs/mi-art-v31/MI-ART-v31-REPORT.md` | Rapport technique initial |
| `docs/mi-art-v31/MI-ART-v31-COMPLEMENT.md` | Complément (cache, isolation, banc) |
| `docs/mi-art-v31/MI-ART-v31-VERIFICATION-CONTRADICTOIRE.md` | Correctifs SoftParticleCloud + audits |
| `docs/mi-art-v31/MI-ART-v31-bench.json` | Banc Node RK2 / bake |
| `docs/mi-art-v31/boards-v2-manifest.json` | Planches correctives + diag |
| `docs/mi-art-v31/MI-ART-v31-SHARE-v2.zip` | Archive complète (originaux + v2) |
| `docs/momentum-assistant/MA3-C.0-RISK-flux-rebuild.md` | Risque reconstruction Flux |

### Preuves historiques — préserver intégralement

- `MI-ART-v31-SHARE.zip`, `boards/`, `captures/`, `boards-manifest.json`
- `MI-ART-v31-evidence.json`, `MI-ART-v31-evidence-complement.json`
- Clôtures `MA3A-*`, `MA3B-*` et captures `ma3b-captures/`
- Ne pas remplacer silencieusement les originaux

---

## 3. Différences MA3-A → MA3-B → MI-ART v3.1 (branché)

| Dimension | MA3-A | MA3-B | MI-ART v3.1 (état actuel) |
|-----------|-------|-------|---------------------------|
| Périmètre | Fondations intégration (pair, lifecycle, garde génération) | Sept espaces, DA Obsidienne×Titane, Lab UI | Correctifs graphiques Trinity / Lab uniquement |
| Trinity particules | Hors focus | `THREE.Points` / PointsMaterial (MI-UI v3) | **`SoftParticleCloud`** InstancedMesh + SphereGeometry (8×6) |
| Visibilité particules | — | Carrés monde puis quasi-invisibles (ANGLE) | Particules / Spectre / Constellation visibles (boards-v2) |
| Flux géométrie | — | Build sync ~90 ms (balanced) | Cache trajectoires ≠ bake matière ; banc 20× densité ≈ **991 ms** |
| Diagnostics | Baseline processus | `__MI_FLUX_LAST_BUILD__` global | Diag **par rep** (`__MI_ACTIVE_REP_DIAG__`, spectre, constellation) |
| Isolation Lab | — | Prefs Lab | `applyLabDiagnostics` : couches Lab **ne fuient pas** vers Accueil |
| Chat / SSE | Garde fragments UI | Non raccordé | **Toujours hors scope** (MA3-C non ouverte) |
| Validation artistique | Non figée | Porte B3 ouverte | **Toujours ouverte** |
| HEAD clôture | Aucun commit de clôture | Aucun commit de clôture | Aucun commit de clôture |

**Synthèse :** MA3-A = socle runtime ; MA3-B = produit UI / DA / espaces ; MI-ART v3.1 = correction du moteur visuel Trinity **sur** MA3-B, sans raccordement conversationnel.

---

## 4. Campagne MA3-C (à exécuter seulement après autorisation)

Le périmètre général de MA3-C n’est pas modifié. Cet addendum **complète** le prompt principal.

### MA3-C.0 — Validation graphique et performance

#### A. Reconstruction des trajectoires

Identifier précisément ce qui déclenche :

1. Nouvelle intégration RK2  
2. Nouveau bake matière  
3. Nouvelle géométrie Three.js  
4. Mise à jour des transformations  
5. Mise à jour des couleurs  
6. Montage / démontage d’un renderer  

Mesure de référence : ≈ **991 ms** cumulés pour 20 changements de densité (`MI-ART-v31-bench.json`).

Stratégie proportionnée (sans casser le résultat artistique) :

- Suppression des recalculs inutiles  
- Regroupement des changements intermédiaires  
- Prévisualisation économique si nécessaire  
- Reconstruction finale au relâchement  
- Worker **uniquement** si long tasks navigateur le justifient  

Couvrir souris, clavier, tactile, annulations d’interaction.

#### B. Nouveau moteur de particules

Ne **pas** extrapoler les mesures `THREE.Points` à SoftParticleCloud.

Mesurer séparément pour Flux / Spectre / Constellation :

- Résolution réelle SphereGeometry (actuellement 8×6)  
- Nombre d’instances, sommets, triangles, draw calls  
- Coût construction / update matrices & couleurs / rendu  
- CPU, GPU, VRAM ; ressources après démontage  

Comparer lignes / hybride / fibres à paramètres strictement comparables.

#### C. Calibration des tailles

Constat externe : curseur ≈ **3 px CSS** ; groupes lumineux médians ≈ **10–11 px** sur captures — à vérifier, pas à « corriger artistiquement ».

Vérifier rayon/diamètre, CSS vs physiques, DPR, FOV, distance, canvas, projection.  
Produire une calibration synthétique (particules isolées, tailles connues).

#### D. Diagnostics graphiques

Préserver l’attribution Flux / Spectre / Constellation. Distinguer :

construites · affichées · en cache · nouvelle construction · dernière construction historique · indisponible  

Inclure id renderer / config / mesure. Interdire de présenter une mesure historique comme une opération fraîche.

#### E. Préférences

Maintenir la séparation :

- Configuration artistique appliquée  
- Configuration expérimentale Lab  
- Configuration temporaire de diagnostic  

Tester isolation Accueil / Workspace. Ne pas effacer les prefs existantes.

### MA3-C.2 — Streaming et indépendance visuelle

Sur génération Ollama réelle : fragments SSE ≠ RK2, ≠ recreate SphereGeometry, ≠ remount Canvas inutile ; découplage état Trinity / texte ; masquage Trinity ≠ capacités conversationnelles. Compteurs avant / pendant / après.

### MA3-C.4 — Système et diagnostics

Exploiter les diagnostics dans les subdivisions Système pertinentes. Pas de polling permanent décoratif. Chaque mesure : source, unité, date, représentation, configuration, limites. Historique étiqueté.

### MA3-C.5 — Cohabitation des ressources

Scénarios obligatoires : Momentum sans assistant ; Trinity visible / modèle arrêté ; Trinity masquée / Qwen ; Trinity + Qwen ; génération réelle Flux / Spectre / masquée ; Lab pendant génération ; navigation Sport ; démontage reps ; arrêt assistant.  
Mesurer interactions, Long Tasks, inférence, hardware. Modes lignes / hybride / fibres.  
**Ne pas** modifier moteurs sportifs ni pilotes matériels.

---

## 5. Restitution supplémentaire obligatoire (ChatGPT)

Joindre au dossier final MA3-C (en plus du standard permanent) :

1. Cartographie des nouveaux composants graphiques  
2. Paramètres réels SoftParticleCloud  
3. Complexité par représentation  
4. Calibration des tailles  
5. Traces de reconstruction pendant interactions  
6. Long Tasks avant/après optimisation  
7. Compteurs reconstruction pendant streaming  
8. Mesures GPU / VRAM  
9. Preuves de libération des ressources  
10. Isolation Lab / Accueil / Workspace  
11. Non-régression particules  
12. Captures actuelles des trois représentations  
13. Captures représentations masquées  
14. Risques résiduels  
15. Décisions artistiques encore ouvertes  

Résultats bruts dans l’export diagnostic versionné.  
Ne pas déclarer une perf « validée » sur la seule architecture théorique.  
Ne pas rouvrir les défauts déjà corrigés sans preuve de régression.

---

## 6. Paramètres SoftParticleCloud (référence branchée, non figée artistiquement)

Source : `src/modules/intelligence/visuals/points/SoftParticleCloud.jsx`

| Paramètre | Valeur branchée |
|-----------|-----------------|
| Géométrie | `SphereGeometry(1, 8, 6)` partagée |
| Matériau | `MeshBasicMaterial` transparent, `vertexColors: false`, `toneMapped: false` |
| Couleurs | `InstancedMesh.setColorAt` + plancher de luminance |
| Taille | `pixelToWorldRadius(pixelSize, camera, canvasHeight)` ; plancher rayon monde **0.014** |
| pixelSize défaut composant | 3.2 (Lab / manifeste boards-v2 souvent **3**) |
| Blending | `NormalBlending` |
| Frustum | `frustumCulled={false}` |

Toute modification d’apparence hors mesure/calibration reste **sous instruction explicite**.

---

## 7. Risques ouverts (hors exécution)

Voir aussi `MA3-C.0-RISK-flux-rebuild.md` :

- Rebuild RK2 sync sur curseurs (~50 ms/tick densité, ~991 ms / 20 ticks)  
- Profil coût **InstancedMesh** non mesuré GPU/VRAM (banc Node uniquement)  
- Écart apparent taille CSS vs empreinte pixels captures (calibration C.0-C)  
- Validation artistique fondateur toujours pendante  

---

## 8. Ce que cet addendum n’autorise pas

- Ouverture opérationnelle de MA3-C  
- Exécution de la campagne C.0–C.5  
- MA3 bis, MA4  
- Reconstruction DA / palette / typo / prefs  
- Commit de clôture  
- Remplacement des preuves historiques
