/**
 * Relations structurées entre découvertes publiées (populations / phénomènes).
 * Pas de similarité textuelle seule.
 */

import { relateVolumeTotalAndClassic } from './p7ExplanatoryPresentation';
import { POPULATION_ID } from './canonicalAnalyticalPopulations';

function windowKey(d) {
  const w = d?.metrics?.window || d?.metrics?.temporalScope || d?.metrics?.decomposition?.window;
  if (!w?.start || !w?.end) return null;
  return `${w.start}|${w.end}`;
}

function isVolumeTotalDecomp(d) {
  return (
    d?.kind === 'disc_composed_volume_decomp' ||
    d?.metrics?.visualKind === 'volume_freq_content' ||
    d?.metrics?.thesis === 'volume_freq_content'
  );
}

function isFamilyClassicDecomp(d) {
  return (
    d?.kind === 'disc_program_family_volume_decomposition' ||
    d?.metrics?.thesis === 'program_family_volume_decomposition'
  );
}

/**
 * Relie volume total (freq/contenu) et volume classique (familles) quand les fenêtres
 * et les Δ sont compatibles via le complément hors classique.
 */
export function linkVolumeTotalAndClassicDiscoveries(discoveries = []) {
  const list = Array.isArray(discoveries) ? discoveries : [];
  const totals = list.filter(isVolumeTotalDecomp);
  const classics = list.filter(isFamilyClassicDecomp);
  if (!totals.length || !classics.length) {
    return { discoveries: list, relations: [] };
  }

  const relations = [];
  const next = list.map((d) => ({ ...d, metrics: { ...(d.metrics || {}) } }));

  for (const classic of classics) {
    const cWin = windowKey(classic);
    const cBefore = Number(
      classic.metrics?.decomposition?.previous?.volume ??
        classic.metrics?.observedValues?.find((v) => v.id === 'volumePrevious')?.value
    );
    const cAfter = Number(
      classic.metrics?.decomposition?.recent?.volume ??
        classic.metrics?.observedValues?.find((v) => v.id === 'volumeRecent')?.value
    );
    if (![cBefore, cAfter].every((n) => Number.isFinite(n))) continue;

    for (const total of totals) {
      if (cWin && windowKey(total) && cWin !== windowKey(total)) continue;
      const m = total.metrics || {};
      const tBefore = Number(m.prevReps ?? m.previousVolume ?? m.volumeBefore);
      const tAfter = Number(m.curReps ?? m.recentVolume ?? m.volumeAfter ?? m.totalReps);
      if (![tBefore, tAfter].every((n) => Number.isFinite(n))) continue;

      const rel = relateVolumeTotalAndClassic({
        totalBefore: tBefore,
        totalAfter: tAfter,
        classicBefore: cBefore,
        classicAfter: cAfter
      });
      if (!rel.ok || !rel.compatible) continue;

      const relationBase = {
        schema: 'momentum.discoveryRelation.v1',
        type: 'complementary_populations',
        linkHint: rel.linkHint,
        populations: {
          a: 'strength_positive_reps_days',
          b: classic.metrics?.populationId || POPULATION_ID.CLASSIC_SESSION
        },
        deltas: rel.deltas,
        directionWord: rel.directionWord,
        sourceIds: {
          total: total.id || total.kind,
          classic: classic.id || classic.kind
        },
        ok: true
      };
      relations.push({
        ...relationBase,
        editorial: rel.editorialFromClassic
      });

      const annotate = (row, peerKind, peerId, orientedEditorial) => {
        const idx = next.findIndex(
          (x) =>
            (x.id && row.id && x.id === row.id) ||
            (x.kind === row.kind && x.body === row.body)
        );
        if (idx < 0) return;
        const existing = next[idx].metrics.discoveryRelations || [];
        if (existing.some((r) => r.type === relationBase.type && r.peerId === peerId)) return;
        // Nettoyer d’anciennes phrases génériques collées au corps.
        let body = String(next[idx].body || '');
        body = body
          .replace(
            /\s*Cette analyse détaille la partie renforcement classique de la (variation|hausse \(ou baisse\)) générale du volume[^.]*\./gi,
            ''
          )
          .replace(
            /\s*Une analyse complémentaire détaille la composition des familles de séances sur le volume classique\./gi,
            ''
          )
          .replace(
            /\s*Le complément hors classique explique le reste du Δ total\./gi,
            ''
          )
          .trim();
        next[idx] = {
          ...next[idx],
          body,
          metrics: {
            ...next[idx].metrics,
            discoveryRelations: [
              ...existing,
              {
                ...relationBase,
                peerKind,
                peerId,
                editorial: orientedEditorial,
                note: orientedEditorial
              }
            ]
          }
        };
      };
      annotate(total, classic.kind, classic.id || classic.kind, rel.editorialFromTotal);
      annotate(classic, total.kind, total.id || total.kind, rel.editorialFromClassic);
    }
  }

  return { discoveries: next, relations };
}

/**
 * Applique les relations structurées après enrichissement P7.
 */
export function applyP7DiscoveryRelations(discoveries = []) {
  return linkVolumeTotalAndClassicDiscoveries(discoveries);
}
