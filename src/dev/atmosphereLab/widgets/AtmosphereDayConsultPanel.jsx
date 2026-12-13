import React, { useMemo } from 'react';

/**
 * Consultation d’une journée — format widget (mission R018 §18).
 * Réutilise les infos Sport déjà présentes dans sportBundle / cell.intensity.
 * Aucun identifiant technique exposé dans l’UI normale.
 */
export default function AtmosphereDayConsultPanel({
  dateStr = null,
  cell = null,
  sportBundle = null,
  surface = 'glass',
  onClose = null
}) {
  const day = useMemo(() => {
    if (!dateStr || !sportBundle?.data) return null;
    const history = sportBundle.data.workoutHistory || sportBundle.data.history || [];
    const entry = history.find((h) => h?.date === dateStr || h?.dateStr === dateStr) || null;
    const gtgByDate = sportBundle.data.gtgByDate || sportBundle.data.gtgCompletions || {};
    const gtg = gtgByDate[dateStr] || null;
    const challenges = (sportBundle.data.challenges || sportBundle.challenges || []).filter(
      (c) => c?.date === dateStr || c?.lastProgressDate === dateStr
    );
    return { entry, gtg, challenges };
  }, [dateStr, sportBundle]);

  if (!dateStr) return null;

  const intensity = cell?.intensity || null;
  const label = new Date(`${dateStr}T12:00:00`).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const exercises = day?.entry?.exercises || day?.entry?.completedExercises || [];
  const sessionName = day?.entry?.programName || day?.entry?.name || intensity?.programName || null;
  const notes = day?.entry?.notes || day?.entry?.note || null;
  const xp = day?.entry?.xpAwarded ?? day?.entry?.xp ?? null;

  return (
    <aside
      className="atm-day-consult"
      data-surface={surface}
      data-testid="atm-day-consult"
      role="dialog"
      aria-label={`Détail du ${label}`}
    >
      <header className="atm-day-consult-head">
        <div>
          <strong>{label}</strong>
          <small>
            {cell?.kind === 'rest'
              ? 'Repos'
              : cell?.kind === 'empty'
                ? 'Sans séance'
                : intensity?.rampLevel
                  ? `Intensité ${intensity.rampLevel}/7`
                  : 'Journée'}
          </small>
        </div>
        {onClose ? (
          <button type="button" className="atm-chip" onClick={onClose}>
            Fermer
          </button>
        ) : null}
      </header>

      <section className="atm-day-consult-section">
        <h4>Résumé</h4>
        <ul className="atm-day-consult-stats">
          {sessionName ? <li>Séance · {sessionName}</li> : null}
          {intensity?.exercises != null ? <li>{intensity.exercises} exercices</li> : null}
          {intensity?.reps != null ? <li>{intensity.reps} répétitions</li> : null}
          {intensity?.sets != null ? <li>{intensity.sets} séries</li> : null}
          {intensity?.volumeKg != null ? <li>{Math.round(intensity.volumeKg)} kg soulevés</li> : null}
          {intensity?.steps != null ? <li>{intensity.steps} pas</li> : null}
          {xp != null ? <li>{xp} XP</li> : null}
          {!sessionName && !intensity?.reps && !intensity?.steps ? (
            <li>Aucune activité structurée</li>
          ) : null}
        </ul>
      </section>

      {exercises.length ? (
        <section className="atm-day-consult-section">
          <h4>Exercices</h4>
          <ul className="atm-day-consult-list">
            {exercises.slice(0, 24).map((ex, i) => (
              <li key={ex.id || ex.name || i}>
                <strong>{ex.name || ex.label || 'Exercice'}</strong>
                <small>
                  {ex.sets != null ? `${ex.sets} séries` : ''}
                  {ex.reps != null ? ` · ${ex.reps} reps` : ''}
                  {ex.weight != null ? ` · ${ex.weight} kg` : ''}
                </small>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {day?.challenges?.length ? (
        <section className="atm-day-consult-section">
          <h4>Défis</h4>
          <ul className="atm-day-consult-list">
            {day.challenges.map((c, i) => (
              <li key={c.id || c.title || i}>
                <strong>{c.title || c.name || 'Défi'}</strong>
                <small>
                  {c.progress != null && c.target != null ? `${c.progress}/${c.target}` : c.status || ''}
                </small>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {day?.gtg ? (
        <section className="atm-day-consult-section" data-kind="gtg">
          <h4>GTG</h4>
          <p className="atm-field-hint">Indépendant du renforcement — passages ≠ réalisations planifiées.</p>
          <ul className="atm-day-consult-list">
            {(day.gtg.exercises || day.gtg.items || [day.gtg]).map((ex, i) => (
              <li key={ex.id || ex.label || i}>
                <strong>{ex.label || ex.name || 'Passage'}</strong>
                <small>
                  {ex.doneSlots != null
                    ? `${ex.doneSlots}/${ex.plannedSlots ?? '—'} passages`
                    : ex.passes != null
                      ? `${ex.passes} passages`
                      : ''}
                  {ex.doneReps != null ? ` · ${ex.doneReps} reps` : ''}
                </small>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {notes ? (
        <section className="atm-day-consult-section">
          <h4>Notes</h4>
          <p>{String(notes)}</p>
        </section>
      ) : null}
    </aside>
  );
}
