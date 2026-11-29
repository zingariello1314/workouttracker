import React from 'react';
import { INTERACTION_LEVEL_1_SEQUENCE } from './sequences';

/**
 * Composition Interaction niveau 1 — ancrée sur le corps (pas le viewport).
 *
 * Coordonnées normalisées 0–100 dans un viewBox 420×340 centré sur le body 280×300.
 * Traits SVG : de l'étiquette vers le point d'ancrage silhouette.
 */
const STAGE_W = 420;
const STAGE_H = 340;
const BODY = { x: 70, y: 20, w: 280, h: 300 };

/** Points d'ancrage relatifs au cadre body (tenants compte des marges transparentes). */
const ANCHORS = {
  head: { x: BODY.x + BODY.w * 0.42, y: BODY.y + BODY.h * 0.14 },
  'head-top': { x: BODY.x + BODY.w * 0.58, y: BODY.y + BODY.h * 0.1 },
  thorax: { x: BODY.x + BODY.w * 0.38, y: BODY.y + BODY.h * 0.42 },
  'thorax-high': { x: BODY.x + BODY.w * 0.62, y: BODY.y + BODY.h * 0.38 },
};

const LABEL_POS = {
  tristesse: { x: 8, y: 48, w: 130, align: 'left' },
  melancolie: { x: 282, y: 36, w: 130, align: 'right' },
  adrenaline: { x: 4, y: 148, w: 140, align: 'left' },
  violence: { x: 276, y: 132, w: 130, align: 'right' },
};

function lineEndpoints(em) {
  const label = LABEL_POS[em.id];
  const anchor = ANCHORS[em.anchor];
  if (!label || !anchor) return null;
  const labelEdgeX =
    label.align === 'left' ? label.x + label.w : label.x;
  const labelY = label.y + 14;
  return {
    x1: labelEdgeX,
    y1: labelY,
    x2: anchor.x,
    y2: anchor.y,
  };
}

export default function InteractionStage({
  bodyUrl,
  reveal = 0,
  personalCode = '•••',
  onCrash,
}) {
  const showBody = reveal >= 1;
  const showEmotions = reveal >= 2;
  const showCompat = reveal >= 3;

  return (
    <div className="interaction-container">
      <p className="interaction-title">{INTERACTION_LEVEL_1_SEQUENCE.title}</p>
      <p className="interaction-id">ID : {personalCode || '•••'}</p>

      <div
        className="interaction-stage cover-float"
        style={{ width: STAGE_W, maxWidth: '100%' }}
      >
        {showBody && (
          <img
            src={bodyUrl}
            alt=""
            className="body-container"
            style={{
              left: BODY.x,
              top: BODY.y,
              width: BODY.w,
              height: BODY.h,
            }}
          />
        )}

        {showEmotions && (
          <svg
            className="interaction-emotion-svg"
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            width="100%"
            height="100%"
            aria-hidden
          >
            {INTERACTION_LEVEL_1_SEQUENCE.emotions.map((em) => {
              const seg = lineEndpoints(em);
              if (!seg) return null;
              const stroke = em.color === 'red' ? '#ff3333' : '#00ff00';
              return (
                <line
                  key={`line-${em.id}`}
                  x1={seg.x1}
                  y1={seg.y1}
                  x2={seg.x2}
                  y2={seg.y2}
                  stroke={stroke}
                  strokeWidth="1.25"
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}
          </svg>
        )}

        {showEmotions &&
          INTERACTION_LEVEL_1_SEQUENCE.emotions.map((em) => {
            const pos = LABEL_POS[em.id];
            if (!pos) return null;
            const isRed = em.color === 'red';
            return (
              <button
                key={em.id}
                type="button"
                className={`emotion-label${isRed ? ' emotion-label--red' : ''}`}
                style={{
                  left: pos.x,
                  top: pos.y,
                  width: pos.w,
                  textAlign: pos.align,
                }}
                title="Indicateur fictionnel — non lié aux données Momentum"
              >
                {em.label}
              </button>
            );
          })}
      </div>

      {showCompat && (
        <div className="compatibility-block">
          <p className="interaction-desc">
            {INTERACTION_LEVEL_1_SEQUENCE.compatibilityLabel}
          </p>
          <p className="interaction-status">
            {INTERACTION_LEVEL_1_SEQUENCE.compatibilityStatus}
          </p>
          <button type="button" className="submit-btn" onClick={onCrash}>
            {INTERACTION_LEVEL_1_SEQUENCE.crashLabel}
          </button>
        </div>
      )}
    </div>
  );
}
