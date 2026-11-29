import { describe, expect, it } from 'vitest';
import { validateTimeline, textMatches } from '../trinity/timelineValidate';
import { findTimelineLine } from '../trinity/loadTimeline';
import { snapshotAt } from '../trinity/wordTimeline';
import {
  TRAINING_SEQUENCE,
  FINAL_SIMULATION_SEQUENCE,
  FINAL_DIALOGUE_SEQUENCE,
  PERSONAL_CODE_SEQUENCE,
  DISCUSS_SPRINOIR_SEQUENCE,
  AUTHENTICATION_SEQUENCE,
  RECONNECT_SEQUENCE,
} from '../trinity/sequences';
import { TRINITY_STATES, canTransition } from '../trinity/states';
import hillz from '../trinity/timelines/hillz-end.json';
import train from '../trinity/timelines/train.json';
import sim from '../trinity/timelines/simulation.json';
import manuel from '../trinity/timelines/manuel.json';
import init from '../trinity/timelines/init.json';
import login from '../trinity/timelines/login.json';

describe('timelineValidate', () => {
  it.each([
    ['hillz', hillz],
    ['train', train],
    ['sim', sim],
    ['manuel', manuel],
    ['init', init],
    ['login', login],
  ])('%s : pas d’erreurs structurelles', (_name, doc) => {
    const v = validateTimeline(doc, { allowOverlap: true });
    expect(v.errors).toEqual([]);
    expect(v.ok).toBe(true);
    expect(v.wordCount).toBeGreaterThan(0);
  });
});

