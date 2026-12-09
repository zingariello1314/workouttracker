import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import PushupSessionsHistory from '../PushupSessionsHistory';

describe('PushupSessionsHistory', () => {
  const sessions = [
    {
      id: 's1',
      date: '2026-11-29',
      time: '18:30',
      setCount: 4,
      repsPerSet: 10,
      notes: 'test',
      duration: { minutes: 7, seconds: 9 }
    }
  ];

  it('ouvre l’édition au clic sur la carte', () => {
    const onEdit = vi.fn();
    render(<PushupSessionsHistory sessions={sessions} onEdit={onEdit} onDelete={() => {}} />);
    const card = screen.getByLabelText(/endurance\.session\.edit.*2026-11-29/i);
    fireEvent.click(card);
    expect(onEdit).toHaveBeenCalledWith('s1');
  });

  it('supporte Enter sur la carte pour l’édition', () => {
    const onEdit = vi.fn();
    render(<PushupSessionsHistory sessions={sessions} onEdit={onEdit} onDelete={() => {}} />);
    const card = screen.getByLabelText(/endurance\.session\.edit.*2026-11-29/i);
    fireEvent.keyDown(card, { key: 'Enter' });
    expect(onEdit).toHaveBeenCalledWith('s1');
  });

  it('le bouton supprimer ne déclenche pas l’édition', () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(<PushupSessionsHistory sessions={sessions} onEdit={onEdit} onDelete={onDelete} />);
    const deleteBtn = screen.getByRole('button', { name: /endurance\.session\.delete/i });
    fireEvent.click(deleteBtn);
    expect(onDelete).toHaveBeenCalled();
    expect(onEdit).not.toHaveBeenCalled();
  });
});

