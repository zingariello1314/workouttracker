/**
 * Rédacteur. Une prétention, un titre court, un corps qui démontre.
 * Pas de phrase de garde-fou. Pas de dump d'axes.
 * 28 % et 8 % sont les bandes déjà utilisées par le pic de séance
 * et par « proche du mois précédent ». Ce ne sont pas de nouveaux seuils.
 */

import { SENSE_NATURE, threadKind, THREADS } from './recapAnalysisThreads';
import { userFacingExerciseLabel } from './recapStrengthPeriodStats';

function fmtInt(n) {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v)) return '';
  return v.toLocaleString('fr-FR');
}

function fmtPct(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '';
  return `${v.toFixed(1).replace('.', ',')} %`;
}

function hasNum(n) {
  return n != null && Number.isFinite(Number(n));
}

const ROLE_SENSE = { fact: 'fact', reading: 'relation', evolution: 'transformation' };
const PEAK_SHARE = 28;
const CLOSE_PCT = 8;

function cardFrom(dossier, idea) {
  if (!idea || dossier.sense !== ROLE_SENSE[idea.role]) return null;
  return {
    title: idea.title,
    body: idea.body,
    evidence: idea.evidence || dossier.thread,
    kind: threadKind(dossier.thread, dossier.sense),
    nature: SENSE_NATURE[dossier.sense],
    family: THREADS[dossier.thread].family,
    axes: [...(dossier.axes || [])],
    analysisType: idea.analysisType,
    factId: idea.factId,
    metrics: idea.metrics || null,
    voice: dossier.voice || null
  };
}

function concentrationIdea(dossier) {
  const o = dossier.observed || {};
  if (o.pending && o.lastSession && hasNum(o.lastSession.reps)) {
    const dur = o.lastSession.durationLabel ? ` en ${o.lastSession.durationLabel}` : '';
    let body = `Aujourd'hui n'a encore aucune répétition enregistrée. Ta dernière séance, le ${o.lastSession.dateLabel}, totalisait ${fmtInt(o.lastSession.reps)} répétitions${dur}.`;
    const share = o.lastSessionShare;
    if (hasNum(share?.share) && hasNum(share?.reps) && hasNum(share?.wideReps)) {
      body += ` Ces ${fmtInt(share.reps)} répétitions représentent ${fmtPct(share.share)} des ${fmtInt(share.wideReps)} répétitions des 7 derniers jours.`;
    }
    return {
      role: 'fact',
      analysisType: 'anomaly',
      title: 'La dernière séance pèse encore sur les 7 jours',
      body,
      factId: `last-session|${o.lastSession.dateLabel}`,
      metrics: {
        totalReps: o.lastSession.reps,
        sharePct: share?.share ?? null,
        windowReps: share?.wideReps ?? null,
        peakReps: share?.reps ?? o.lastSession.reps,
        dates: [o.lastSession.date || o.lastSession.dateLabel].filter(Boolean),
        observedValues: [
          { id: 'lastSessionReps', value: o.lastSession.reps, unit: 'reps' },
          ...(hasNum(share?.share) ? [{ id: 'sharePct', value: share.share, unit: 'percent' }] : []),
          ...(hasNum(share?.wideReps) ? [{ id: 'windowReps', value: share.wideReps, unit: 'reps' }] : [])
        ]
      }
    };
  }
  const peak = o.peak;
  if (!peak || !hasNum(peak.reps) || !hasNum(peak.share) || Number(peak.share) < PEAK_SHARE) return null;
  // Mission 35 — 100 % = une seule journée porte tout le volume : tautologie avec disc_volume_shape.
  const sharePct = Number(peak.share) <= 1.5 ? Number(peak.share) * 100 : Number(peak.share);
  if (sharePct >= 99.5) return null;
  const names = Array.isArray(peak.exerciseNames) && peak.exerciseNames.length
    ? ` Les exercices de ce jour : ${peak.exerciseNames.join(', ')}.`
    : '';
  const of = hasNum(o.reps)
    ? ` des ${fmtInt(o.reps)} répétitions de ${String(dossier.windowLabel || 'la fenêtre').toLowerCase()}`
    : ' de la fenêtre';
  return {
    role: 'fact',
    analysisType: 'anomaly',
    title: `Le ${peak.dateLabel} porte une grande part de ${String(dossier.windowLabel || 'la fenêtre').toLowerCase()}`,
    body: `Le ${peak.dateLabel} concentre ${fmtInt(peak.reps)} répétitions, soit ${fmtPct(peak.share)}${of}.${names} Cela décrit la répartition de cette fenêtre.`,
    factId: `peak|${peak.dateLabel}|${dossier.voice || ''}`,
    metrics: {
      peakReps: peak.reps,
      sharePct: peak.share,
      totalReps: o.reps ?? null,
      dates: [peak.date || peak.dateLabel].filter(Boolean),
      observedValues: [
        { id: 'peakReps', value: peak.reps, unit: 'reps' },
        { id: 'sharePct', value: peak.share, unit: 'percent' },
        ...(hasNum(o.reps) ? [{ id: 'windowReps', value: o.reps, unit: 'reps' }] : [])
      ]
    }
  };
}

