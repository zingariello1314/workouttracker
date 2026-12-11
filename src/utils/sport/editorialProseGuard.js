/**
 * Validateur / correcteur éditorial final (Mission 11).
 * Commun à toutes les cartes — ne modifie pas les noms d’exercices personnalisés.
 */

const TECHNICAL_LEAKS = [
  /\bnet rise\b/gi,
  /\bnet decline\b/gi,
  /\bsocle_commun_avec_variantes\b/gi,
  /\bstreak\b/gi,
  /\bpushPull\b/gi,
  /\bprimary\/secondary\b/gi,
  /\bsnapshots?\b/gi,
  /\bmultiShare\b/gi,
  /\bjournal_absent\b/gi,
  /\bassociation_not_causation\b/gi,
  /\bligne vue jusqu['’]au\b/gi,
  /\bstockage distinct\b/gi,
  /Δ\s*[+\-]?\d+/g,
  /\btrajectoires parallèles\b/gi,
  /\bréf\.\s*antérieure\b/gi,
  /\btotal fenêtre\b/gi,
  /\bExercice\s+#?\d{4,}\b/g
];

const AGREEMENT_FIXES = [
  { re: /\bCes 7 jours pèse\b/gi, to: 'Ces 7 jours pèsent' },
  { re: /\bCes 7 jours sert\b/gi, to: 'Ces 7 jours servent' },
  { re: /\bproche à ton\b/gi, to: 'proche de ton' },
  { re: /\battribuées? à les\b/gi, to: 'attribuées aux' },
  { re: /\bla jambes\b/gi, to: 'les jambes' },
  { re: /\b1 séances\b/gi, to: '1 séance' },
  { re: /\b1 reps\b/gi, to: '1 rep' },
  { re: /\bcréneaux fortement apparentées\b/gi, to: 'créneaux fortement apparentés' },
  { re: /\breps de élévations\b/gi, to: "reps d'élévations" },
  { re: /\bde élévations\b/gi, to: "d'élévations" },
  { re: /\bun niveau plus haut s\b/gi, to: 'un niveau plus haut' },
  { re: /\brendement 0 reps\/h\b/gi, to: 'densité non calculable' },
  // Livraison 1D — accords et articles visibles dans l’archive 09/12
  { re: /\bBiceps portent\b/g, to: 'Les biceps portent' },
  { re: /\bDos portent\b/g, to: 'Les dos portent' },
  { re: /\bTriceps portent\b/g, to: 'Les triceps portent' },
  { re: /\bLa tronc\b/gi, to: 'Le tronc' },
  { re: /\bSur Les\b/g, to: 'Sur les' },
  { re: /\bmodèles de séance du programme sont apparentées\b/gi, to: 'modèles de séance du programme sont apparentés' },
  { re: /\bDeux modèles de séance apparentées\b/gi, to: 'Deux modèles de séance apparentés' }
];

const OVERCLAIM_PATTERNS = [
  {
    id: 'personal_threshold_overclaim',
    re: /seuil (?:de sommeil )?personnel/i,
    note: 'Un petit échantillon asymétrique ne démontre pas un seuil individuel fiable'
  },
  {
    id: 'reproducible_without_replication',
    re: /séparation reproductible/i,
    note: '« Reproductible » exige une reproduction sur des observations indépendantes'
  },
  {
    id: 'density_vs_volume',
    re: /journées? les plus denses/i,
    note: 'Un seuil de répétitions décrit un volume, pas une densité temporelle'
  },
  {
    id: 'zero_as_unknown',
    re: /rendement 0 reps\/h|0 reps\/h/,
    note: 'Inconnu ≠ zéro pour une densité non appariée'
  },
  {
    id: 'interruption_no_effect',
    re: /n['’]a pas (?:effacé|affecté) le niveau|seulement interrompu/i,
    note: 'Une seule séance égale au volume antérieur ne prouve pas l’absence d’effet de l’interruption'
  },
  {
    id: 'duration_from_volume',
    re: /séances? restent longues(?![^.]{0,80}durée)/i,
    note: 'Volume élevé ≠ durée longue sans mesure de durée'
  }
];

/**
 * Audit lexical d’un texte de carte.
 */
export function auditCardProse(card = {}) {
  const title = String(card.title || '');
  const body = String(card.body || card.text || '');
  const evidence = String(card.evidence || '');
  const full = `${title}\n${body}\n${evidence}`;
  const issues = [];

  TECHNICAL_LEAKS.forEach((re) => {
    const m = full.match(re);
    if (m) {
      issues.push({
        type: 'technical_leak',
        match: m[0],
        kind: card.kind || null,
        id: card.id || null
      });
    }
  });

  AGREEMENT_FIXES.forEach(({ re }) => {
    if (re.test(full)) {
      issues.push({
        type: 'agreement_or_syntax',
        match: re.source,
        kind: card.kind || null,
        id: card.id || null
      });
    }
  });

  OVERCLAIM_PATTERNS.forEach((row) => {
    if (row.re.test(full)) {
      // Vague 2C — ne pas traiter une négation / abstention comme overclaim.
      if (row.id === 'personal_threshold_overclaim') {
        const negated =
          /ne (?:permet|permets|démontre|établit|prouve) pas[\s\S]{0,80}seuil (?:de sommeil )?personnel|pas (?:un|de) seuil (?:de sommeil )?personnel|seuil (?:de sommeil )?personnel[\s\S]{0,80}(?:non démontré|non établi|indisponible|non fiable|abstention)|sans (?:affirmer|établir|conclure)[\s\S]{0,60}seuil (?:de sommeil )?personnel/i.test(
            full
          );
        if (negated) {
          issues.push({
            type: 'overclaim_negated',
            id: row.id,
            realDefect: false,
            note: 'Mention du seuil personnel niée ou qualifiée — pas une affirmation excessive',
            kind: card.kind || null
          });
          return;
        }
      }
      issues.push({
        type: 'overclaim',
        id: row.id,
        realDefect: true,
        note: row.note,
        kind: card.kind || null
      });
    }
  });

  if (/^\s*[a-z0-9_]+\s*$/i.test(body.trim()) && body.includes('_')) {
    issues.push({ type: 'technical_body', kind: card.kind || null, body: body.trim() });
  }

  return {
    schema: 'momentum.editorialProseAudit.v1',
    ok: issues.length === 0,
    issues
  };
}

/**
 * Corrections sûres (accords / fuites techniques génériques).
 * Ne touche pas aux noms d’exercices personnalisés.
 */
export function polishCardProse(card = {}) {
  if (!card) return card;
  let title = String(card.title || '');
  let body = String(card.body || card.text || '');
  let evidence = String(card.evidence || '');

  AGREEMENT_FIXES.forEach(({ re, to }) => {
    title = title.replace(re, to);
    body = body.replace(re, to);
    evidence = evidence.replace(re, to);
  });

  // Remplacer les fuites techniques visibles par une formulation neutre
  const leakMap = [
    [/socle_commun_avec_variantes/gi, 'socle commun avec variantes'],
    [/association_not_causation/gi, 'association descriptive, pas une causalité'],
    [/\bnet rise\b/gi, 'hausse nette'],
    [/\bnet decline\b/gi, 'baisse nette'],
    [/\bmultiShare\b/gi, 'part multi-principale'],
    [/\bjournal_absent\b/gi, 'journal absent'],
    [/ligne vue jusqu['’]au/gi, 'dernière apparition le'],
    [/stockage distinct/gi, 'enregistrement distinct'],
    [/\btrajectoires parallèles\b/gi, 'historiques distincts au même rythme'],
    [/\bréf\.\s*antérieure\b/gi, 'période antérieure'],
    [/\btotal fenêtre\b/gi, 'total sur la période'],
    [/,\s*Δ\s*\+(\d+)/g, ', soit $1 de plus'],
    [/,\s*Δ\s*\-(\d+)/g, ', soit $1 de moins'],
    [/Δ\s*\+(\d+)/g, 'soit $1 de plus'],
    [/Δ\s*\-(\d+)/g, 'soit $1 de moins'],
    [/Δ\s*(\d+)/g, 'écart de $1'],
    [/Exercice\s+#?(\d{4,})/g, 'un mouvement (identité $1)']
  ];
  leakMap.forEach(([re, to]) => {
    title = title.replace(re, to);
    body = body.replace(re, to);
    evidence = evidence.replace(re, to);
  });

  const soften = (text) =>
    String(text || '')
      .replace(/seuil de sommeil personnel/gi, 'écart de durée de sommeil observé')
      .replace(/seuil de sommeil observé(?: dans ton historique)?/gi, 'écart de durée de sommeil observé')
      .replace(/seuil observé dans ton historique/gi, 'écart observé dans ton historique')
      .replace(/séparation reproductible/gi, 'séparation observée')
      .replace(/facteur discriminant/gi, 'écart observé')
      .replace(/Le lien est net/gi, 'L’association est visible')
      .replace(/\brendement\s+0\s*reps\/h\b/gi, 'densité non calculable')
      .replace(/\b0\s*reps\/h\b/gi, 'densité non calculable')
      .replace(/Les journées les plus denses/gi, 'Les journées à fort volume')
      .replace(/seuil de sommeil/gi, 'durée de sommeil')
      .replace(
        /L['’]interruption n['’]a pas effacé le niveau, elle l['’]a seulement interrompu\.?/gi,
        'Une séance au volume habituel au retour ne confirme pas encore un maintien durable.'
      )
      .replace(
        /L['’]interruption n['’]a pas affecté le niveau[^.]*\.?/gi,
        'Le total retrouvé au retour est comparable, sans conclure à l’absence d’effet de l’interruption.'
      );

  title = soften(title);
  body = soften(body);
  evidence = soften(evidence);

  return {
    ...card,
    title,
    body,
    text: body,
    evidence,
    editorialGuard: {
      applied: true,
      audit: auditCardProse({ ...card, title, body, evidence })
    }
  };
}

/**
 * Applique le garde-fou sur une liste de cartes (publication).
 */
export function polishPublishedInsights(insights = {}) {
  if (!insights) return insights;
  const mapList = (rows) => (Array.isArray(rows) ? rows.map(polishCardProse) : rows);
  return {
    ...insights,
    shortTerm: mapList(insights.shortTerm),
    mediumTerm: mapList(insights.mediumTerm),
    longTerm: mapList(insights.longTerm),
    accessibleReserve: mapList(insights.accessibleReserve)
  };
}

/**
 * Audit lexical agrégé pour l’export AUDIT_IA.
 */
export function auditInsightsProse(insights = {}) {
  const cards = [
    ...(insights.shortTerm || []),
    ...(insights.mediumTerm || []),
    ...(insights.longTerm || []),
    ...(insights.accessibleReserve || [])
  ];
  const findings = cards.flatMap((card) => {
    const a = auditCardProse(card);
    return a.issues.map((issue) => ({
      ...issue,
      title: card.title || null,
      period: card.period || null
    }));
  });
  return {
    schema: 'momentum.editorialProseBatchAudit.v1',
    cardCount: cards.length,
    issueCount: findings.length,
    findings
  };
}
