import React, { useEffect, useMemo, useState } from 'react';
import RecapPeriodHighlightsPanel from '../RecapPeriodHighlightsPanel';
import RecapAnalyseDetails from './RecapAnalyseDetails';
import RecapAnalyseExportBar from '../RecapAnalyseExportBar';
import RecapCardInspectorModal from '../RecapCardInspectorModal';
import AnalysisVisualInsight from '../AnalysisVisualInsight';
import P7ImplicationBlock from '../P7ImplicationBlock';
import { useTranslation } from '../../../../utils/translations';
import { useWorkout } from '../../../../context/WorkoutContext';
import { buildRecapPeriodCalendarAnalytics } from '../../../../utils/sport/recapCalendarPeriodAnalytics';
import { segmentRecapProseValues } from '../../../../utils/sport/recapProseMarks';
import { analysisEditionKey } from '../../../../utils/sport/analysisEdition';
import { captureAnalyseCardsFromDom } from '../../../../utils/sport/analysisEngineDomCapture';
import { snapshotFingerprint } from '../../../../utils/sport/analysisEnvironmentDossier';
import { buildVisualInsightSpec } from '../../../../utils/sport/analysisVisualInsight';
import { runVisualInsightPipeline, resolveChartPointToSessionKey } from '../../../../utils/sport/visualInsightEngine';
import {
  loadAnalyticalMemory,
  saveAnalyticalMemory,
  resolveAnalyticalMemoryProfile,
  noteFeedback,
  noteExposure,
  EDITORIAL_FEEDBACK_KIND,
  EXPOSURE_KIND
} from '../../../../utils/sport/analyticalMemory';
import { useAuth } from '../../../../context/AuthContext';

const FAMILIES = {
  short: { id: 'a', cls: 'a' },
  medium: { id: 'p', cls: 'p' },
  long: { id: 'r', cls: 'r' }
};

const FAMILY_META = {
  a: { label: 'Activité', color: 'var(--d)' },
  p: { label: 'Progression', color: 'var(--a1)' },
  s: { label: 'Sommeil', color: 'var(--a2)' },
  r: { label: 'Rythme', color: 'var(--a3)' },
  m: { label: 'Répertoire', color: 'var(--a4)' },
  al: { label: 'Alerte', color: 'var(--a3)' }
};

/**
 * Mission 34 — dispositions réellement consultables dans l’UI.
 * Avant : seuls valid_reserved / demoted_priority → deepenings exclus du DOM
 * alors qu’ils figuraient dans accessibleReserve (faux « VIRTUALISE »).
 */
const CONSULTABLE_RESERVE_DISPOSITIONS = new Set([
  'valid_reserved',
  'demoted_priority',
  'deepening_of_collective',
  'deepening_accessible',
  'reserve',
  'demoted_partial_redundancy'
]);

function isConsultableReserve(item) {
  const d = String(item?.disposition || item?.p6Disposition || '');
  if (CONSULTABLE_RESERVE_DISPOSITIONS.has(d)) return true;
  // Legacy : pas de disposition ⇒ traité comme réserve valide si titre présent
  return !d && Boolean(String(item?.title || '').trim());
}

function asCard(item) {
  if (typeof item === 'object' && item) return item;
  return { body: String(item || '') };
}

function markValues(text) {
  const parts = segmentRecapProseValues(text);
  if (!parts.length) return null;
  return parts.map((part, index) =>
    part.mark ? (
      <em key={index} className="v">
        {part.text}
      </em>
    ) : (
      part.text
    )
  );
}