function rhythmIdea(dossier) {
  if (dossier.voice === '6m' && dossier.blocks?.a && dossier.blocks?.b && hasNum(dossier.blocks.a.reps) && hasNum(dossier.blocks.b.reps)) {
    const a = dossier.blocks.a;
    const b = dossier.blocks.b;
    const hi = Math.max(a.reps, b.reps);
    const lo = Math.min(a.reps, b.reps);
    const pct = hi > 0 ? ((hi - lo) / hi) * 100 : 0;
    // B17 — ne pas survenir un écart < 15 %
    if (pct < 15) return null;
    const up = a.reps >= b.reps ? a : b;
    const down = up === a ? b : a;
    return {
      role: 'evolution',
      analysisType: 'comparison',
      title: 'Les deux moitiés de ces six mois n\'ont pas le même volume',
      body: `Le bloc ${a.label} compte ${fmtInt(a.reps)} répétitions en ${fmtInt(a.sessions)} jours, et le bloc ${b.label} en compte ${fmtInt(b.reps)} en ${fmtInt(b.sessions)} jours. ${up.label} est au-dessus de ${down.label}.`,
      factId: `blocks|6m|${a.label}|${b.label}`,
      metrics: {
        blockAReps: a.reps,
        blockBReps: b.reps,
        sessionsNow: a.sessions,
        sessionsThen: b.sessions,
        observedValues: [
          { id: 'blockAReps', value: a.reps, unit: 'reps' },
          { id: 'blockBReps', value: b.reps, unit: 'reps' },
          { id: 'blockADays', value: a.sessions, unit: 'days' },
          { id: 'blockBDays', value: b.sessions, unit: 'days' }
        ]
      }
    };
  }
  if (dossier.voice === '1y' && dossier.coverage) {
    const c = dossier.coverage;
    const lines = [];
    if (c.firstDateLabel) {
      lines.push(
        c.late
          ? `Les répétitions comptées dans cette fenêtre commencent le ${c.firstDateLabel}, pas au premier jour du calendrier affiché.`
          : `Les répétitions comptées courent depuis le ${c.firstDateLabel}.`
      );
    }
    if (c.high && c.low && c.high.label !== c.low.label && hasNum(c.high.reps) && hasNum(c.low.reps)) {
      lines.push(
        `Le mois le plus chargé est ${c.high.label} (${fmtInt(c.high.reps)} répétitions), le plus creux est ${c.low.label} (${fmtInt(c.low.reps)}).`
      );
    }
    if (!lines.length) return null;
    return {
      role: 'fact',
      analysisType: 'comparison',
      title: 'L\'année comptée n\'a pas le même poids chaque mois',
      body: lines.join(' '),
      factId: 'coverage|1y',
      metrics: {
        peakReps: c.high?.reps ?? null,
        troughReps: c.low?.reps ?? null,
        observedValues: [
          ...(hasNum(c.high?.reps) ? [{ id: 'highMonthReps', value: c.high.reps, unit: 'reps' }] : []),
          ...(hasNum(c.low?.reps) ? [{ id: 'lowMonthReps', value: c.low.reps, unit: 'reps' }] : [])
        ]
      }
    };
  }
  if (dossier.voice === 'today') return null;
  const cmp = dossier.comparison;
  const o = dossier.observed || {};
  if (!cmp || !hasNum(cmp.repsPerSession) || !hasNum(o.repsPerSession) || !(Number(cmp.repsPerSession) > 0)) return null;
  if (!hasNum(o.strengthDays) || !hasNum(cmp.strengthDays)) return null;
  const pct = ((Number(o.repsPerSession) - Number(cmp.repsPerSession)) / Number(cmp.repsPerSession)) * 100;
  if (Math.abs(pct) < CLOSE_PCT) return null;
  const up = pct > 0;
  const label = dossier.windowLabel || 'Cette fenêtre';
  const refLabel = cmp.label || 'la référence interne';
  const refMid = String(refLabel).replace(/^Les\b/, 'les').replace(/^Le\b/, 'le');
  // Post-P6 — titre naturel : périodes, métrique normalisée, effectifs, prudence.
  const thinSample = Number(o.strengthDays) > 0 && Number(o.strengthDays) <= 2;
  const caution = thinSample
    ? ` Avec seulement ${fmtInt(o.strengthDays)} journée${Number(o.strengthDays) > 1 ? 's' : ''} de renforcement ici, l’écart de rythme reste indicatif.`
    : '';
  return {
    role: 'reading',
    analysisType: 'anomaly',
    direction: up ? 'haut' : 'bas',
    title: up
      ? `${label} : plus de répétitions par journée entraînée que sur ${refMid}`
      : `${label} : moins de répétitions par journée entraînée que sur ${refMid}`,
    body: `Sur ${label.toLowerCase()}, chaque journée de renforcement totalise environ ${fmtInt(o.repsPerSession)} répétitions (${fmtInt(o.strengthDays)} journée${Number(o.strengthDays) > 1 ? 's' : ''}), contre environ ${fmtInt(cmp.repsPerSession)} sur ${refMid} (${fmtInt(cmp.strengthDays)} journées). C’est une comparaison de volume moyen par journée active — pas un total brut de périodes de longueurs différentes, ni une preuve que tu t’entraînes moins souvent.${caution}`,
    factId: `rate|${dossier.voice || ''}|${cmp.label}`,
    metrics: {
      repsPerSessionNow: o.repsPerSession,
      repsPerSessionThen: cmp.repsPerSession,
      activeDaysNow: o.strengthDays,
      activeDaysThen: cmp.strengthDays,
      vsPriorPct: pct,
      metric: 'reps_per_active_strength_day',
      comparatorLabel: refLabel,
      thinSample,
      observedValues: [
        { id: 'repsPerSessionNow', value: o.repsPerSession, unit: 'reps' },
        { id: 'repsPerSessionThen', value: cmp.repsPerSession, unit: 'reps' },
        { id: 'strengthDaysNow', value: o.strengthDays, unit: 'days' },
        { id: 'strengthDaysThen', value: cmp.strengthDays, unit: 'days' }
      ]
    }
  };
}

