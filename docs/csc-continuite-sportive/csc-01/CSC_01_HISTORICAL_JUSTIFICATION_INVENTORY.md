# CSC-0.1 — Inventaire des justifications historiques

**Date :** 2026-12-23  
**Preuve principale :** dump lecture seule de la copie Chrome Default, sans charger React.

## Comptages (sources accessibles)

| Mesure | Valeur | Preuve |
|---|---|---|
| Justifications visibles / présentes dans `workouts.main` localhost:3001 | **0** | dump IDB |
| Justifications brutes dans le même enregistrement | **0** | `dayJustifications` objet vide, version `1.0` |
| Justifications filtrées actuellement en mémoire | non observé | React non chargé sur le profil réel |
| Justifications legacy récupérables | **0** | aucune entrée brute |
| Conflits | **0** | aucune entrée |
| Situations indéterminées | compactage LevelDB historique | scan binaire limité |

Aucun chiffre n’est inventé pour une source inaccessible.

## Classification

Aucune entrée actuelle n’entre dans les catégories 1 à 6.

Catégorie 7 — historiquement attestée mais introuvable : **non applicable comme liste de dates**. L’utilisateur a signalé des disparitions ; les sources accessibles aujourd’hui ne conservent aucune justification datée. On ne peut ni confirmer ni infirmer une liste historique précise.

Catégorie 8 — indéterminé : traces LevelDB éventuellement compactées ; exports hors navigateur non inventoriés.

## Sources inspectées

| Source | Justifications |
|---|---|
| IDB localhost:3001 `workouts.main` | 0 |
| IDB localhost:3001 `workoutSessions` | champ absent du store séances |
| LS `workoutData_backup_main` | 0 |
| LS `workoutData_backup_prev_main` | 0 |
| LS `workoutData_backup_anonymous` | 0 |
| LS `workoutData_preImport_backup` | champ `dayJustifications` absent |
| LS `workoutData_essential` | champ absent |
| localhost:3002 | 0 ; le journal LevelDB montre des objets `dayJustifications` vides |
| autres origines dumpées | pas de ligne `workouts` |

Scan binaire : 0 occurrence de `"reason":"maladie"|"repos"|"flemme"|"pas_le_temps"|"autre"` dans les copies.  
Le scan ne prouve pas l’absence historique si les enregistrements ont été compactés.

## Conclusion d’inventaire

Au moment de CSC-0.1, le patrimoine accessible ne contient **aucune justification à restaurer**.  
Cela n’autorise pas à conclure que l’utilisateur n’en a jamais saisi.