/** Badge depuis le kind — le blob texte est un filet de secours (évite GTG → Sommeil via « récup »). */
function motifClass(card, fallback) {
  const kind = String(card.kind || '').toLowerCase();
  if (kind.includes('sleep') || kind.includes('sommeil')) return 's';
  if (kind.includes('gtg')) return 'a';
  if (
    kind.includes('repertoire') ||
    kind.includes('emergence') ||
    kind.includes('span_new') ||
    kind.includes('first_exercise')
  ) {
    return 'm';
  }
  if (
    kind.includes('ms_return') ||
    kind.includes('ms_pr') ||
    kind.includes('progress') ||
    kind.includes('journey_pr') ||
    kind.includes('journey_progress')
  ) {
    return 'p';
  }
  if (
    kind.includes('rhythm') ||
    kind.includes('regular') ||
    kind.includes('continuity') ||
    kind.includes('freq') ||
    kind.includes('p7_adaptive_regularity')
  ) {
    return 'r';
  }
  if (
    kind.includes('p7_practice_projection') ||
    kind.includes('p7_program_frequency') ||
    kind.includes('projection')
  ) {
    return 'p';
  }
  if (kind.includes('p7_recovery') || kind.includes('recovery_context')) {
    return 'r';
  }
  if (kind.includes('pending') || kind.includes('absence') || kind.includes('alert')) return 'al';
  if (
    kind.includes('ms_cumul') ||
    kind.includes('ms_sessions') ||
    kind.includes('volume') ||
    kind.includes('density') ||
    kind.includes('peak')
  ) {
    return 'a';
  }

  const blob = `${card.title || ''} ${card.body || card.text || ''}`.toLowerCase();
  if (/sommeil|sleep|\bnuit\b/.test(blob)) return 's';
  if (/rythme|cadence|fréquence|frequence/.test(blob)) return 'r';
  if (/répertoire|repertoire|variété|variete/.test(blob)) return 'm';
  if (/progress|hausse|baisse| vs /.test(blob)) return 'p';
  // « manquerait » (hypothèse d’équilibre) ≠ alerte — éviter le faux positif.
  if (/\balerte\b|\battention\b|\bincomplet/.test(blob) || /\bmanque de\b|\bil manque\b/.test(blob)) {
    return 'al';
  }
  return fallback;
}

function leadFigure(card) {
  const src = String(card.title || card.body || card.text || '').trim();
  const match = src.match(/(-?\d[\d\s.,]*\s*%(?:\s*(?:→|->|vs)\s*-?\d[\d\s.,]*\s*%?)?|\d+\s*(?:→|->)\s*\d+|\d[\d\s.,]*\s+vs\s+\d[\d\s.,]*)/i);
  if (!match) return null;
  const figure = match[1].trim();
  return figure.length >= 2 && figure.length <= 22 ? figure : null;
}

const LONG_BODY_CHARS = 420;

function splitBodyForReading(body, { leadThesis = null } = {}) {
  const text = String(body || '').trim();
  const lead = String(leadThesis || '').trim();
  // L1 prioritaire : éviter de répéter les mêmes chiffres dans le résumé et le reste.
  if (lead && text.startsWith(lead)) {
    const rest = text.slice(lead.length).trim();
    return {
      summary: lead,
      rest,
      long: rest.length > 40
    };
  }
  if (lead && text.includes(lead) && text.length > lead.length + 80) {
    const rest = text.replace(lead, '').replace(/\s{2,}/g, ' ').trim();
    return { summary: lead, rest, long: rest.length > 40 };
  }
  if (text.length <= LONG_BODY_CHARS) {
    return { summary: text, rest: '', long: false };
  }
  const cut = text.slice(0, LONG_BODY_CHARS);
  const lastStop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('。'), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  const at = lastStop > 120 ? lastStop + 1 : LONG_BODY_CHARS;
  return {
    summary: text.slice(0, at).trim(),
    rest: text.slice(at).trim(),
    long: true
  };
}

function whyThisAnalysis(card) {
  const m = card?.metrics || {};
  const bits = [];
  if (m.composedEvidence?.continuity?.kind === 'isolated_outlier' || m.trajectoryPrimaryStory === 'outlier_driven') {
    bits.push('Une séance sort du plateau observé, sans baisse répétée.');
  }
  if (m.visualKind === 'relative_concentration' || m.moveShareOfParentWindow != null) {
    bits.push('Deux parts avec des dénominateurs différents mettent en évidence une surreprésentation.');
  }
  if (m.freqEffect != null && m.contentEffect != null) {
    bits.push('Le volume total se décompose en effet fréquence et effet contenu.');
  }
  if (m.thinSample) {
    bits.push('L’effectif de la fenêtre courte reste faible : lecture indicative.');
  }
  if (m.comparisonWindows === 'prev30_vs_recent30') {
    bits.push('La comparaison porte sur deux blocs de 30 jours, pas seulement sur « aujourd’hui ».');
  }
  if (!bits.length && card?.evidence) {
    bits.push(`Preuve affichée : ${card.evidence}`);
  }
  if (!bits.length) return null;
  return bits.join(' ');
}