describe('sequences wired to acoustic timelines', () => {
  it('personal code lines have words', () => {
    expect(PERSONAL_CODE_SEQUENCE.lines.length).toBeGreaterThanOrEqual(2);
    expect(PERSONAL_CODE_SEQUENCE.lines.every((l) => l.words?.length)).toBe(true);
  });

  it('training steps non vides', () => {
    TRAINING_SEQUENCE.steps.forEach((s) => {
      expect(s.lines.length).toBeGreaterThan(0);
      expect(s.lines[0].words?.length).toBeGreaterThan(0);
    });
  });

  it('simulation textes matchent la timeline', () => {
    const need = [
      'Tous vos taux sont au minimum',
      "Que diriez-vous d'un nouveau programme d'entrainement ?",
      'Déconnecte-moi',
      "D'accord.",
    ];
    need.forEach((t) => expect(findTimelineLine(sim, t)).toBeTruthy());
    FINAL_SIMULATION_SEQUENCE.steps.forEach((s) => {
      const textLines = s.lines.filter((l) => l.words);
      expect(textLines.length).toBeGreaterThan(0);
    });
  });

  it('dialogue final non vide', () => {
    expect(FINAL_DIALOGUE_SEQUENCE.dialogueLines.length).toBeGreaterThanOrEqual(8);
    expect(FINAL_DIALOGUE_SEQUENCE.revealLines.length).toBe(3);
  });

  it('auth Accès autorisé aligné après SFX (≥ 4500 ms)', () => {
    expect(AUTHENTICATION_SEQUENCE.showAuthorizedAfterMs).toBeGreaterThanOrEqual(4500);
    expect(AUTHENTICATION_SEQUENCE.lines.length).toBe(2);
    expect(AUTHENTICATION_SEQUENCE.lines[1].words[0].startMs).toBeGreaterThanOrEqual(4500);
    expect(findTimelineLine(login, 'Accès autorisé.')).toBeTruthy();
  });

  it('reconnect intro/confirm/apparence ont des mots (ou cadence unspoken)', () => {
    expect(RECONNECT_SEQUENCE.introLines.length).toBe(2);
    expect(RECONNECT_SEQUENCE.introLines[0].kind || 'spoken').toBe('spoken');
    expect(RECONNECT_SEQUENCE.introLines[0].words?.length).toBeGreaterThan(0);
    expect(RECONNECT_SEQUENCE.introLines[1].kind).toBe('unspoken');
    expect(RECONNECT_SEQUENCE.introLines[1].charsPerSecond).toBeGreaterThanOrEqual(18);
    expect(RECONNECT_SEQUENCE.reconnectConfirmLines[0]?.words?.length).toBeGreaterThan(0);
    expect(RECONNECT_SEQUENCE.appearanceLines.length).toBeGreaterThanOrEqual(3);
  });

  it("D'accord / Choix confirmé : deux temps oraux distincts", () => {
    const dAccord = findTimelineLine(sim, "D'accord.");
    const choix = findTimelineLine(sim, 'Choix confirmé');
    expect(dAccord.words.length).toBe(2);
    expect(dAccord.words[0].startMs).toBeGreaterThanOrEqual(31900);
    expect(choix.words.map((w) => w.t.trim())).toEqual(['Choix', 'confirmé']);
    expect(choix.words[0].startMs).toBeGreaterThanOrEqual(34800);
    expect(choix.words[0].startMs).toBeGreaterThan(dAccord.words.at(-1).endMs + 1000);
    expect(FINAL_SIMULATION_SEQUENCE.disconnectAtMs).toBeGreaterThanOrEqual(
      choix.words.at(-1).endMs - 50
    );
  });

  it('apparition Me touche pas commence ~10s (post-code)', () => {
    const first = RECONNECT_SEQUENCE.appearanceLines[0];
    expect(first.words[0].startMs).toBeGreaterThanOrEqual(9900);
    expect(first.words[0].startMs).toBeLessThan(10500);
    expect(RECONNECT_SEQUENCE.codePauseBeforeMs).toBeLessThanOrEqual(first.words[0].startMs + 50);
  });

  it('manuel v3.5 : révélation Je suis hors SFX préalables', () => {
    expect(manuel.durationMs).toBeGreaterThan(56000);
    expect(FINAL_DIALOGUE_SEQUENCE.revealAtMs).toBeGreaterThanOrEqual(38400);
    expect(FINAL_DIALOGUE_SEQUENCE.revealAtMs).toBeLessThan(39000);
    expect(FINAL_DIALOGUE_SEQUENCE.buttonAtMs).toBeGreaterThan(
      FINAL_DIALOGUE_SEQUENCE.sfxEndMs
    );
    expect(FINAL_DIALOGUE_SEQUENCE.sfxAtMs).toBeGreaterThan(
      FINAL_DIALOGUE_SEQUENCE.lastSpeechEndMs
    );
    const jeSuis = findTimelineLine(manuel, 'Je suis');
    expect(jeSuis.words[0].startMs).toBeGreaterThanOrEqual(38400);
    expect(jeSuis.words[0].startMs).toBeLessThan(38700);
    const trinity = findTimelineLine(manuel, 'TRINITY');
    expect(trinity.words[0].startMs).toBeGreaterThanOrEqual(41000);
    const lastDialogue = FINAL_DIALOGUE_SEQUENCE.dialogueLines.at(-1);
    expect(lastDialogue.endMs || lastDialogue.words.at(-1).endMs).toBeLessThan(36000);
    // Pas de mot pendant le SFX final
    const allEnds = manuel.lines.flatMap((l) => (l.words || []).map((w) => w.endMs));
    expect(Math.max(...allEnds)).toBeLessThan(FINAL_DIALOGUE_SEQUENCE.sfxAtMs);
  });
});

