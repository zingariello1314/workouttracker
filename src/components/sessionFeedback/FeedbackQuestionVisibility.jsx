import React, { useEffect, useRef } from 'react';

/**
 * Observe la visibilité effective d’une question (IntersectionObserver).
 * Ne mesure pas l’attention réelle — seulement une opportunité observable.
 *
 * Exposition si : élément intersecte le viewport, document visible,
 * et (optionnel) section non repliée.
 */
export default function FeedbackQuestionVisibility({
  questionId,
  enabled = true,
  sectionOpen = true,
  onExposed,
  children,
  className = ''
}) {
  const ref = useRef(null);
  const reportedRef = useRef(false);

  useEffect(() => {
    reportedRef.current = false;
  }, [questionId]);

  useEffect(() => {
    if (!enabled || !sectionOpen || !questionId || typeof onExposed !== 'function') return;
    const el = ref.current;
    if (!el) return;

    const report = () => {
      if (reportedRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      reportedRef.current = true;
      onExposed(questionId);
    };

    if (typeof IntersectionObserver === 'undefined') {
      // Environnements de test / anciens navigateurs : montage en section ouverte ≠ attention,
      // mais constitue une opportunité de présentation si le document est visible.
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
        report();
      }
      return undefined;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > 0) {
            report();
            obs.disconnect();
            break;
          }
        }
      },
      { threshold: 0.15, root: null, rootMargin: '0px' }
    );
    obs.observe(el);

    const onVis = () => {
      // Si déjà intersectant au retour de visibilité — IO renverra ; sinon no-op.
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      obs.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [questionId, enabled, sectionOpen, onExposed]);

  return (
    <div ref={ref} className={className} data-feedback-question={questionId}>
      {children}
    </div>
  );
}
