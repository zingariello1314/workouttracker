import { useCallback, useEffect, useRef, useState } from 'react';
import { TRINITY_PATHS, TRINITY_STATES, canTransition } from './states';
import { getTrinityAudioManager } from './TrinityAudioManager';
import {
  AUTHENTICATION_SEQUENCE,
  CRASH_RAIN_SEQUENCE,
  DISCUSS_SPRINOIR_SEQUENCE,
  EXIT_TRANSITION_MS,
  FINAL_DIALOGUE_SEQUENCE,
  FINAL_SIMULATION_SEQUENCE,
  INTERACTION_LEVEL_1_SEQUENCE,
  RECONNECT_SEQUENCE,
  TRAINING_SELECTION_SEQUENCE,
  TRAINING_SEQUENCE,
  WELCOME_SEQUENCE,
} from './sequences';

/**
 * Machine à états TRINITY — parcours Entraînement | Discuter.
 */
export function useTrinityMachine({
  audioEnabled = true,
  volume = 1,
  autoPlay = false,
  onFinished,
  onSkip,
  /** 'training' | 'discuss' | null — force le départ après auth si fourni */
  forcedPath = null,
}) {
  const [state, setState] = useState(TRINITY_STATES.WELCOME);
  const [path, setPath] = useState(null);
  const [authPhase, setAuthPhase] = useState(-1);
  const [simStep, setSimStep] = useState(1);
  const [trainStep, setTrainStep] = useState(1);
  const [discussStep, setDiscussStep] = useState(0);
  const [reconnectPhase, setReconnectPhase] = useState(0);
  const [dialoguePhase, setDialoguePhase] = useState(0);
  const [audioError, setAudioError] = useState(null);
  const [usingPlaceholders, setUsingPlaceholders] = useState(false);
  const [disconnectReady, setDisconnectReady] = useState(false);
  const [personalCode, setPersonalCode] = useState('');
  const [interactionReveal, setInteractionReveal] = useState(0);
  /** Révélation manuel.mp3 — pilotée par horloge audio, pas par onTypingDone. */
  const [matrixActive, setMatrixActive] = useState(false);
  const [consultReady, setConsultReady] = useState(false);

  const timersRef = useRef([]);
  const audio = useRef(getTrinityAudioManager()).current;
  const finishedRef = useRef(onFinished);
  const skipRef = useRef(onSkip);
  const pathRef = useRef(null);
  const welcomeFallbackArmed = useRef(false);
  const abortedRef = useRef(false);
  const trainVisualDoneRef = useRef(false);
  const trainAudioDoneRef = useRef(false);
  const discussAudioDoneRef = useRef(false);
  const discussVisualDoneRef = useRef(false);
  const trinityFaceAudioDoneRef = useRef(false);
  const appearanceVisualDoneRef = useRef(false);

  finishedRef.current = onFinished;
  skipRef.current = onSkip;

  const clearSchedulers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);

  const go = useCallback((next) => {
    if (abortedRef.current && next !== TRINITY_STATES.SKIPPED && next !== TRINITY_STATES.INTELLIGENCE_HOME) {
      return;
    }
    setState((prev) => {
      if (prev === next) return prev;
      if (!canTransition(prev, next)) {
        console.warn('[trinity] transition refusée', prev, '→', next);
        return prev;
      }
      return next;
    });
  }, []);

  const play = useCallback(
    async (assetId, opts = {}) => {
      if (abortedRef.current) return { ok: false, reason: 'aborted' };
      if (!audioEnabled) {
        opts.onEnded?.();
        return { ok: true, skippedAudio: true };
      }
      audio.setMuted(false);
      audio.setVolume(volume);
      const result = await audio.play(assetId, {
        onEnded: () => {
          if (abortedRef.current) return;
          opts.onEnded?.();
        },
        onError: (err) => {
          if (abortedRef.current) return;
          setAudioError(err?.message || 'Erreur audio');
          opts.onError?.(err);
        },
      });
      if (abortedRef.current) {
        audio.stop();
        return { ok: false, reason: 'aborted' };
      }
      if (result?.isPlaceholder) setUsingPlaceholders(true);
      if (!result?.ok && result?.reason === 'missing') {
        setUsingPlaceholders(true);
        setAudioError(`Ressource audio manquante (${assetId})`);
      }
      return result;
    },
    [audio, audioEnabled, volume]
  );

  const stopAudio = useCallback(() => {
    audio.stop();
  }, [audio]);

  const skip = useCallback(() => {
    abortedRef.current = true;
    welcomeFallbackArmed.current = false;
    clearSchedulers();
    stopAudio();
    setState(TRINITY_STATES.SKIPPED);
    skipRef.current?.();
  }, [clearSchedulers, stopAudio]);

  const completeToHome = useCallback(() => {
    if (abortedRef.current) return;
    clearSchedulers();
    stopAudio();
    setState(TRINITY_STATES.INTELLIGENCE_HOME);
    finishedRef.current?.();
  }, [clearSchedulers, stopAudio]);

  const startProgram = useCallback(async () => {
    if (abortedRef.current) return;
    welcomeFallbackArmed.current = true;
    go(TRINITY_STATES.INITIALIZATION);

    const advance = () => {
      if (abortedRef.current || !welcomeFallbackArmed.current) return;
      welcomeFallbackArmed.current = false;
      go(TRINITY_STATES.PERSONAL_CODE);
    };

    const result = await play(WELCOME_SEQUENCE.audio, { onEnded: advance });
    if (abortedRef.current) return;

    if (!audioEnabled || result?.skippedAudio || !result?.ok) {
      timersRef.current.push(setTimeout(advance, 600));
      return;
    }
    timersRef.current.push(setTimeout(advance, WELCOME_SEQUENCE.fallbackMs));
  }, [audioEnabled, go, play]);

  useEffect(() => {
    if (state !== TRINITY_STATES.PERSONAL_CODE) return undefined;
    if (abortedRef.current) return undefined;
    welcomeFallbackArmed.current = false;
    clearSchedulers();
    play('init');
    return undefined;
  }, [state, play, clearSchedulers]);

  const submitPersonalCode = useCallback(
    async (code = '') => {
      if (abortedRef.current) return;
      if (code) setPersonalCode(String(code).slice(0, 3));
      stopAudio();
      setAuthPhase(1);
      go(TRINITY_STATES.AUTHENTICATION);
      await play(AUTHENTICATION_SEQUENCE.audio);
      if (abortedRef.current) return;

      // Phase 2 = « Accès autorisé » — aligné sur la parole (login.json / whisper), pas les SFX.
      timersRef.current.push(
        setTimeout(() => {
          if (!abortedRef.current) setAuthPhase(2);
        }, AUTHENTICATION_SEQUENCE.showAuthorizedAfterMs)
      );
      timersRef.current.push(
        setTimeout(() => {
          if (!abortedRef.current) go(TRINITY_STATES.TRAINING_SELECTION);
        }, AUTHENTICATION_SEQUENCE.leaveAfterMs)
      );
    },
    [go, play, stopAudio]
  );

  const startTraining = useCallback(() => {
    if (abortedRef.current) return;
    stopAudio();
    setPath(TRINITY_PATHS.TRAINING);
    pathRef.current = TRINITY_PATHS.TRAINING;
    setTrainStep(1);
    trainVisualDoneRef.current = false;
    trainAudioDoneRef.current = false;
    go(TRINITY_STATES.TRAINING_SEQUENCE);
  }, [go, stopAudio]);

  const startDiscuss = useCallback(() => {
    if (abortedRef.current) return;
    stopAudio();
    setPath(TRINITY_PATHS.DISCUSS);
    pathRef.current = TRINITY_PATHS.DISCUSS;
    setDiscussStep(0);
    discussAudioDoneRef.current = false;
    discussVisualDoneRef.current = false;
    go(TRINITY_STATES.DISCUSS_SPRINOIR);
  }, [go, stopAudio]);

  // Après un rejeu ciblé, effacer preferredPath pour ne pas forcer la prochaine ouverture
  useEffect(() => {
    if (state !== TRINITY_STATES.TRAINING_SEQUENCE && state !== TRINITY_STATES.DISCUSS_SPRINOIR) {
      return undefined;
    }
    try {
      window.dispatchEvent(
        new CustomEvent('trinityClearPreferredPath', { detail: { path: pathRef.current } })
      );
    } catch {
      /* ignore */
    }
    return undefined;
  }, [state]);

  useEffect(() => {
    if (state !== TRINITY_STATES.TRAINING_SELECTION) return undefined;
    if (abortedRef.current) return undefined;
    // Rejeu ciblé : forcer le parcours sans attendre un clic
    if (forcedPath === TRINITY_PATHS.DISCUSS || forcedPath === TRINITY_PATHS.TRAINING) {
      const preferred =
        forcedPath === TRINITY_PATHS.DISCUSS ? startDiscuss : startTraining;
      const t = setTimeout(() => preferred(), TRAINING_SELECTION_SEQUENCE.autoAdvanceMs);
      timersRef.current.push(t);
      return undefined;
    }
    if (!autoPlay) return undefined;
    const t = setTimeout(() => startTraining(), TRAINING_SELECTION_SEQUENCE.autoAdvanceMs);
    timersRef.current.push(t);
    return undefined;
  }, [state, autoPlay, forcedPath, startTraining, startDiscuss]);

  const tryFinishTraining = useCallback(() => {
    if (abortedRef.current) return;
    if (!trainVisualDoneRef.current) return;
    if (audioEnabled && getTrinityAudioManager().currentId === 'train' && !trainAudioDoneRef.current) {
      return;
    }
    stopAudio();
    setSimStep(1);
    setDisconnectReady(false);
    go(TRINITY_STATES.FINAL_SIMULATION);
  }, [audioEnabled, go, stopAudio]);

  useEffect(() => {
    if (state !== TRINITY_STATES.TRAINING_SEQUENCE) return undefined;
    if (abortedRef.current) return undefined;
    trainVisualDoneRef.current = false;
    trainAudioDoneRef.current = false;
    setTrainStep(1);
    play('train', {
      onEnded: () => {
        trainAudioDoneRef.current = true;
        trainVisualDoneRef.current = true;
        tryFinishTraining();
      },
    });
    const steps = TRAINING_SEQUENCE.steps;
    const poll = setInterval(() => {
      if (abortedRef.current) return;
      const tMs = (audio.currentTime || 0) * 1000;
      let idx = 1;
      for (let i = 0; i < steps.length; i += 1) {
        if (tMs >= (steps[i].startMs || 0) - 40) idx = i + 1;
      }
      setTrainStep(idx);
      const last = steps[steps.length - 1];
      const lastEnd =
        last?.lines?.flatMap((l) => l.words || []).reduce((m, w) => Math.max(m, w.endMs || 0), 0) ||
        TRAINING_SEQUENCE.durationMs ||
        14000;
      if (tMs >= lastEnd - 30) {
        trainVisualDoneRef.current = true;
        if (trainAudioDoneRef.current) tryFinishTraining();
      }
    }, 40);
    return () => clearInterval(poll);
  }, [state, play, tryFinishTraining, audio]);

  const onTrainStepDone = useCallback(() => {
    if (abortedRef.current) return;
    // Horloge audio = maître ; filet sur la dernière étape uniquement
    setTrainStep((s) => {
      const last = TRAINING_SEQUENCE.steps.length;
      if (s < last) return s;
      trainVisualDoneRef.current = true;
      tryFinishTraining();
      return s;
    });
  }, [tryFinishTraining]);

  // —— Discuter : S.Pri (horloge audio = maître des étapes) ——
  useEffect(() => {
    if (state !== TRINITY_STATES.DISCUSS_SPRINOIR) return undefined;
    if (abortedRef.current) return undefined;
    discussAudioDoneRef.current = false;
    discussVisualDoneRef.current = false;
    setDiscussStep(0);
    play(DISCUSS_SPRINOIR_SEQUENCE.audio, {
      onEnded: () => {
        discussAudioDoneRef.current = true;
        if (discussVisualDoneRef.current || !audioEnabled) {
          go(TRINITY_STATES.INTERACTION_LEVEL_1);
        }
      },
    });

    const steps = DISCUSS_SPRINOIR_SEQUENCE.steps;
    const lastEnd =
      DISCUSS_SPRINOIR_SEQUENCE.lastWordEndMs ??
      DISCUSS_SPRINOIR_SEQUENCE.durationMs;
    const poll = setInterval(() => {
      if (abortedRef.current) return;
      const tMs = (audio.currentTime || 0) * 1000;
      let idx = 0;
      for (let i = 0; i < steps.length; i += 1) {
        if (tMs >= (steps[i].startMs || 0) - 40) idx = i;
      }
      setDiscussStep(idx);
      if (tMs >= lastEnd - 30) {
        discussVisualDoneRef.current = true;
        if (discussAudioDoneRef.current || tMs >= lastEnd + 2800) {
          clearInterval(poll);
          go(TRINITY_STATES.INTERACTION_LEVEL_1);
        }
      }
    }, 40);

    timersRef.current.push(
      setTimeout(() => {
        if (abortedRef.current) return;
        discussAudioDoneRef.current = true;
        discussVisualDoneRef.current = true;
        go(TRINITY_STATES.INTERACTION_LEVEL_1);
      }, (DISCUSS_SPRINOIR_SEQUENCE.durationMs || 24000) + 2500)
    );

    return () => clearInterval(poll);
  }, [state, play, go, audio, audioEnabled]);

  const onDiscussStepDone = useCallback(() => {
    // Horloge audio = maître. Ne clôturer que si on est sur la dernière réplique.
    if (abortedRef.current) return;
    const last = DISCUSS_SPRINOIR_SEQUENCE.steps.length - 1;
    setDiscussStep((s) => {
      if (s < last) return s;
      discussVisualDoneRef.current = true;
      if (discussAudioDoneRef.current || !audioEnabled) {
        go(TRINITY_STATES.INTERACTION_LEVEL_1);
      }
      return s;
    });
  }, [audioEnabled, go]);

  // —— Interaction niveau 1 ——
  useEffect(() => {
    if (state !== TRINITY_STATES.INTERACTION_LEVEL_1) return undefined;
    if (abortedRef.current) return undefined;
    setInteractionReveal(0);
    play(INTERACTION_LEVEL_1_SEQUENCE.audio);
    INTERACTION_LEVEL_1_SEQUENCE.bodyRevealMs.forEach((ms, i) => {
      timersRef.current.push(
        setTimeout(() => {
          if (!abortedRef.current) setInteractionReveal(i + 1);
        }, ms)
      );
    });
    return undefined;
  }, [state, play]);

  /** @deprecated v3 — préférer triggerSystemCrash */
  const continuePressure = useCallback(
    (next) => {
      if (abortedRef.current) return;
      stopAudio();
      go(next || TRINITY_STATES.FINAL_SIMULATION);
    },
    [go, stopAudio]
  );

  /** Interaction N1 → simulation (crash narratif, sans écrans pression). */
  const triggerSystemCrash = useCallback(() => {
    if (abortedRef.current) return;
    stopAudio();
    go(TRINITY_STATES.FINAL_SIMULATION);
  }, [go, stopAudio]);

  // —— Simulation (partagée) — horloge audio = maître (comme S.Pri) ——
  useEffect(() => {
    if (state !== TRINITY_STATES.FINAL_SIMULATION) return undefined;
    if (abortedRef.current) return undefined;
    setSimStep(1);
    setDisconnectReady(false);
    play('simulation');

    const steps = FINAL_SIMULATION_SEQUENCE.steps;
    const lastWordEnd =
      FINAL_SIMULATION_SEQUENCE.lastWordEndMs ??
      FINAL_SIMULATION_SEQUENCE.durationMs ??
      38920;
    const disconnectAt =
      FINAL_SIMULATION_SEQUENCE.disconnectAtMs ?? lastWordEnd;

    const poll = setInterval(() => {
      if (abortedRef.current) return;
      const tMs = (audio.currentTime || 0) * 1000;
      let idx = 1;
      for (let i = 0; i < steps.length; i += 1) {
        const start =
          steps[i].startMs ??
          steps[i].lines?.find((l) => l.atMs != null)?.atMs ??
          0;
        if (tMs >= start - 40) idx = steps[i].id;
      }
      setSimStep(idx);
      if (tMs >= disconnectAt - 30) {
        setDisconnectReady(true);
      }
    }, 40);

    return () => clearInterval(poll);
  }, [state, play, audio]);

  const onSimStepDone = useCallback(() => {
    // Horloge audio = maître — filet uniquement sur la dernière étape.
    if (abortedRef.current) return;
    setSimStep((s) => {
      const last = FINAL_SIMULATION_SEQUENCE.steps.length;
      if (s >= last) setDisconnectReady(true);
      return s;
    });
  }, []);

  const onSimFinalTypingDone = useCallback(() => {
    if (abortedRef.current) return;
    setDisconnectReady(true);
  }, []);

  const confirmDisconnect = useCallback(() => {
    if (abortedRef.current) return;
    stopAudio();
    const p = pathRef.current || path;
    if (p === TRINITY_PATHS.DISCUSS) {
      setReconnectPhase(0);
      go(TRINITY_STATES.RECONNECT);
      return;
    }
    // Entraînement → crash audiovisuel
    go(TRINITY_STATES.CRASH_RAIN);
  }, [go, path, stopAudio]);

  useEffect(() => {
    if (!autoPlay || abortedRef.current) return undefined;
    if (!disconnectReady) return undefined;
    if (state !== TRINITY_STATES.FINAL_SIMULATION) return undefined;
    const t = setTimeout(
      () => confirmDisconnect(),
      FINAL_SIMULATION_SEQUENCE.autoDisconnectMs
    );
    timersRef.current.push(t);
    return undefined;
  }, [autoPlay, disconnectReady, state, confirmDisconnect]);

  // —— Crash rain (parcours training) ——
  useEffect(() => {
    if (state !== TRINITY_STATES.CRASH_RAIN) return undefined;
    if (abortedRef.current) return undefined;

    let finished = false;
    const finish = () => {
      if (finished || abortedRef.current) return;
      finished = true;
      clearSchedulers();
      stopAudio();
      completeToHome();
    };

    const afterAudio = () => {
      timersRef.current.push(setTimeout(finish, CRASH_RAIN_SEQUENCE.postAudioDelayMs));
    };

    play(CRASH_RAIN_SEQUENCE.audio, { onEnded: afterAudio }).then((result) => {
      if (abortedRef.current) return;
      if (!audioEnabled || result?.skippedAudio || !result?.ok) {
        timersRef.current.push(setTimeout(finish, 1200));
      }
    });

    timersRef.current.push(setTimeout(finish, CRASH_RAIN_SEQUENCE.fallbackMs));
    return undefined;
  }, [state, play, audioEnabled, clearSchedulers, stopAudio, completeToHome]);

  // —— Reconnect : audio trinity-face dès l'entrée (horloge absolue = intro + confirm + apparence)
  const tryAdvanceAfterFace = useCallback(() => {
    if (abortedRef.current) return;
    if (!appearanceVisualDoneRef.current) return;
    if (!trinityFaceAudioDoneRef.current && audioEnabled) return;
    go(TRINITY_STATES.FINAL_DIALOGUE);
  }, [audioEnabled, go]);

  useEffect(() => {
    if (state !== TRINITY_STATES.RECONNECT) return undefined;
    if (abortedRef.current) return undefined;
    setReconnectPhase(0);
    trinityFaceAudioDoneRef.current = false;
    appearanceVisualDoneRef.current = false;

    play(RECONNECT_SEQUENCE.audio, {
      onEnded: () => {
        if (abortedRef.current) return;
        trinityFaceAudioDoneRef.current = true;
        tryAdvanceAfterFace();
      },
    }).then((result) => {
      if (abortedRef.current) return;
      if (!audioEnabled || result?.skippedAudio || !result?.ok) {
        trinityFaceAudioDoneRef.current = true;
        // Sans horloge audio l'intro Typewriter peut rester bloquée → débloquer la saisie.
        setReconnectPhase((p) => (p === 0 ? 1 : p));
      }
    });

    // Horloge audio : suspendre avant « Me touche pas », SFX de reconnexion inclus.
    // Indépendant de la durée d'écriture de l'instruction non prononcée.
    const pauseAtMs = RECONNECT_SEQUENCE.codePauseBeforeMs ?? 10000;
    let pausedForCode = false;
    const pollPause = setInterval(() => {
      if (abortedRef.current || pausedForCode || !audioEnabled) return;
      const tMs = (audio.currentTime || 0) * 1000;
      if (tMs >= pauseAtMs - 40) {
        pausedForCode = true;
        audio.seek(pauseAtMs / 1000);
        audio.pause();
      }
    }, 40);
    timersRef.current.push(pollPause);

    // Filet : si l'intro sync ne termine pas, proposer le code quand même.
    timersRef.current.push(
      setTimeout(() => {
        if (abortedRef.current) return;
        setReconnectPhase((p) => (p === 0 ? 1 : p));
      }, 16000)
    );

    return () => clearInterval(pollPause);
  }, [state, play, audioEnabled, tryAdvanceAfterFace, audio]);

  /** Intro écrite terminée → cases code ; audio déjà (ou bientôt) en pause à codePauseBeforeMs. */
  const onReconnectIntroDone = useCallback(() => {
    if (abortedRef.current) return;
    setReconnectPhase(1);
    if (!audioEnabled) return;
    const pauseAt = (RECONNECT_SEQUENCE.codePauseBeforeMs ?? 10000) / 1000;
    const t = audio.currentTime || 0;
    if (t > pauseAt + 0.05) audio.seek(pauseAt);
    // Ne pas couper le SFX trop tôt : si l'instruction finit avant pauseAt, laisser jouer jusqu'au poll.
    if (t >= pauseAt - 0.05) audio.pause();
  }, [audio, audioEnabled]);

  const submitReconnectCode = useCallback(
    async (code = '') => {
      if (abortedRef.current) return;
      if (code) setPersonalCode(String(code).slice(0, 3));
      // Apparition sync dès le code — pas de phase confirm qui décale l'horloge orale
      setReconnectPhase(3);
      const pauseAt = (RECONNECT_SEQUENCE.codePauseBeforeMs ?? 10000) / 1000;
      if (audioEnabled) {
        audio.seek(pauseAt);
        const resumed = await audio.resume();
        if (!resumed?.ok && audio.currentId !== RECONNECT_SEQUENCE.audio) {
          await play(RECONNECT_SEQUENCE.audio, {
            onEnded: () => {
              if (abortedRef.current) return;
              trinityFaceAudioDoneRef.current = true;
              tryAdvanceAfterFace();
            },
          });
          audio.seek(pauseAt);
        }
      } else {
        trinityFaceAudioDoneRef.current = true;
      }
      go(TRINITY_STATES.TRINITY_APPEARANCE);
    },
    [audio, audioEnabled, go, play, tryAdvanceAfterFace]
  );

  const onReconnectConfirmDone = useCallback(() => {
    if (abortedRef.current) return;
    setReconnectPhase(3);
    go(TRINITY_STATES.TRINITY_APPEARANCE);
  }, [go]);

  const onAppearanceDone = useCallback(() => {
    if (abortedRef.current) return;
    appearanceVisualDoneRef.current = true;
    tryAdvanceAfterFace();
  }, [tryAdvanceAfterFace]);

  // Si l'audio finit pendant TRINITY_APPEARANCE après le typewriter, enchaîner.
  useEffect(() => {
    if (state !== TRINITY_STATES.TRINITY_APPEARANCE) return undefined;
    if (appearanceVisualDoneRef.current && trinityFaceAudioDoneRef.current) {
      go(TRINITY_STATES.FINAL_DIALOGUE);
    }
    return undefined;
  }, [state, go]);

  // —— Dialogue final + révélation : une seule piste manuel.mp3, horloge continue ——
  useEffect(() => {
    if (state !== TRINITY_STATES.FINAL_DIALOGUE) return undefined;
    if (abortedRef.current) return undefined;
    setDialoguePhase(0);
    setMatrixActive(false);
    setConsultReady(false);
    stopAudio();
    play(FINAL_DIALOGUE_SEQUENCE.audio, {
      onEnded: () => {
        // Bruitage / fin fichier : ne coupe pas l'UI — bouton déjà géré par buttonAtMs
        if (!abortedRef.current) setConsultReady(true);
      },
    });

    const revealAt = FINAL_DIALOGUE_SEQUENCE.revealAtMs ?? 39860;
    const matrixAt = FINAL_DIALOGUE_SEQUENCE.matrixAtMs ?? revealAt - 200;
    const buttonAt = FINAL_DIALOGUE_SEQUENCE.buttonAtMs ?? 51800;
    let matrixOn = false;
    let revealed = false;
    let buttonOn = false;

    const poll = setInterval(() => {
      if (abortedRef.current) return;
      const tMs = (audio.currentTime || 0) * 1000;
      if (!matrixOn && tMs >= matrixAt - 30) {
        matrixOn = true;
        setMatrixActive(true);
      }
      if (!revealed && tMs >= revealAt - 30) {
        revealed = true;
        setDialoguePhase(1);
        go(TRINITY_STATES.FINAL_REVEAL);
      }
      if (!buttonOn && tMs >= buttonAt - 30) {
        buttonOn = true;
        setConsultReady(true);
      }
    }, 40);

    return () => clearInterval(poll);
  }, [state, play, stopAudio, go, audio]);

  // FINAL_REVEAL : ne PAS relancer/stopper manuel — poursuivre la même lecture
  useEffect(() => {
    if (state !== TRINITY_STATES.FINAL_REVEAL) return undefined;
    if (abortedRef.current) return undefined;
    setMatrixActive(true);

    const buttonAt = FINAL_DIALOGUE_SEQUENCE.buttonAtMs ?? 51800;
    const poll = setInterval(() => {
      if (abortedRef.current) return;
      const tMs = (audio.currentTime || 0) * 1000;
      if (tMs >= buttonAt - 30 || !audioEnabled) setConsultReady(true);
    }, 40);

    // Filet : si audio déjà passé buttonAt (seek / skip partiel)
    if ((audio.currentTime || 0) * 1000 >= buttonAt - 30 || !audioEnabled) {
      setConsultReady(true);
    }

    return () => clearInterval(poll);
  }, [state, audio, audioEnabled]);

  /** Fin d'écriture du dialogue ≠ autorisation de scène (horloge audio = maître). */
  const onDialogueTypingDone = useCallback(() => {
    if (abortedRef.current) return;
    setDialoguePhase((p) => (p < 1 ? p : p));
  }, []);

  const consultIntelligence = useCallback(() => {
    if (abortedRef.current) return;
    stopAudio();
    go(TRINITY_STATES.EXIT_TRANSITION);
    timersRef.current.push(setTimeout(() => completeToHome(), EXIT_TRANSITION_MS));
  }, [completeToHome, go, stopAudio]);

  useEffect(() => {
    audio.setVolume(volume);
  }, [audio, volume]);

  useEffect(() => {
    abortedRef.current = false;
    return () => {
      abortedRef.current = true;
      clearSchedulers();
      audio.stop();
    };
  }, [audio, clearSchedulers]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        skip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [skip]);

  return {
    state,
    path,
    authPhase,
    simStep,
    trainStep,
    discussStep,
    reconnectPhase,
    dialoguePhase,
    disconnectReady,
    personalCode,
    interactionReveal,
    matrixActive,
    consultReady,
    audioError,
    usingPlaceholders,
    audioManager: audio,
    startProgram,
    submitPersonalCode,
    startTraining,
    startDiscuss,
    onTrainStepDone,
    onDiscussStepDone,
    onSimStepDone,
    onSimFinalTypingDone,
    confirmDisconnect,
    continuePressure,
    triggerSystemCrash,
    submitReconnectCode,
    onReconnectIntroDone,
    onReconnectConfirmDone,
    onAppearanceDone,
    onDialogueTypingDone,
    consultIntelligence,
    setReconnectPhase,
    skip,
    continueWithoutAudio: () => {
      if (abortedRef.current) return;
      setAudioError(null);
      if (state === TRINITY_STATES.INITIALIZATION) {
        welcomeFallbackArmed.current = false;
        go(TRINITY_STATES.PERSONAL_CODE);
      } else if (state === TRINITY_STATES.AUTHENTICATION) {
        go(TRINITY_STATES.TRAINING_SELECTION);
      } else if (state === TRINITY_STATES.TRAINING_SEQUENCE) {
        trainVisualDoneRef.current = true;
        trainAudioDoneRef.current = true;
        tryFinishTraining();
      } else if (state === TRINITY_STATES.DISCUSS_SPRINOIR) {
        go(TRINITY_STATES.INTERACTION_LEVEL_1);
      } else if (state === TRINITY_STATES.CRASH_RAIN) {
        completeToHome();
      }
    },
  };
}
