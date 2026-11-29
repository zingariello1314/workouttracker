/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import P7ImplicationBlock from '../P7ImplicationBlock';

describe('P7ImplicationBlock (React)', () => {
  it('affiche et déplie l’implication sans remplacer le constat parent', () => {
    render(
      <div>
        <p data-testid="p6">Constat P6 volume</p>
        <P7ImplicationBlock
          p7={{
            visible: true,
            claimType: 'sporting_implication',
            implication: {
              text: 'La hausse vient surtout de journées actives supplémentaires.'
            },
            advice: { text: 'Comparer des formats comparables.' },
            limits: ['Pas de gain de force inventé.']
          }}
        />
      </div>
    );
    expect(screen.getByTestId('p6')).toHaveTextContent('Constat P6');
    expect(document.querySelector('[data-p7-block]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText(/formats comparables/i)).toBeTruthy();
    expect(screen.getByText(/Pas de gain de force/i)).toBeTruthy();
  });

  it('n’affiche rien si abstention / invisible', () => {
    const { container } = render(
      <P7ImplicationBlock p7={{ visible: false, abstained: true, abstainReason: 'x' }} />
    );
    expect(container.querySelector('[data-p7-block]')).toBeNull();
  });

  it('expose dimensions comportementales et path', () => {
    render(
      <P7ImplicationBlock
        p7={{
          visible: true,
          claimType: 'sporting_implication',
          pathTag: 'fragile_resume_profile',
          implication: { text: 'Histor historique montre des reprises difficiles.' },
          advice: { text: 'Limiter la durée de l’interruption.' },
          dimensions: {
            singularity: { level: 'moderate' },
            persistence: { level: 'low' },
            consequence: { level: 'limited' },
            resumeDifficulty: { level: 'historically_difficult' },
            interventionRelevance: { level: 'prevent_prolongation' },
            confidenceInFinding: { level: 'high' },
            confidenceInExplanation: { level: 'very_low' }
          },
          editorialIntents: ['prevenir', 'contextualiser']
        }}
      />
    );
    expect(document.querySelector('[data-p7-behavioral="fragile_resume_profile"]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button'));
    expect(document.querySelector('[data-p7-dimensions]')).toBeTruthy();
    expect(document.querySelector('[data-p7-intents]')).toHaveTextContent(/prevenir/i);
  });

  it('affiche une projection conditionnelle', () => {
    render(
      <P7ImplicationBlock
        p7={{
          visible: true,
          claimType: 'conditional_projection',
          implication: { text: 'Si le rythme tient…' },
          projection: {
            expectedValue: 14,
            horizonDays: 28,
            uncertaintyStatus: 'deterministic_scenario',
            assumptions: [{ metric: 'sessions_per_week', operation: 'hold', value: 3.5 }]
          }
        }}
      />
    );
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText(/Projection \/ scénario/i)).toBeTruthy();
    expect(screen.getByText(/14/)).toBeTruthy();
    expect(screen.getByText(/hold\(3\.5\)/)).toBeTruthy();
  });
});
