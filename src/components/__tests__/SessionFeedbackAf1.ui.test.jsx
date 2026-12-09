import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import SessionFeedback from '../SessionFeedback.jsx';

vi.mock('../../utils/translations', () => ({
  useTranslation: () => (key, fallback) => fallback || key
}));

const session = {
  date: '2026-12-09',
  exercises: [
    { id: 'pullups', name: 'Tractions', reps: 20 },
    { id: 'dips', name: 'Dips', reps: 24 }
  ],
  totalReps: 44,
  sportContext: {
    dateStr: '2026-12-09',
    sessionTitle: 'Haut du corps',
    recordedExerciseCount: 2,
    totalReps: 44,
    hasRecordedWork: true,
    durationKind: 'unknown',
    reliability: { plan: 'unknown', volume: 'known', duration: 'unknown' }
  }
};

describe('SessionFeedback AF1 UI parcours', () => {
  it('expose exécution + note personnelle et sauve un patch indépendant', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <SessionFeedback isOpen onClose={vi.fn()} onSave={onSave} sessionData={session} />
    );

    expect(screen.getByText(/qualité d’exécution/i)).toBeTruthy();
    expect(screen.getByText(/quelle note attribues-tu/i)).toBeTruthy();

    // Note d'exécution 9 — premier scale d'exécution
    const execPrompt = screen.getByText(/qualité d’exécution/i).closest('div.space-y-2');
    fireEvent.click(within(execPrompt).getByRole('button', { name: '9' }));

    // Note personnelle 6
    const personalPrompt = screen.getByText(/quelle note attribues-tu/i).closest('div.space-y-2');
    fireEvent.click(within(personalPrompt).getByRole('button', { name: '6' }));

    fireEvent.click(screen.getByRole('button', { name: 'Ajouter des détails' }));
    expect(screen.getByText('Exécution technique')).toBeTruthy();
    expect(screen.getByText('Concentration et état mental')).toBeTruthy();
    expect(screen.getByText('Évaluer certains exercices')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(onSave).toHaveBeenCalled();
    const payload = onSave.mock.calls[0][0];
    expect(payload.catalogDraft.execution_quality).toEqual({ state: 'answered', value: 9 });
    expect(payload.catalogDraft.personal_rating).toEqual({ state: 'answered', value: 6 });
    expect(payload.catalogDraft.execution_quality.value).not.toBe(
      payload.catalogDraft.personal_rating.value
    );
  });

  it('permet d’évaluer un seul exercice sans toucher aux autres', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <SessionFeedback isOpen onClose={vi.fn()} onSave={onSave} sessionData={session} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter des détails' }));
    fireEvent.click(screen.getByText('Évaluer certains exercices'));
    fireEvent.click(screen.getByRole('button', { name: 'Tractions' }));

    const heading = screen.getByText((content, el) =>
      el?.tagName === 'P' && content === 'Tractions'
    );
    const panel = heading.closest('div.space-y-3');
    fireEvent.click(within(panel).getByRole('button', { name: '7' }));
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    const payload = onSave.mock.calls[0][0];
    expect(payload.exerciseAssessmentsDraft.items.pullups.dimensions.execution_quality.value).toBe(
      7
    );
    expect(payload.exerciseAssessmentsDraft.items.dips).toBeUndefined();
  });
});
