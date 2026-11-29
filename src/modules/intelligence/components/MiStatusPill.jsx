import React from 'react';

const TONE = {
  ok: 'mi-pill--ok',
  operational: 'mi-pill--ok',
  reachable: 'mi-pill--ok',
  warn: 'mi-pill--warn',
  partial: 'mi-pill--warn',
  prepared: 'mi-pill--warn',
  pending: 'mi-pill--warn',
  off: 'mi-pill--off',
  unavailable: 'mi-pill--off',
  err: 'mi-pill--err',
  error: 'mi-pill--err',
};

const LABEL = {
  ok: 'Disponible',
  operational: 'Opérationnel',
  reachable: 'Accessible',
  warn: 'Attention',
  partial: 'Partiel',
  prepared: 'Préparé',
  pending: 'En attente',
  off: 'Masqué',
  unavailable: 'Indisponible',
  err: 'Erreur',
  error: 'Erreur',
};

export default function MiStatusPill({ status = 'unavailable', label }) {
  const tone = TONE[status] || 'mi-pill--off';
  return <span className={`mi-pill ${tone}`}>{label || LABEL[status] || status}</span>;
}
