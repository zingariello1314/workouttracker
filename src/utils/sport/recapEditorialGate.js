/**
 * Porte éditoriale du Récap.
 * Une statistique brute ne passe pas.
 * Un écart, une concentration, une relation, une évolution ou une tendance peut passer.
 * 8 % est la bande déjà utilisée pour « proche du mois précédent ».
 */

import { isPluralExerciseLabel } from './recapComposedNarration';
import { emptyWindowExerciseDropReason } from './recapDiscoveryPeriodScope';

const CLOSE_PCT = 8;

function returnVerbForExercise(name) {
  return isPluralExerciseLabel(name) ? 'reviennent' : 'revient';
}

const GUARD = [
  /Une présence dans la fenêtre n'est pas une habitude installée\.?\s*/gi,
  /Le volume de la séance est [\d\s\u00a0]+, ce n'est pas la série\.?\s*/gi,
  /L'écart décrit la composition du volume, pas un déséquilibre à corriger\.?\s*/gi,
  /Une seule nuit ne suffit pas à décrire un rythme\.?\s*/gi,
  /La moyenne ne dit pas si une séance porte le total\.?\s*/gi,
  /Cette part décrit la fenêtre, pas une charge identique d'un exercice à l'autre\.?\s*/gi,
  /Le record déclaré reste [\d\s\u00a0]+\.?\s*La série observée ne le remplace pas\.?\s*/gi,
  /Ce repère ne dit pas que c'est un problème\.?\s*/gi,
  /Ce n'est pas une preuve que le sommeil provoque[\s\S]*?\.\s*/gi,
  /Ce volume mesure l'ampleur de la reprise, pas à lui seul une progression\.?\s*/gi
];

function blob(card) {
  return `${card?.title || ''} ${card?.body || ''}`;
}

function stripGuards(text) {
  let out = String(text || '');
  GUARD.forEach((re) => {
    out = out.replace(re, '');
  });
  return out.replace(/\s+/g, ' ').trim();
}

function weekWords(text, voiceKey) {
  if (voiceKey !== 'week') return text;
  let s = String(text || '')
    .replace(/Cette semaine/g, 'Ces 7 jours')
    .replace(/cette semaine/g, 'ces 7 jours')
    .replace(/de la semaine/g, 'de ces 7 jours')
    .replace(/\bces 7 jours est\b/g, 'ces 7 jours sont')
    .replace(/\bCes 7 jours est\b/g, 'Ces 7 jours sont')
    .replace(/\bCes 7 jours répartit\b/g, 'Ces 7 jours répartissent')
    .replace(/\bCes 7 jours représente\b/g, 'Ces 7 jours représentent')
    .replace(/\bCes 7 jours confirme\b/g, 'Ces 7 jours confirment')
    .replace(/\bCes 7 jours concentre\b/g, 'Ces 7 jours concentrent')
    .replace(/\bces 7 jours concentre\b/g, 'ces 7 jours concentrent')
    .replace(/\bCes 7 jours totalise\b/g, 'Ces 7 jours totalisent')
    .replace(/\bCes 30 jours répartit\b/g, 'Ces 30 jours répartissent')
    .replace(/\bCes 30 jours représente\b/g, 'Ces 30 jours représentent')
    .replace(/\bCes 30 jours confirme\b/g, 'Ces 30 jours confirment');
  // Accords adjectivaux après réécriture semaine → jours
  s = s.replace(/\b(Ces|ces)\s+7\s+jours\s+(sont|étaient)\s+plus\s+dense\b/g, '$1 7 jours $2 plus denses');
  s = s.replace(/\b(Ces|ces)\s+7\s+jours\s+(sont|étaient)\s+moins\s+dense\b/g, '$1 7 jours $2 moins denses');
  s = s.replace(/\b(Ces|ces)\s+7\s+jours\s+plus\s+dense\b/g, '$1 7 jours plus denses');
  s = s.replace(/\b(Ces|ces)\s+7\s+jours\s+moins\s+dense\b/g, '$1 7 jours moins denses');
  return s;
}

function thin(text) {
  const t = String(text || '').trim();
  return t.length < 40;
}