describe('TRINITY v3.5 — catégories et repères protégés', () => {
  it('S.Pri TRINITY protégé 18680–19120', () => {
    const s2 = hillz.steps.find((s) => s.id === 's2');
    const tri = s2.lines.find((l) => (l.words || []).some((w) => w.t === 'TRINITY'));
    expect(tri.words[0].startMs).toBe(18680);
    expect(tri.words[0].endMs).toBe(19120);
    expect(hillz.protectedMarkers?.[0]?.startMs).toBe(18680);
  });

  it('S.Pri avant-dernière réplique après talkie (pas @14700)', () => {
    const s2 = hillz.steps.find((s) => s.id === 's2');
    expect(s2.startMs).toBeGreaterThanOrEqual(15300);
    const firstSpeech = s2.lines[0].words.find((w) => w.t.startsWith('Ah'));
    expect(firstSpeech.startMs).toBeGreaterThanOrEqual(15400);
    expect(hillz.soundEvents?.some((e) => e.id === 's2-talkie' && !e.triggersText)).toBe(true);
  });

  it('Veuillez reconnexion = unspoken, pas energy-proportional', () => {
    const face = RECONNECT_SEQUENCE.introLines[1];
    expect(face.kind).toBe('unspoken');
    const words = snapshotAt([face], face.atMs + 500, 0).texts[0] || '';
    expect(words.length).toBeGreaterThan(0);
    expect(words.length).toBeLessThan(face.text.length);
    const done = snapshotAt([face], (face.endMs || face.atMs + 5000) + 50, 0);
    expect(done.texts[0]).toBe(face.text);
  });

  it('Bienvenue init ne démarre pas pendant le silence initial', () => {
    const bienvenue = PERSONAL_CODE_SEQUENCE.lines[0];
    expect(bienvenue.words[0].startMs).toBeGreaterThanOrEqual(1000);
  });

  it('Que diriez-vous décalé hors SFX pré-parole (~8180)', () => {
    const que = findTimelineLine(sim, "Que diriez-vous d'un nouveau programme d'entrainement ?");
    expect(que.words[0].startMs).toBeGreaterThanOrEqual(8000);
  });

  it('SFX non vocal ne doit pas démarrer une ligne spoken Reconnexion', () => {
    const recon = RECONNECT_SEQUENCE.introLines[0];
    expect(recon.words[0].startMs).toBeGreaterThanOrEqual(1300);
    const early = snapshotAt([recon], 500, 0);
    expect(early.texts[0] || '').toBe('');
  });
});

describe('S.Pri clock snapshot (moteur ≠ perceptuel)', () => {
  const lines = DISCUSS_SPRINOIR_SEQUENCE.steps.flatMap((s) => s.lines);

  it('TRINITY absent avant startMs configuré', () => {
    const before = snapshotAt(lines, 18600, 0);
    const last = before.texts[before.texts.length - 1] || '';
    expect(last.includes('TRINITY')).toBe(false);
  });

  it('TRINITY progressif puis complet (preuve moteur)', () => {
    const mid = snapshotAt(lines, 18850, 0);
    const midLast = mid.texts[mid.texts.length - 1] || '';
    expect(midLast.length).toBeGreaterThan(0);
    const done = snapshotAt(lines, 19150, 0);
    expect(done.texts[done.texts.length - 1]).toBe('TRINITY');
    expect(done.done).toBe(true);
  });

  it('qualité hillz : pas encore perceptuelle', () => {
    expect(hillz.quality?.perceptualValidation).toBe(false);
    expect(hillz.quality?.lexicalAlignment).toBe(false);
  });
});

describe('parcours Discuter sans pression', () => {
  it('INTERACTION → FINAL_SIMULATION autorisé', () => {
    expect(
      canTransition(TRINITY_STATES.INTERACTION_LEVEL_1, TRINITY_STATES.FINAL_SIMULATION)
    ).toBe(true);
  });

  it('INTERACTION → PRESSURE_COMPAT non autorisé', () => {
    expect(
      canTransition(TRINITY_STATES.INTERACTION_LEVEL_1, TRINITY_STATES.PRESSURE_COMPAT)
    ).toBe(false);
  });

  it('RECONNECT → APPEARANCE → FINAL_DIALOGUE autorisé (pas de saut illégal)', () => {
    expect(
      canTransition(TRINITY_STATES.RECONNECT, TRINITY_STATES.TRINITY_APPEARANCE)
    ).toBe(true);
    expect(
      canTransition(TRINITY_STATES.TRINITY_APPEARANCE, TRINITY_STATES.FINAL_DIALOGUE)
    ).toBe(true);
    expect(
      canTransition(TRINITY_STATES.RECONNECT, TRINITY_STATES.FINAL_DIALOGUE)
    ).toBe(false);
  });
});

describe('textMatches', () => {
  it('reconstruit le texte des mots', () => {
    const words = [{ t: 'Hello ' }, { t: 'world' }];
    expect(textMatches('Hello world', words)).toBe(true);
  });
});