const EDITORIAL_FEEDBACK_OPTIONS = [
  { kind: EDITORIAL_FEEDBACK_KIND.INTERESTING, label: 'Intéressante' },
  { kind: EDITORIAL_FEEDBACK_KIND.ALREADY_SEEN, label: 'Déjà vue' },
  { kind: EDITORIAL_FEEDBACK_KIND.NOT_DEEP_ENOUGH, label: 'Pas assez approfondie' },
  { kind: EDITORIAL_FEEDBACK_KIND.NOT_USEFUL, label: 'Peu utile' },
  { kind: EDITORIAL_FEEDBACK_KIND.REPORT_ERROR, label: 'Signaler une erreur' }
];

function AnalysisCardBody({ card, profileId = null }) {
  const [open, setOpen] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);
  const [feedbackSaved, setFeedbackSaved] = useState(null);
  const [proofNav, setProofNav] = useState(null);
  const lead = card.metrics?.leadThesis || card.metrics?.readingLevels?.L1_immediate || null;
  const parts = splitBodyForReading(card.body || card.text, { leadThesis: lead });
  const vie = useMemo(() => runVisualInsightPipeline(card), [card]);
  const visual =
    (vie.render?.render && vie.spec) ||
    card.metrics?.visualInsight ||
    buildVisualInsightSpec(card);
  const why = whyThisAnalysis(card);
  const relationNote = (card.metrics?.discoveryRelations || [])
    .map((r) => r.editorial || r.note)
    .filter(Boolean)[0];
  const conclusionId =
    card.id || card.metrics?.conclusionKey || card.phenomenonId || card.kind || null;

  const persistEditorialFeedback = (kind) => {
    const profile = resolveAnalyticalMemoryProfile(profileId);
    const memory = loadAnalyticalMemory(profile);
    const next = noteFeedback(memory, {
      conclusionId,
      kind,
      at: new Date().toISOString(),
      note: ''
    });
    saveAnalyticalMemory(next);
    setFeedbackSaved(kind);
  };

  const onExpand = () => {
    setOpen(true);
    const profile = resolveAnalyticalMemoryProfile(profileId);
    const memory = loadAnalyticalMemory(profile);
    const noted = noteExposure(memory, {
      kind: EXPOSURE_KIND.EXPANDED,
      conclusionId,
      editionKey: analysisEditionKey(),
      at: new Date().toISOString()
    });
    if (noted.written) saveAnalyticalMemory(noted.memory);
  };

  const onProofClick = (point) => {
    const nav = resolveChartPointToSessionKey(point, visual);
    setProofNav(nav);
    if (nav?.sessionDay && typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('momentum:navigate-session-proof', { detail: nav })
      );
    }
  };

  return (
    <>
      {parts.summary ? (
        <p className="whitespace-pre-line">{markValues(parts.summary)}</p>
      ) : null}
      {relationNote ? (
        <p className="mt-1 text-[12px] text-slate-400" data-analyse-relation="true">
          {relationNote}
        </p>
      ) : null}
      {visual ? (
        <AnalysisVisualInsight spec={visual} onPointSelect={onProofClick} />
      ) : null}
      {proofNav ? (
        <p className="mt-1 text-[11px] text-slate-500" data-analyse-proof-nav="true">
          Preuve : séance {proofNav.sessionDay}
          {proofNav.exerciseId ? ` · exercice ${proofNav.exerciseId}` : ''}
        </p>
      ) : null}
      {parts.long && parts.rest ? (
        <div className="mt-2">
          {!open ? (
            <button
              type="button"
              className="meta text-left underline-offset-2 hover:underline"
              onClick={onExpand}
              data-analyse-expand="true"
            >
              Lire le raisonnement complet
            </button>
          ) : (
            <>
              <p className="whitespace-pre-line">{markValues(parts.rest)}</p>
              <button
                type="button"
                className="meta mt-1 text-left underline-offset-2 hover:underline"
                onClick={() => setOpen(false)}
              >
                Réduire
              </button>
            </>
          )}
        </div>
      ) : null}
      {why ? (
        <div className="mt-2">
          <button
            type="button"
            className="meta text-left underline-offset-2 hover:underline"
            onClick={() => setWhyOpen((v) => !v)}
            data-analyse-why="true"
          >
            {whyOpen ? 'Masquer' : 'Pourquoi cette analyse ?'}
          </button>
          {whyOpen ? <p className="mt-1 text-[12px] text-slate-400">{why}</p> : null}
        </div>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-1" data-analyse-editorial-feedback="true">
        {EDITORIAL_FEEDBACK_OPTIONS.map((opt) => (
          <button
            key={opt.kind}
            type="button"
            className="meta rounded border border-white/10 px-1.5 py-0.5 text-[11px] hover:bg-white/5"
            data-feedback-kind={opt.kind}
            onClick={() => persistEditorialFeedback(opt.kind)}
          >
            {feedbackSaved === opt.kind ? `✓ ${opt.label}` : opt.label}
          </button>
        ))}
      </div>
      <P7ImplicationBlock
        p7={card?.metrics?.p7}
        arbitration={card?.metrics?.p7Arbitration || null}
      />
    </>
  );
}

export default function RecapAnalyseView({
  assessment,
  synthesisCoach,
  profileQuestionnaireRaw,
  enrichment,
  programCoachAnalysis,
  activeProgram,
  period = '30d',
  garminData = null,
  periodWindow = null,
  recapState = null,
  isAdmin = false,
  /** F7.0c — true tant que les cartes d’analyse finales ne sont pas publiées. */
  analysisLoading = false,
  analysisStatus = null
}) {
  const t = useTranslation();
  const { getCurrentData, data, getExerciseNameById } = useWorkout();
  const { currentUser } = useAuth() || {};
  const profileId = currentUser?.id || null;
  const [family, setFamily] = useState('all');
  const [detailsOn, setDetailsOn] = useState(false);
  const [inspectCard, setInspectCard] = useState(null);
  const [periodAnalytics, setPeriodAnalytics] = useState(null);
  const canInspect = import.meta.env.DEV || isAdmin;
  // F7.0e : dates = fenêtre demandée (periodWindow), jamais enrichment d’une autre période.
  const resolvedWindow = periodWindow || null;
  const pub = assessment?.insightsPublication || null;
  const publicationMatchesPeriod =
    pub?.status === 'ready' &&
    (pub.period == null || String(pub.period) === String(period)) &&
    (!resolvedWindow?.start ||
      !pub.windowStart ||
      String(pub.windowStart) === String(resolvedWindow.start)) &&
    (!resolvedWindow?.end ||
      !pub.windowEnd ||
      String(pub.windowEnd) === String(resolvedWindow.end));
  const publicationReady = Boolean(publicationMatchesPeriod);
  const legacyReady =
    pub == null &&
    !analysisLoading &&
    analysisStatus !== 'loading' &&
    Boolean(assessment);
  // Jamais de cartes d’une autre période : « refreshing » sans publication alignée = écran vide/loader.
  const showInsightCards = publicationReady || legacyReady;
  // Ne jamais afficher des analytics dont la fenêtre ≠ période sélectionnée.
  const coherentAnalytics =
    periodAnalytics &&
    resolvedWindow?.start &&
    resolvedWindow?.end &&
    periodAnalytics.window?.start === resolvedWindow.start &&
    periodAnalytics.window?.end === resolvedWindow.end
      ? periodAnalytics
      : null;

  useEffect(() => {
    // Invalider immédiatement l’ancien header (évite libellé 2y + dates 30j).
    setPeriodAnalytics(null);
    setDetailsOn(false);
    if (!resolvedWindow?.start || !resolvedWindow?.end) {
      return undefined;
    }
    // F7.0f : pendant le loading insights, dates via periodWindow uniquement —
    // pas d’agrégation calendaire sync (source de saccades au changement de période).
    if (analysisLoading || analysisStatus === 'loading') {
      return undefined;
    }
    const snap = getCurrentData();
    const base = {
      workoutData: snap,
      garminData,
      periodWindow: resolvedWindow,
      period,
      getExerciseNameById,
      recapState
    };
    let cancelled = false;
    const runHeader = () => {
      if (cancelled) return;
      setPeriodAnalytics(buildRecapPeriodCalendarAnalytics({ ...base, phase: 'header' }));
    };
    const runFull = () => {
      if (cancelled) return;
      setPeriodAnalytics(buildRecapPeriodCalendarAnalytics({ ...base, phase: 'full' }));
      setDetailsOn(true);
    };
    const headerHandle = window.requestIdleCallback
      ? window.requestIdleCallback(runHeader, { timeout: 400 })
      : window.setTimeout(runHeader, 0);
    const fullHandle = window.requestIdleCallback
      ? window.requestIdleCallback(runFull, { timeout: 1600 })
      : window.setTimeout(runFull, 200);
    return () => {
      cancelled = true;
      if (window.requestIdleCallback) {
        window.cancelIdleCallback(headerHandle);
        window.cancelIdleCallback(fullHandle);
      } else {
        window.clearTimeout(headerHandle);
        window.clearTimeout(fullHandle);
      }
    };
  }, [
    data,
    getCurrentData,
    garminData,
    resolvedWindow?.start,
    resolvedWindow?.end,
    period,
    getExerciseNameById,
    recapState,
    analysisLoading,
    analysisStatus
  ]);

  const groups = useMemo(
    () => [
      { key: 'short', title: t('recap.assessment.horizonShort'), items: assessment?.insights?.shortTerm || [] },
      { key: 'medium', title: t('recap.assessment.horizonMedium'), items: assessment?.insights?.mediumTerm || [] },
      { key: 'long', title: t('recap.assessment.horizonLong'), items: assessment?.insights?.longTerm || [] }
    ],
    [assessment?.insights, t]
  );
  const cards = showInsightCards
    ? groups.flatMap((group) =>
        group.items.map((item, index) => {
          const base = asCard(item);
          const cls = motifClass(base, FAMILIES[group.key].cls);
          return {
            ...base,
            key: `${group.key}-${index}`,
            family: cls,
            cls,
            badge: FAMILY_META[cls]?.label || group.title
          };
        })
      )
    : [];
  const phenomenonKey = (item) => {
    const kind = String(item?.kind || '');
    const exerciseId = String(item?.exerciseId || item?.metrics?.exerciseId || '');
    const factId = String(item?.factId || item?.metrics?.factId || '');
    if (kind && (exerciseId || factId)) return `${kind}|${exerciseId}|${factId}`;
    const id = String(item?.id || '');
    if (id && !id.startsWith('relation.reading')) return id;
    return '';
  };
  const shownTitles = new Set(cards.map((card) => String(card.title || '').trim().toLowerCase()));
  const shownPhenomena = new Set(cards.map(phenomenonKey).filter(Boolean));
  const shownIds = new Set(cards.map((c) => c.id).filter(Boolean));
  const reserveSeen = new Set();
  const reserveCards = (assessment?.insights?.accessibleReserve || []).flatMap((item) => {
    if (!isConsultableReserve(item)) return [];
    const title = String(item.title || '').trim();
    if (!title) return [];
    if (item.id && shownIds.has(item.id)) return [];
    const key = phenomenonKey(item);
    const reserveExId = String(item?.exerciseId || item?.metrics?.exerciseId || '');
    // Mission 35 — ne pas supprimer un homonyme distinct (ex:505 vs ex:106) sur le seul titre.
    if (shownTitles.has(title.toLowerCase())) {
      const titleCollisionSameExercise = cards.some((card) => {
        if (String(card.title || '').trim().toLowerCase() !== title.toLowerCase()) return false;
        const cardEx = String(card?.exerciseId || card?.metrics?.exerciseId || '');
        if (reserveExId && cardEx) return reserveExId === cardEx;
        // Sans identité d’exercice : conserver la dédup titre historique.
        return !reserveExId;
      });
      if (titleCollisionSameExercise) return [];
    }
    // Ne dédupliquer par phénomène que les non-approfondissements :
    // un deepening distinct doit rester accessible même si le parent est déjà prioritaire.
    const isDeepening =
      item.disposition === 'deepening_of_collective' ||
      item.disposition === 'deepening_accessible' ||
      item.p6Disposition === 'deepening_of_collective';
    if (!isDeepening && key && (shownPhenomena.has(key) || reserveSeen.has(key))) return [];
    if (key) reserveSeen.add(key);
    const cls = motifClass(item, 'k');
    const badge = isDeepening
      ? 'Approfondissement'
      : FAMILY_META[cls]?.label || 'Autre découverte';
    return [
      {
        ...item,
        family: FAMILY_META[cls] ? cls : item.family || 'k',
        cls,
        badge,
        dataRole: isDeepening ? 'deepening' : 'reserve'
      }
    ];
  });
  const consultableTotal = cards.length + reserveCards.length;
  const packReserveTotal = (assessment?.insights?.accessibleReserve || []).length;
  const familyCounts = [...cards, ...reserveCards].reduce((acc, card) => {
    if (!card.family || !FAMILY_META[card.family]) return acc;
    acc[card.family] = (acc[card.family] || 0) + 1;
    return acc;
  }, {});
  const visible = family === 'all' ? cards : cards.filter((card) => card.family === family);
  const visibleReserve = family === 'all' ? [] : reserveCards.filter((card) => card.family === family);
  const waitingInsights = analysisLoading || analysisStatus === 'loading' || !showInsightCards;

  return (
    <div
      className="rb-analyse"
      data-analyse-period={period}
      data-analyse-window-start={resolvedWindow?.start || ''}
      data-analyse-window-end={resolvedWindow?.end || ''}
      data-analyse-waiting={waitingInsights ? 'true' : 'false'}
      data-analyse-publication-ready={showInsightCards ? 'true' : 'false'}
      data-analyse-filter={family}
      data-analyse-consultable-count={waitingInsights ? '' : String(consultableTotal)}
      data-analyse-pack-reserve-count={waitingInsights ? '' : String(packReserveTotal)}
      data-analysis-edition={assessment?.analysisEdition || assessment?.insightsPublication?.analysisEdition || ''}
    >
      <RecapPeriodHighlightsPanel
        part="head"
        period={period}
        periodWindow={resolvedWindow}
        garminData={garminData}
        recapState={recapState}
        analytics={coherentAnalytics}
      />

      <RecapAnalyseExportBar
        period={period}
        periodWindow={resolvedWindow}
        isAdmin={isAdmin}
        captureDom={() =>
          captureAnalyseCardsFromDom({
            period,
            dataSignature: snapshotFingerprint(getCurrentData?.() || data),
            engineEdition: analysisEditionKey()
          })
        }
      />

      <div className="dist" role="tablist">
        <button
          type="button"
          className={family === 'all' ? 'on all' : 'all'}
          onClick={() => setFamily('all')}
          data-analyse-counter="toutes"
          data-analyse-counter-value={waitingInsights ? '' : String(consultableTotal)}
          title={
            waitingInsights
              ? undefined
              : t(
                  'recap.analyse.filterAllHint',
                  'Conclusions consultables sur cet écran (priorités + compléments montés)'
                )
          }
        >
          {t('recap.analyse.filterAll', 'Toutes')} <b>{waitingInsights ? '…' : consultableTotal}</b>
        </button>
        {Object.entries(FAMILY_META).map(([id, meta]) =>
          familyCounts[id] ? (
            <button
              key={id}
              type="button"
              className={family === id ? 'on' : ''}
              style={{ '--a': meta.color }}
              onClick={() => setFamily(id)}
            >
              {meta.label} <b>{familyCounts[id]}</b>
            </button>
          ) : null
        )}
      </div>

      {waitingInsights ? (
        <p className="emp" role="status" aria-live="polite">
          {t('recap.analyse.loadingInsights', 'Préparation des analyses…')}
        </p>
      ) : visible.length === 0 ? (
        <p className="emp">{t('recap.analyse.emptyWindow', 'Pas assez de signal fiable sur cette fenêtre.')}</p>
      ) : (
        <div className="igrid">
          {visible.map((card) => (
            <article
              key={card.key}
              className={`k ${motifClass(card, card.cls)}`}
              data-analyse-card="true"
              data-testid={`analysis-card-${card.id || card.key || 'priority'}`}
              data-role="priority"
              data-card-id={card.id || card.key}
              data-title={card.title || ''}
              data-kind={card.kind || ''}
              data-phenomenon-id={card.phenomenonId || ''}
              data-publication-id={card.publicationId || ''}
              data-has-claim={card.claim ? 'true' : 'false'}
            >
              <header>
                <b>{card.badge}</b>
                {canInspect ? (
                  <button
                    type="button"
                    className="meta"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      setInspectCard(card);
                    }}
                    data-analyse-inspect="true"
                    data-testid={`analysis-inspection-open-${card.id || card.key || 'card'}`}
                  >
                    Inspecter
                  </button>
                ) : null}
              </header>
              {leadFigure(card) ? <div className="n">{leadFigure(card)}</div> : null}
              {card.title ? <h4>{markValues(card.title)}</h4> : null}
              <AnalysisCardBody card={card} profileId={profileId} />
              {card.evidence ? (
                <div className="meta whitespace-pre-line leading-snug">{markValues(card.evidence)}</div>
              ) : null}
              {card.confidence ? <div className="meta">{card.confidence}</div> : null}
            </article>
          ))}
          {visibleReserve.map((item) => (
            <article
              key={item.id || item.title}
              className={`k ${item.cls || ''}`}
              data-analyse-card="accessible"
              data-testid={`analysis-card-reserve-${item.id || item.key || 'card'}`}
              data-role={item.dataRole || 'reserve'}
              data-card-id={item.id || ''}
              data-title={item.title || ''}
              data-kind={item.kind || ''}
              data-phenomenon-id={item.phenomenonId || ''}
              data-publication-id={item.publicationId || ''}
              data-has-claim={item.claim ? 'true' : 'false'}
            >
              <header>
                <b>{item.badge}</b>
                {canInspect ? (
                  <button
                    type="button"
                    className="meta"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      setInspectCard(item);
                    }}
                    data-analyse-inspect="true"
                    data-testid={`analysis-inspection-open-${item.id || item.key || 'reserve'}`}
                  >
                    Inspecter
                  </button>
                ) : null}
              </header>
              <h4>{item.title}</h4>
              <AnalysisCardBody card={item} profileId={profileId} />
              {item.evidence ? <div className="meta">{item.evidence}</div> : null}
            </article>
          ))}
        </div>
      )}

      {!waitingInsights && family === 'all' && reserveCards.length ? (
        <section data-analyse-section="reserve">
          <p className="emp">
            <strong>À retenir :</strong> {visible.length} découverte{visible.length > 1 ? 's' : ''} mise
            {visible.length > 1 ? 's' : ''} en avant.
            {' '}
            <strong>Explorer toutes les analyses :</strong> {visible.length + reserveCards.length} conclusions
            admissibles au total ({reserveCards.length} complémentaires distinctes — exactes et distinctes, pas
            toutes prioritaires).
          </p>
          <div className="igrid">
            {reserveCards.map((item) => (
              <article
                key={item.id || item.title}
                className={`k ${item.cls || ''}`}
                data-analyse-card="accessible"
                data-testid={`analysis-card-reserve-${item.id || item.key || 'card'}`}
                data-role={item.dataRole || 'reserve'}
                data-card-id={item.id || ''}
                data-title={item.title || ''}
                data-kind={item.kind || ''}
                data-phenomenon-id={item.phenomenonId || ''}
                data-publication-id={item.publicationId || ''}
                data-has-claim={item.claim ? 'true' : 'false'}
              >
                <header>
                  <b>{item.badge}</b>
                  {canInspect ? (
                    <button
                      type="button"
                      className="meta"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setInspectCard(item);
                      }}
                      data-analyse-inspect="true"
                      data-testid={`analysis-inspection-open-${item.id || item.key || 'reserve'}`}
                    >
                      Inspecter
                    </button>
                  ) : null}
                </header>
                <h4>{item.title}</h4>
                <AnalysisCardBody card={item} profileId={profileId} />
                {item.evidence ? <div className="meta">{item.evidence}</div> : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {canInspect && inspectCard ? (
        <RecapCardInspectorModal
          card={inspectCard}
          onClose={() => setInspectCard(null)}
          edition={analysisEditionKey()}
          fingerprint={snapshotFingerprint(getCurrentData?.() || data)}
          packId={
            assessment?.insightsPublication?.packId ||
            `${period}:${resolvedWindow?.start || ''}:${resolvedWindow?.end || ''}`
          }
        />
      ) : null}

      {detailsOn && !waitingInsights ? (
        <RecapAnalyseDetails
          assessment={assessment}
          synthesisCoach={synthesisCoach}
          profileQuestionnaireRaw={profileQuestionnaireRaw}
          enrichment={enrichment}
          programCoachAnalysis={programCoachAnalysis}
          activeProgram={activeProgram}
          period={period}
          garminData={garminData}
          isAdmin={isAdmin}
        />
      ) : null}

      {coherentAnalytics?.phase === 'full' ? (
        <RecapPeriodHighlightsPanel
          part="tail"
          period={period}
          periodWindow={resolvedWindow}
          garminData={garminData}
          recapState={recapState}
          analytics={coherentAnalytics}
        />
      ) : null}
    </div>
  );
}
