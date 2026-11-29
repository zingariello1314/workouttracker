import { useState } from 'react';

/**
 * Couche P7 distincte du constat P6 — implication / orientation / scénario / limites.
 */
export default function P7ImplicationBlock({ p7, arbitration = null }) {
  const [open, setOpen] = useState(false);
  if (!p7?.visible || (!p7.implication && !p7.projection && !p7.advice)) return null;
  const claimLabel =
    p7.claimType === 'conditional_projection'
      ? 'Projection / scénario'
      : p7.claimType === 'sporting_implication'
        ? 'Implication sportive'
        : 'Lecture P7';
  const arb = arbitration || p7.arbitration || null;
  const scenarios = p7.projection?.scenarios || null;
  const dims = p7.dimensions || null;
  const intents = p7.editorialIntents || null;

  return (
    <div
      className="mt-3 rounded-md border border-amber-500/25 bg-amber-500/5 px-2.5 py-2"
      data-p7-block="true"
      data-p7-recovery={p7.recoveryKind || ''}
      data-p7-claim={p7.claimType || ''}
      data-p7-behavioral={p7.pathTag || ''}
      data-p7-path={p7.pathTag || ''}
    >
      <button
        type="button"
        className="meta flex w-full items-center justify-between text-left text-amber-200/90"
        onClick={() => setOpen((v) => !v)}
        data-p7-toggle="true"
      >
        <span>{claimLabel}</span>
        <span className="opacity-70">{open ? '−' : '+'}</span>
      </button>
      {open ? (
        <div className="mt-1.5 space-y-1.5 text-[12px] leading-snug text-slate-300">
          {p7.implication?.text ? (
            <p data-p7-implication="true">{p7.implication.text}</p>
          ) : null}
          {p7.advice?.text && p7.advicePublished !== false ? (
            <p className="text-amber-100/90" data-p7-advice="true">
              <span className="font-medium text-amber-200/80">Orientation — </span>
              {p7.advice.text}
            </p>
          ) : null}
          {p7.adviceSuppressedByArbitration ? (
            <p className="text-[11px] text-slate-500" data-p7-advice-suppressed="true">
              Orientation masquée par l’arbitrage multi-conseils (même constat déjà couvert).
            </p>
          ) : null}
          {scenarios?.length ? (
            <ul className="list-inside list-disc text-slate-400" data-p7-scenarios="true">
              {scenarios.map((s) => (
                <li key={s.id || s.label}>
                  {s.label} → ≈{s.expectedValue}
                  {s.condition ? ` (${s.condition})` : ''}
                </li>
              ))}
            </ul>
          ) : null}
          {p7.projection?.expectedValue != null && !scenarios?.length ? (
            <p className="text-slate-400" data-p7-projection="true">
              Scénario ({p7.projection.uncertaintyStatus || 'conditionnel'}) : ≈
              {p7.projection.expectedValue} sur {p7.projection.horizonDays} j.
              {(p7.projection.assumptions || []).length
                ? ` · Hypothèses : ${(p7.projection.assumptions || [])
                    .map((a) => `${a.metric}=${a.operation}(${a.value})`)
                    .join(', ')}`
                : ''}
            </p>
          ) : null}
          {(p7.layers?.conditions || p7.advice?.conditions || []).length ? (
            <p className="text-[11px] text-slate-500" data-p7-conditions="true">
              Conditions : {(p7.layers?.conditions || p7.advice?.conditions || [])
                .slice(0, 3)
                .join(' · ')}
            </p>
          ) : null}
          {dims ? (
            <p className="text-[11px] text-slate-500" data-p7-dimensions="true">
              Dimensions — singularité {dims.singularity?.level || '?'} · persistance{' '}
              {dims.persistence?.level || '?'} · conséquence {dims.consequence?.level || '?'} ·
              reprise {dims.resumeDifficulty?.level || '?'} · intervention{' '}
              {dims.interventionRelevance?.level || '?'} · confiance constat{' '}
              {dims.confidenceInFinding?.level || '?'} / explication{' '}
              {dims.confidenceInExplanation?.level || '?'}
            </p>
          ) : null}
          {intents?.length ? (
            <p className="text-[11px] text-slate-500" data-p7-intents="true">
              Intentions : {intents.slice(0, 4).join(' · ')}
            </p>
          ) : null}
          {(p7.limits || []).length ? (
            <p className="text-[11px] text-slate-500" data-p7-limits="true">
              Limites : {(p7.limits || []).slice(0, 2).join(' · ')}
            </p>
          ) : null}
          {arb?.note ? (
            <p className="text-[11px] text-slate-500" data-p7-arbitration="true">
              Arbitrage : {arb.note}
            </p>
          ) : null}
          {arb?.obsolete?.length ? (
            <p className="text-[11px] text-slate-500" data-p7-obsolete="true">
              Conseils déclassés : {arb.obsolete.length} (reprise ou contrainte documentée).
            </p>
          ) : null}
        </div>
      ) : (
        <p className="mt-1 line-clamp-2 text-[12px] text-slate-400">
          {p7.implication?.text || p7.advice?.text || 'Scénario conditionnel disponible'}
        </p>
      )}
    </div>
  );
}