function factKey(card) {
  const stamped = String(card?.metrics?.factId || '');
  if (stamped.startsWith('peak|')) return `peak|${stamped.split('|')[1] || ''}`;
  if (stamped) return stamped;
  const kind = card?.kind || '';
  const text = blob(card).toLowerCase();
  if (
    /disc_sleep_assoc|disc_sleep_quarter|disc_sleep_intensity|disc_sleep_volume|disc_sleep_month|disc_sleep_rpe|disc_sleep_perf|disc_sleep_week|disc_sleep_combo|disc_sleep_load/.test(
      kind
    ) ||
    /journées les plus denses|autour de 7 h 30|lien .* sommeil|notes de difficulté/.test(text)
  ) {
    return 'sleep|volume|association';
  }
  if (kind === 'disc_sleep_family') return 'sleep|volume|association';
  if (/disc_sleep_rhythm|disc_sleep_regularity|disc_sleep_drift|disc_sleep_weekend|disc_sleep_reference|disc_sleep_night|disc_sleep_deep/.test(kind)) {
    return 'sleep|rhythm|placement';
  }
  if (/disc_gtg_unplanned_now|disc_gtg_unplanned_role/.test(kind)) {
    return 'gtg|unplanned|continuity';
  }
  if (kind === 'disc_ms_return' || kind === 'disc_ms_event_combo' || /tu reprends|reprise et niveau/.test(text)) {
    const name = (card.title || '').replace(/^tu reprends\s+/i, '').replace(/\s+après[\s\S]*$/i, '').trim().toLowerCase();
    return `return|${name || kind}`;
  }
  if (kind === 'disc_peak_day' || /porte une grande part|concentre/.test(text)) {
    const day = (text.match(/\d{2}\/\d{2}\/\d{4}/) || [])[0] || '';
    if (day) return `peak|${day}`;
  }
  if (kind === 'disc_muscle_reorient') return 'muscle|month-share';
  if (kind === 'disc_exercise_progress') return `progress|${card.metrics?.name || card.title || ''}`;
  if (kind === 'disc_structural_memory') return `structure|${card.metrics?.name || ''}`;
  return '';
}

/** Phrases qui décrivent une tâche du moteur au lieu d'un résultat (mission §2 / R3). */
const DEFERRED_REASONING = [
  /Momentum doit rapprocher/i,
  /il faudra examiner/i,
  /il faut également examiner/i,
  /pour comprendre[\s\S]{0,40}doit/i,
  /pour savoir si[\s\S]{0,80}il faut/i,
  /la suite permettra de distinguer/i,
  /si le volume baisse ensuite, il faudra/i
];

