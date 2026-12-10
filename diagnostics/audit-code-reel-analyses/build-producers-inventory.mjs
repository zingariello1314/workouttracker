import fs from 'fs';

const kinds = JSON.parse(
  fs.readFileSync('diagnostics/audit-code-reel-analyses/INVENTAIRE_KINDS_BRUT.json', 'utf8')
);

function familyOf(kind) {
  if (/^disc_ms_/.test(kind)) return 'milestones';
  if (/^disc_sleep_/.test(kind)) return 'sleep';
  if (/^disc_gtg_/.test(kind)) return 'gtg';
  if (/^disc_p7_/.test(kind)) return 'p7_layer';
  if (/muscle|push_pull|pull_coverage|th_concentration|th_composition|th_rhythm|th_continuity|th_repertoire|th_pushPull/i.test(kind))
    return 'muscle_structure';
  if (/program|plan_|adherence|session_family|session_day|structural_memory|offplan/i.test(kind))
    return 'program';
  if (/collective|composed_parallel|composed_load|composed_volume|composed_relative|family_fade/i.test(kind))
    return 'collective_composition';
  if (/freq_|volume_|density|repertoire|emergence|exercise_|format_|traj|near_equal|peak_day|stimulus|composition_not/i.test(kind))
    return 'volume_trajectory';
  if (/running|cardio|no_running|km/i.test(kind)) return 'endurance_run';
  if (/challenge/i.test(kind)) return 'challenge';
  if (/rest_|pending_|kcal|anchor|best_month|calendar|quarter|monthly|rhythm_|vs_habit|comparable/i.test(kind))
    return 'context_calendar';
  return 'other';
}

const producers = Object.entries(kinds.kinds).map(([kind, meta]) => ({
  kind,
  family: familyOf(kind),
  occurrenceSitesInProduction: meta.occurrences,
  primarySites: meta.sites.slice(0, 5),
  evidence: 'CODE_CONFIRMED_LITERAL_KIND_IN_PRODUCTION',
  notes:
    'Site = occurrence littérale kind:\'…\' dans src/utils/sport hors __tests__. Le producteur effectif peut être une fonction englobante (detectDiscoveries, detectRecapMilestones, etc.).'
}));

const byFamily = {};
for (const p of producers) {
  byFamily[p.family] = byFamily[p.family] || [];
  byFamily[p.family].push(p.kind);
}

const out = {
  schema: 'momentum.auditProducersInventory.v1',
  revision: kinds.revision,
  producedAt: new Date().toISOString(),
  method:
    'Extraction littérale des chaînes kind dans le code de production sport (hors tests). Classification familiale heuristique par préfixe/regex — à croiser avec les fonctions productrices dans le rapport principal.',
  counts: {
    productionFilesScanned: kinds.productionFilesScanned,
    distinctKinds: kinds.distinctKinds,
    families: Object.keys(byFamily).length
  },
  byFamily,
  producers
};

fs.writeFileSync(
  'diagnostics/audit-code-reel-analyses/INVENTAIRE_MOTEURS_ET_PRODUCTEURS.json',
  JSON.stringify(out, null, 2)
);
console.log(JSON.stringify(out.counts, null, 2));
console.log(JSON.stringify(Object.fromEntries(Object.entries(byFamily).map(([k, v]) => [k, v.length])), null, 2));
