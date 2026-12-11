# MA4-A — Préparation architecturale isolée

**Raccordement métier : interdit.** Accès données personnelles : **interdit.** MA5 : non ouvert.

## Périmètre implémenté

| Livrable | Chemin |
|----------|--------|
| Cartographie | `diagnostics/ma4-a-prep/CARTOGRAPHIE_SOURCES.md` |
| Registre outils v0 | `diagnostics/ma4-a-prep/contracts/tool-registry.v0.json` |
| Validateur pur | `diagnostics/ma4-a-prep/validators/validate_tool_result.mjs` |
| Fixture synthétique | `diagnostics/ma4-a-prep/fixtures/sport-volume.synthetic.json` |
| Authz rules v0 | `diagnostics/ma4-a-prep/contracts/authz-rules.v0.json` |
| Archive + SHA256 | `docs/momentum-assistant/ma4-a-prep/MA4A-PREP-ARTIFACTS.zip` (+ `.sha256`) |
| Note FIG antérieure | `docs/momentum-assistant/MA3-FIG-MA4-PREP.md` |

## Registre d’outils (proposition)

Outils déterministes **lecture seule**, version `ma4-a.tools.v0` :

- `sport.program.current`
- `sport.sessions.completed`
- `sport.volume.load`
- `sport.frequency.adherence`
- `sport.muscle.load`
- `sport.analysis.existing`
- `endurance.garmin.summary`
- `gtg.volume` (distinct)

Chaque entrée : entrées/sorties typées, période, unités, provenance, couverture, fraîcheur, limites, authz, erreurs, coût.  
Sémantique null : zéro / inconnu / non enregistré / indisponible / interdit / hors couverture / obsolète / erreur.

## Contrats & relation future

Résultat outil → (futur) génération / conversation / travail / artefact — **non branché**.  
Navigateur = propriétaire des IDB métier. Python : **pas** d’accès direct.  
Aucune gateway réelle, aucune route métier nouvelle, aucun enregistrement dans le moteur assistant de production, aucun envoi Qwen de données perso, aucun changement frontend pour ce chantier.

## Autorisations (préparées)

Identité → grant explicite → périmètre borné → validation args → contrôles pré-exécution et pré-publication → révocation → limites volume/durée.  
**Le modèle n’a aucune autorité propre** ; choisir un outil ≠ l’exécuter.

## Découpage MA4 proposé

1. **MA4-A** (présent) : contrats + validateurs + fixtures + cartographie.
2. **MA4-B** (après validation externe) : gateway navigateur bornée fixtures synthétiques.
3. **MA4-C** : authz live + révocation sur outil factice pendant génération.
4. **Raccordement données personnelles** : campagne dédiée séparée — **interdit** jusqu’à GO externe.

## Risques

- Contournement authz via claims navigateur / arguments modèle.
- Publication après révocation.
- Double-comptage GTG/endurance dans volume muscu.
- Confusion fenêtres P7 vs canon 8 périodes.

## Conditions de raccordement réel

1. GO externe explicite.
2. Authz + révocation prouvées sur outil factice en cours.
3. Isolation multi-propriétaires validée.
4. Aucun accès FS/IDB arbitraire depuis Python.
