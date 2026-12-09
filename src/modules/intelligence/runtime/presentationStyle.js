/**
 * Traduction contrôlée des curseurs Lab → overlay de présentation (MA3-C.3).
 * N'altère jamais permissions, exactitude, sécurité ni capacités.
 */

const KEYS = ['franchise', 'formalite', 'chaleur', 'humour', 'concision', 'profondeur'];

export function normalizePersonality(raw = {}) {
  const out = {};
  for (const k of KEYS) {
    const v = Number(raw?.[k]);
    out[k] = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5;
  }
  return out;
}

/** Révision stable pour associer une génération à sa config. */
export function personalityRevision(personality) {
  const p = normalizePersonality(personality);
  return KEYS.map((k) => `${k}:${p[k].toFixed(2)}`).join('|');
}

/**
 * Overlay texte borné — à concaténer au prompt système côté serveur.
 * Ne remplace pas momentum-assistant-v2.
 */
export function buildPresentationStyleOverlay(personality) {
  const p = normalizePersonality(personality);
  const pct = (k) => Math.round(p[k] * 100);
  const lines = [
    'Présentation (style uniquement — ne change pas les faits, permissions, sécurité ni capacités) :',
    `- Franchise ${pct('franchise')}% : exprimer clairement un désaccord ou une limite si élevé ; ne pas augmenter artificiellement le degré de certitude ni inventer des faits.`,
    `- Formalité ${pct('formalite')}% : adapter le registre et les formulations (vouvoiement / formulations soignées si élevé) sans changer la vérité des conclusions.`,
    `- Chaleur ${pct('chaleur')}% : adapter le ton relationnel sans complaisance ni flatterie ; rester utile.`,
    `- Humour ${pct('humour')}% : éventuelle touche ponctuelle si élevé ; jamais au détriment de la précision.`,
    `- Concision ${pct('concision')}% : réduire répétitions et digressions si élevé ; conserver les nuances indispensables.`,
    `- Profondeur ${pct('profondeur')}% : développer les explications si élevé ; cela n'autorise aucune investigation approfondie ni accès données Momentum.`,
  ];
  return lines.join('\n');
}

export function describePresentationStylePolicy() {
  return {
    influences: ['tone', 'length', 'warmth', 'humour'],
    neverInfluences: ['facts', 'permissions', 'security', 'capabilities', 'analyticalTruth'],
    promptIdPreserved: 'momentum-assistant-v2',
  };
}