function dropReason(card, voiceKey) {
  const kind = card?.kind || '';
  const text = blob(card);
  const title = String(card?.title || '');
  if (/Première apparition\s*:?\s*$/i.test(title.trim())) return 'incomplete-subject';
  if (/Tu reprends\s+après\b/i.test(title)) return 'incomplete-subject';
  if (/^après \d+\s*jours d'absence\b/i.test(title.trim())) return 'incomplete-subject';
  if (/depuis \d+\s*jours sur\s*[.]/i.test(text)) return 'incomplete-subject';
  if (/Elle mêle\s+\d+(\s*,\s*\d+)+\s*[.]?/i.test(text)) return 'numbers-without-context';
  if (/coïncide avec tu reprends/i.test(text)) return 'broken-combo-prose';
  if (/va plus vite que les données/i.test(text)) return 'mechanical-coaching';
  if (DEFERRED_REASONING.some((re) => re.test(text))) return 'deferred-reasoning';
  // Trajectoire vide / insuffisante : pas une découverte publiable.
  if (/Aucune séance dans la fenêtre/i.test(text)) return 'empty-window-trajectory';
  // Exercice sans aucune séance dans la fenêtre Recap (ex. Pompes lestées hors calendrier).
  const emptyEx = emptyWindowExerciseDropReason(card);
  if (emptyEx) return emptyEx;
  if (!title.trim() && /étirements|alignement|réalisé est inférieur/i.test(text)) {
    return 'title-missing';
  }
  if (/^[\d.,\s~]+%?\s*$/i.test(title.trim())) return 'title-is-metric-only';
  // Identifiant technique présenté comme nom — hors surfaces utilisateur.
  if (/Exercice\s+#?\d{4,}/.test(title)) {
    return 'unresolved-exercise-id';
  }
  if (/dans la période/i.test(title) && /Aucune séance|Détail des séries absent/i.test(text)) {
    return 'empty-window-trajectory';
  }
  if (/une seule nuit ne suffit|observation\s*:/i.test(text) && !/nuits/i.test(text)) return 'one-night';
  if (/les familles identifiées portent/i.test(text)) return 'family-list';
  if (/^la poussée compte/i.test(String(card.title || '')) && !/nuit/i.test(text)) return 'push-pull-bare';
  {
    const bodyOnly = String(card?.body || '');
    if (
      /poussée identifiée/i.test(bodyOnly) &&
      !/poussée\s+identifiée[^.]{0,80}(pectoraux|épaules|triceps|haut du corps)/i.test(bodyOnly) &&
      !/(pectoraux|épaules|triceps|haut du corps)[^.]{0,80}poussée\s+identifiée/i.test(bodyOnly)
    ) {
      return 'push-jargon';
    }
  }
  if (/meilleure série/i.test(text) && !/avant|précéd|était à|puis/i.test(text)) return 'series-without-before';
  if (/pic relativisé/i.test(text) && !/au-dessus|en dessous|journées de renforcement/i.test(text)) return 'peak-label';
  if (kind === 'disc_volume_shape' && (voiceKey === 'week' || voiceKey === 'today')) return 'bare-portrait';
  if (kind === 'disc_ratio_structure') return 'bare-portrait';
  // disc_push_pull nu (ratio sans signification) — les fils writeThreadCard passent
  if (kind === 'disc_push_pull' && !/haut du corps|stimulus dominant|travail en poussée|travail en tirage/i.test(text)) {
    return 'bare-portrait';
  }
  if (kind === 'disc_exercise_base' || kind === 'disc_stimulus_mix' || kind === 'disc_no_running') return 'inventory';
  if (kind === 'disc_sleep_quarter' || kind === 'disc_sleep_family') return 'same-sleep-relation';
  if (kind === 'disc_ms_event_combo' && /reprise et niveau/i.test(text)) return 'duplicate-return';
  if ((kind === 'exercise_return' || /revient après \d+ jours$/i.test(String(card.title || ''))) && !/reps/i.test(card.body || '')) return 'thin-return';
  if (kind === 'disc_density') {
    const vs = card.metrics?.vs30 ?? card.metrics?.vs7;
    if (vs == null || Math.abs(Number(vs)) < CLOSE_PCT) return 'close-habit';
  }
  // Anciens dumps stats de fils — laisser passer pushPull/composition enrichis
  if (/^disc_th_(series|sleepPlacement)_/.test(kind)) return 'thread-stat';
  if (/^disc_th_composition_/.test(kind) && /familles identifiées|portent \d+/i.test(text) && text.length < 120) {
    return 'thread-stat';
  }
  if (/^disc_th_pushPull_/.test(kind) && /ratio\s*[: ]|push\s*\/\s*pull/i.test(text) && !/haut du corps|signifie|expose/i.test(text)) {
    return 'thread-stat';
  }
  return '';
}

function rewrite(card, voiceKey) {
  let title = weekWords(stripGuards(card.title), voiceKey);
  let body = weekWords(stripGuards(card.body), voiceKey);
  let nature = card.nature;
  const kind = card.kind || '';

  if (kind === 'disc_muscle_reorient') {
    const share = Number(card.metrics?.ofMonthPct);
    const role = card.metrics?.relation;
    if (role === 'period_inside_recent_month' && Number.isFinite(share) && share >= 90) {
      title = 'Ce groupe représente presque tout son volume attribué du mois';
    } else if (/stimulus .* se déplace/i.test(title)) {
      // Sans preuve de déplacement (part / relation), éviter le jargon « stimulus ».
      title = title.replace(
        /Le stimulus de (la semaine|ces \d+ jours) se déplace vers/i,
        'Le volume attribué se concentre sur'
      );
    }
    body = body
      .replace(/stimulus de la fenêtre/gi, 'volume attribué de la fenêtre')
      .replace(/cette asymétrie n'est pas seulement descriptive[\s\S]*$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
    nature = 'journey';
  }

  if (kind === 'disc_exercise_progress') {
    // La couche trajectoire fournit déjà un titre adapté (reprise, plateau, outlier…).
    if (!card.metrics?.trajectoryOk) {
      const up = /progressé|hausse|plus haut/i.test(card.title || '');
      const name = card.metrics?.name || (card.title || '').split(' a ')[0];
      title = up
        ? `${name} a un niveau plus haut qu'au début`
        : `${name} a un niveau plus bas qu'au début`;
    }
    nature = 'journey';
  }

  if (kind === 'disc_structural_memory') {
    if (!card.metrics?.trajectoryOk) {
      const name = card.metrics?.name || (card.title || '').split(' entre ')[0].split(' devient ')[0];
      title = `${name} prend une place qui n'était pas là avant`;
      body = body.replace(
        /la fréquence des prochaines semaines dira[\s\S]*?(?=\.|$)/i,
        "Le nombre de séances reste trop court pour parler d'une habitude installée."
      );
    }
    nature = 'journey';
  }

  if (kind === 'disc_ms_return') {
    if (!card.metrics?.trajectoryOk) {
      const name = String(card.title || '')
        .replace(/^Tu reprends\s+/i, '')
        .replace(/\s+après[\s\S]*$/i, '')
        .trim();
      if (name) {
        title = `${name} ${returnVerbForExercise(name)} après un long silence`;
      }
    } else {
      // Même si trajectoryOk : ré-accorder un titre déjà généré au singulier à tort.
      title = title.replace(
        /^(.+?)\s+revient\s+(après\s+(?:un long silence|\d+\s*jours))/i,
        (full, name, rest) => `${name} ${returnVerbForExercise(name)} ${rest}`
      );
    }
    nature = 'now';
  }

  if (kind === 'disc_sleep_assoc' && /7 h 30/.test(body) && /reps|séances/.test(body)) {
    title = 'Les journées lourdes suivent plus souvent une nuit longue';
    nature = 'trajectory';
  }

  if (kind === 'disc_peak_day') {
    nature = 'now';
  }

  if (kind === 'disc_volume_shape') {
    body = body
      .replace(/Répartition identifiée\s*:[\s\S]*?\./i, '')
      .replace(/pic relativisé\.?/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Accords pluriel sur tout titre « X revient » (émergence, structural, etc.)
  title = title.replace(
    /^(.+?)\s+revient\s+(après\b.*)$/i,
    (full, name, rest) => `${name} ${returnVerbForExercise(name)} ${rest}`
  );

  // Point 23 — jargon → constat utile
  body = body
    .replace(/poussée identifiée/gi, 'mouvements de poussée (pectoraux, épaules, triceps)')
    .replace(/exposition poussée nettement supérieure à l'exposition tirage/gi, 'plus de travail en poussée qu’en tirage')
    .replace(/Répartition identifiée\s*:/gi, 'Répartition :')
    .replace(/\btrajectoires parallèles\b/gi, 'historiques distincts au même rythme')
    .replace(/\bréf\.\s*antérieure\b/gi, 'période antérieure')
    .replace(/\btotal fenêtre\b/gi, 'total sur la période')
    .replace(/,\s*Δ\s*\+(\d+)/g, ', soit $1 de plus')
    .replace(/,\s*Δ\s*\-(\d+)/g, ', soit $1 de moins')
    .replace(/Δ\s*\+(\d+)/g, 'soit $1 de plus')
    .replace(/Δ\s*\-(\d+)/g, 'soit $1 de moins')
    .replace(/Δ\s*(\d+)/g, 'écart de $1')
    .replace(/\s+/g, ' ')
    .trim();
  title = title
    .replace(/\btrajectoires parallèles\b/gi, 'historiques distincts au même rythme')
    .replace(/\(~?\d+\s*séances\)/gi, (m) => m.replace('~', 'environ ').replace('(', '(environ ').replace('environ environ', 'environ'));

  if (kind === 'disc_push_pull' || /^disc_th_pushPull_/.test(kind)) {
    if (!/haut du corps|stimulus|expose|travail en/i.test(body) && /reps/i.test(body)) {
      body = `${body} Cela décrit où va le volume du haut du corps, pas un objectif d’équilibre fixe.`;
    }
  }

  if (kind === 'disc_muscle_now' && /%/.test(body) && !/composition|décrit/i.test(body)) {
    body = `${body} Ce pourcentage dit où va le volume, pas quel groupe « devrait » mener.`;
  }

  title = title.replace(/\.$/, '').trim();
  body = body.trim();
  if (thin(body) || !title) return null;
  // Spec #24 L3 — ne pas tronquer au milieu d'un mot
  if (title.length > 110) {
    const cut = title.slice(0, 107);
    const sp = cut.lastIndexOf(' ');
    title = `${(sp > 60 ? cut.slice(0, sp) : cut).trim()}…`;
  }
  return { ...card, title, body, nature };
}

export function applyEditorialGate(cards, { voiceKey = '' } = {}) {
  const kept = [];
  const seen = new Set();
  (cards || []).forEach((card) => {
    if (!card?.title && !card?.body) return;
    if (dropReason(card, voiceKey)) return;
    const next = rewrite(card, voiceKey);
    if (!next) return;
    const key = factKey(next);
    if (key && seen.has(key)) return;
    if (key) seen.add(key);
    kept.push(next);
  });
  return kept;
}
