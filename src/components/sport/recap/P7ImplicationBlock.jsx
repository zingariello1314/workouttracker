import { useState } from 'react';

/**
 * Couche P7 distincte du constat P6 — implication / orientation / projection.
 */
export default function P7ImplicationBlock({ p7 }) {
  const [open, setOpen] = useState(false);
  if (!p7?.visible || (!p7.implication && !p7.projection && !p7.advice)) return null;
  const claimLabel =
    p7.claimType === 'conditional_projection'
      ? 'Projection conditionnelle'
      : p7.claimType === 'sporting_implication'
        ? 'Implication sportive'
        : 'Lecture P7';
  return (
    <div
      className="mt-3 rounded-md border border-amber-500/25 bg-amber-500/5 px-2.5 py-2"
      data-p7-block="true"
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
          {p7.implication?.text ? <p>{p7.implication.text}</p> : null}
          {p7.advice?.text ? (
            <p className="text-amber-100/90">
              <span className="font-medium text-amber-200/80">Orientation — </span>
              {p7.advice.text}
            </p>
          ) : null}
          {p7.projection?.expectedValue != null ? (
            <p className="text-slate-400">
              Scénario ({p7.projection.uncertaintyStatus || 'conditionnel'}) : ≈
              {p7.projection.expectedValue} sur {p7.projection.horizonDays} j.
              {(p7.projection.assumptions || []).length
                ? ` · Hypothèses : ${(p7.projection.assumptions || [])
                    .map((a) => `${a.metric}=${a.operation}(${a.value})`)
                    .join(', ')}`
                : ''}
            </p>
          ) : null}
          {(p7.limits || []).length ? (
            <p className="text-[11px] text-slate-500">
              Limites : {(p7.limits || []).slice(0, 2).join(' · ')}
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
