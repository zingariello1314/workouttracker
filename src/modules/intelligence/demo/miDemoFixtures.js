/**
 * Fixtures de démonstration graphique — STRICTEMENT isolées.
 * Ne pas persister dans drafts / mémoire / observations utilisateur.
 */

export const MI_DEMO_DISCLAIMER =
  'Démonstration graphique isolée — pas une production de Trinity.';

export const DEMO_CONVERSATIONS = Object.freeze([
  {
    id: 'demo-plain',
    label: '1. Réponse conversationnelle',
    messages: [
      { role: 'user', text: 'Comment s’est passée ma semaine d’entraînement ?' },
      {
        role: 'assistant',
        kind: 'plain',
        text:
          'Voici une lecture synthétique de votre volume hebdomadaire. Les chiffres ci-dessous sont fictifs et servent uniquement à valider la composition typographique.',
      },
    ],
  },
  {
    id: 'demo-chart',
    label: '2. Réponse avec graphique',
    messages: [
      { role: 'user', text: 'Montre la charge des 4 dernières semaines.' },
      {
        role: 'assistant',
        kind: 'chart',
        text: 'Charge relative (démonstration) :',
        chart: { bars: [42, 55, 48, 61], labels: ['S-3', 'S-2', 'S-1', 'S'] },
      },
    ],
  },
  {
    id: 'demo-deep',
    label: '3. Analyse approfondie',
    messages: [
      { role: 'user', text: 'Analyse détaillée de ma récupération.' },
      {
        role: 'assistant',
        kind: 'sections',
        sections: [
          { title: 'Constat', body: 'Volume en hausse progressive sans pic abrupt (données fictives).' },
          { title: 'Hypothèse', body: 'La fatigue perçue pourrait venir du manque de sommeil plus que de la charge.' },
          { title: 'Recommandation', body: 'Conserver l’intensité, réduire le volume de 10 % sur 5 jours.' },
        ],
      },
    ],
  },
  {
    id: 'demo-table',
    label: '4. Tableau comparatif',
    messages: [
      { role: 'user', text: 'Compare squat et deadlift.' },
      {
        role: 'assistant',
        kind: 'table',
        headers: ['Exercice', 'Volume', 'Tendance'],
        rows: [
          ['Squat', '12 séries', '↑'],
          ['Deadlift', '8 séries', '→'],
        ],
      },
    ],
  },
  {
    id: 'demo-sources',
    label: '5. Sources utilisées',
    messages: [
      {
        role: 'assistant',
        kind: 'sources',
        text: 'Synthèse basée sur des domaines Momentum (simulation).',
        sources: ['Historique sportif', 'Garmin', 'Objectifs'],
      },
    ],
  },
  {
    id: 'demo-program',
    label: '6. Proposition de programme',
    messages: [
      {
        role: 'assistant',
        kind: 'proposal',
        text: 'Proposition (non appliquée) : déplacer la séance jambes au jeudi.',
        before: 'Mar · Jambes',
        after: 'Jeu · Jambes',
      },
    ],
  },
  {
    id: 'demo-sim',
    label: '7. Simulateur',
    messages: [
      {
        role: 'assistant',
        kind: 'simulator',
        text: 'Curseur de démonstration — aucun programme réel n’est modifié.',
      },
    ],
  },
  {
    id: 'demo-error',
    label: '8. Erreur de génération',
    messages: [{ role: 'assistant', kind: 'error', text: 'La génération a échoué (fixture).' }],
  },
  {
    id: 'demo-interrupt',
    label: '9. Réponse interrompue',
    messages: [
      {
        role: 'assistant',
        kind: 'interrupted',
        text: 'La réponse a été interrompue avant la fin de la…',
      },
    ],
  },
  {
    id: 'demo-loading',
    label: '10. Chargement',
    messages: [{ role: 'assistant', kind: 'loading', text: 'Analyse en cours…' }],
  },
]);

export const DEMO_ACTIVITY = Object.freeze([
  {
    id: 'd-act-1',
    title: 'Rupture d’habitude détectée (démo)',
    summary: 'Trois séances manquées sur le créneau du mardi — fixture isolée.',
    level: 'signal',
    createdAt: Date.now() - 86400000 * 2,
    read: false,
    importance: 'high',
  },
  {
    id: 'd-act-2',
    title: 'Proposition en attente (démo)',
    summary: 'Ajustement de volume suggéré — non appliqué.',
    level: 'proposal',
    createdAt: Date.now() - 86400000,
    read: true,
    importance: 'medium',
  },
  {
    id: 'd-act-3',
    title: 'Synchronisation Garmin (démo)',
    summary: 'Dernière sync fictive il y a 6 h.',
    level: 'info',
    createdAt: Date.now() - 3600000 * 6,
    read: true,
    importance: 'low',
  },
]);

export const DEMO_MEMORY = Object.freeze([
  {
    id: 'dm1',
    category: 'preference',
    categoryLabel: 'Préférence déclarée',
    title: 'Préfère les séances du soir',
    content: 'Entraînement après 18 h lorsque possible.',
    source: 'Déclaré',
    updatedAt: Date.now() - 86400000 * 10,
    status: 'confirmed',
  },
  {
    id: 'dm2',
    category: 'goal',
    categoryLabel: 'Objectif',
    title: '5 km sous 25 min',
    content: 'Objectif course déclaré pour le trimestre.',
    source: 'Objectifs',
    updatedAt: Date.now() - 86400000 * 30,
    status: 'confirmed',
  },
  {
    id: 'dm3',
    category: 'habit',
    categoryLabel: 'Habitude observée',
    title: 'Squat le lundi',
    content: 'Pattern observé sur 6 semaines (fixture).',
    source: 'Historique sportif',
    updatedAt: Date.now() - 86400000 * 3,
    status: 'needs_confirm',
  },
  {
    id: 'dm4',
    category: 'constraint',
    categoryLabel: 'Contrainte',
    title: 'Genou gauche sensible',
    content: 'Éviter les impacts répétés — déclaré.',
    source: 'Déclaré',
    updatedAt: Date.now() - 86400000 * 40,
    status: 'confirmed',
  },
  {
    id: 'dm5',
    category: 'hypothesis',
    categoryLabel: 'Hypothèse',
    title: 'Sommeil lié à la motivation',
    content: 'Corrélation possible — à confirmer.',
    source: 'Analyse (démo)',
    updatedAt: Date.now() - 86400000,
    status: 'hypothesis',
  },
]);