function continuityIdea(dossier) {
  const c = dossier.continuity;
  if (!c || c.reading !== 'pic confirmé' || !hasNum(c.narrowReps) || !hasNum(c.wideReps)) return null;
  return {
    role: 'evolution',
    analysisType: 'comparison',
    title: `${c.narrowLabel} pèsent une grande part de ${c.wideLabel}`,
    body: `${c.narrowLabel} comptent ${fmtInt(c.narrowReps)} répétitions, soit ${fmtPct(c.share)} des ${fmtInt(c.wideReps)} répétitions de ${c.wideLabel}.`,
    factId: `share|${c.narrowLabel}|${c.wideLabel}`,
    metrics: {
      totalReps: c.narrowReps,
      windowReps: c.wideReps,
      sharePct: c.share,
      observedValues: [
        { id: 'narrowReps', value: c.narrowReps, unit: 'reps' },
        { id: 'wideReps', value: c.wideReps, unit: 'reps' },
        { id: 'sharePct', value: c.share, unit: 'percent' }
      ]
    }
  };
}

function repertoireIdea(dossier) {
  const exit = dossier.observed?.repertoire?.exited;
  if (!exit || !hasNum(exit.reps)) return null;
  // B15 — une fenêtre d'un jour ne peut pas « quitter le répertoire »
  if (dossier.voice === 'today') return null;
  const label = userFacingExerciseLabel(exit.name);
  // Sans vrai libellé : ne pas publier « Exercice 1596… » (rejeté + illisible)
  if (label === 'un mouvement') return null;
  // Absence d’enregistrement ≠ exercice abandonné / performance à zéro démontrée.
  // Périmètre : aucun enregistrement comparable de ce geste (nom) — pas une absence « globale » floue.
  return {
    role: 'evolution',
    analysisType: 'evolution',
    title: `${label} : aucune répétition enregistrée sur cette fenêtre`,
    body: `Tu avais enregistré ${fmtInt(exit.reps)} répétitions de ${label} sur la période précédente. Aucune répétition de ce geste (même libellé) n’est enregistrée sur la fenêtre actuelle — cela concerne la pratique documentée du mouvement, pas un emplacement de programme isolé. ${
      dossier.voice === 'week'
        ? `Sur une fenêtre courte, cela ne suffit pas à conclure que le mouvement a quitté ta pratique — les prochaines séances le diront.`
        : `Il faudra davantage d’observations pour savoir si ce mouvement a réellement quitté ta pratique, ou s’il s’agit seulement d’une période sans enregistrement de ce geste.`
    }`,
    factId: `exit|${String(label).toLowerCase()}|${dossier.voice || ''}`,
    metrics: {
      totalReps: exit.reps,
      repsThen: exit.reps,
      repsNow: 0,
      name: label,
      exerciseId: exit.id || null,
      assertionScope: 'movement_same_name',
      absenceKind: 'no_recorded_reps',
      notConfirmedAbandonment: true,
      observedValues: [
        { id: 'priorWindowReps', value: exit.reps, unit: 'reps' },
        { id: 'currentWindowReps', value: 0, unit: 'reps' }
      ]
    }
  };
}

function pushPullIdea(dossier) {
  const o = dossier.observed || {};
  const push = Number(o.pushReps);
  const pull = Number(o.pullReps);
  if (!Number.isFinite(push) || !Number.isFinite(pull) || push + pull < 120) return null;
  if (push < 40 || pull < 0) return null;
  const ratio = pull > 0 ? push / pull : null;
  if (ratio == null || !(ratio >= 1.55 || ratio <= 0.7)) return null;
  const label = dossier.windowLabel || 'Cette fenêtre';
  const pushHeavy = ratio >= 1.55;
  const meaning = pushHeavy
    ? `${label} exposent surtout le haut du corps en poussée (pectoraux, épaules, triceps), pas en tirage.`
    : `${label} exposent surtout le haut du corps en tirage (dos), pas en poussée.`;
  const numbers = pushHeavy
    ? `Tu cumules ${fmtInt(push)} répétitions de poussée contre ${fmtInt(pull)} de tirage`
    : `Tu cumules ${fmtInt(pull)} répétitions de tirage contre ${fmtInt(push)} de poussée`;
  const ratioBit =
    ratio >= 1.55
      ? `, soit environ ${ratio.toFixed(1).replace('.', ',')} répétitions de poussée pour 1 de tirage`
      : `, soit environ ${(1 / ratio).toFixed(1).replace('.', ',')} répétitions de tirage pour 1 de poussée`;
  return {
    role: dossier.sense === 'transformation' ? 'evolution' : dossier.sense === 'relation' ? 'reading' : 'fact',
    analysisType: 'comparison',
    title: pushHeavy
      ? 'Le haut du corps travaille surtout en poussée'
      : 'Le haut du corps travaille surtout en tirage',
    body: `${meaning} ${numbers}${ratioBit}. Le ratio vient en second : c’est la répartition du volume qui décrit la fenêtre.`,
    factId: `pushPull|${dossier.voice || ''}|${pushHeavy ? 'push' : 'pull'}`,
    metrics: {
      pushReps: push,
      pullReps: pull,
      ratio: Math.round(ratio * 10) / 10,
      observedValues: [
        { id: 'pushReps', value: push, unit: 'reps' },
        { id: 'pullReps', value: pull, unit: 'reps' },
        { id: 'pushPullRatio', value: Math.round(ratio * 100) / 100, unit: 'ratio' }
      ]
    }
  };
}

function compositionIdea(dossier) {
  const families = dossier.observed?.families;
  if (!Array.isArray(families) || families.length < 2) return null;
  const total = Number(dossier.observed?.reps);
  const lead = families[0];
  const second = families[1];
  if (!lead?.label || !hasNum(lead.reps) || !hasNum(total) || total < 80) return null;
  const share = (Number(lead.reps) / total) * 100;
  if (share < 18) return null;
  const label = dossier.windowLabel || 'Cette fenêtre';
  const secondBit =
    second?.label && hasNum(second.reps)
      ? ` Derrière, ${second.label} pèsent ${fmtInt(second.reps)} répétitions.`
      : '';
  const leadLabel = String(lead.label || '').trim();
  return {
    role: 'fact',
    analysisType: 'anomaly',
    title: `Les ${leadLabel} portent une part nette de ${String(label).toLowerCase()}`,
    body: `${fmtInt(lead.reps)} des ${fmtInt(total)} répétitions concernent ${leadLabel}, soit ${fmtPct(share)}.${secondBit} Ce chiffre décrit où va le volume de ${String(label).toLowerCase()}.`,
    factId: `composition|${String(lead.label).toLowerCase()}|${dossier.voice || ''}`,
    metrics: {
      leadLabel: lead.label,
      leadReps: lead.reps,
      sharePct: share,
      totalReps: total,
      observedValues: [
        { id: 'leadReps', value: lead.reps, unit: 'reps' },
        { id: 'windowReps', value: total, unit: 'reps' },
        { id: 'sharePct', value: share, unit: 'percent' },
        ...(second?.label && hasNum(second.reps)
          ? [{ id: 'secondReps', value: second.reps, unit: 'reps' }]
          : [])
      ]
    }
  };
}

function capFirst(s) {
  const t = String(s || '').trim();
  if (!t) return '';
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function ideaFor(dossier) {
  if (dossier.thread === 'concentration') return concentrationIdea(dossier);
  if (dossier.thread === 'rhythm') return rhythmIdea(dossier);
  if (dossier.thread === 'continuity') return continuityIdea(dossier);
  if (dossier.thread === 'repertoire') return repertoireIdea(dossier);
  if (dossier.thread === 'pushPull') return pushPullIdea(dossier);
  if (dossier.thread === 'composition') return compositionIdea(dossier);
  return null;
}

export function writeThreadCard(dossier) {
  if (!dossier?.thread || !THREADS[dossier.thread] || !dossier.sense) return null;
  if (dossier.thread === 'continuity' && !dossier.continuity?.reading) return null;
  if (dossier.voice === '6m' && dossier.thread === 'rhythm' && !dossier.blocks) return null;
  if (dossier.voice === '1y' && dossier.thread === 'rhythm' && !dossier.coverage) return null;
  return cardFrom(dossier, ideaFor(dossier));
}
