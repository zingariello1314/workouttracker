import { useCallback, useEffect, useRef, useState } from 'react';
import { TRINITY_STATES, canTransition } from './states';
import { getTrinityAudioManager } from './TrinityAudioManager';
import {
  AUTHENTICATION_SEQUENCE,
  EXIT_TRANSITION_MS,
  FINAL_SIMULATION_SEQUENCE,
  TRAINING_SELECTION_SEQUENCE,
  TRAINING_SEQUENCE,
  WELCOME_SEQUENCE,
} from './sequences';

/**
 * Machine à états TRINITY.
 * Train / simulation : audio en parallèle + avancement par typewriter+Delay (réf. HAR).
 */
export function useTrinityMachine({
  audioEnabled = true,
  volume = 1,
  autoPlay = false,
  onFinished,
  onSkip,
}) {
  const [state, setState] = useState(TRINITY_STATES.WELCOME);
  const [authPhase, setAuthPhase] = useState(-1);
  const [simStep, setSimStep] = useState(1);
  const [trainStep, setTrainStep] = useState(1);
  const [audioError, setAudioError] = useState(null);
  const [usingPlaceholders, setUsingPlaceholders] = useState(false);
  const [disconnectReady, setDisconnectReady] = useState(false);

  const timersRef = useRef([]);
  const audio = useRef(getTrinityAudioManager()).current;
  const finishedRef = useRef(onFinished);
  const skipRef = useRef(onSkip);
  const welcomeFallbackArmed = useRef(false);
  const abortedRef = useRef(false);
  const trainVisualDoneRef = useRef(false);
  const trainAudioDoneRef = useRef(false);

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
    // Appeler immédiatement la sortie parent (ne pas dépendre d'un autre rendu)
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

  const submitPersonalCode = useCallback(async () => {
    if (abortedRef.current) return;
    stopAudio();
    setAuthPhase(1);
    go(TRINITY_STATES.AUTHENTICATION);
    await play(AUTHENTICATION_SEQUENCE.audio);
    if (abortedRef.current) return;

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
  }, [go, play, stopAudio]);

  const startTraining = useCallback(() => {
    if (abortedRef.current) return;
    stopAudio();
    setTrainStep(1);
    trainVisualDoneRef.current = false;
    trainAudioDoneRef.current = false;
    go(TRINITY_STATES.TRAINING_SEQUENCE);
  }, [go, stopAudio]);

  useEffect(() => {
    if (state !== TRINITY_STATES.TRAINING_SELECTION) return undefined;
    if (!autoPlay || abortedRef.current) return undefined;
    const t = setTimeout(() => startTraining(), TRAINING_SELECTION_SEQUENCE.autoAdvanceMs);
    timersRef.current.push(t);
    return undefined;
  }, [state, autoPlay, startTraining]);

  const tryFinishTraining = useCallback(() => {
    if (abortedRef.current) return;
    if (!trainVisualDoneRef.current) return;
    // Si audio encore en cours, attendre ended ; sinon enchaîner
    if (audioEnabled && getTrinityAudioManager().currentId === 'train' && !trainAudioDoneRef.current) {
      return;
    }
    stopAudio();
    setSimStep(1);
    setDisconnectReady(false);
    go(TRINITY_STATES.FINAL_SIMULATION);
  }, [audioEnabled, go, stopAudio]);

  // Train : audio + étapes typewriter (comme le site d'origine)
  useEffect(() => {
    if (state !== TRINITY_STATES.TRAINING_SEQUENCE) return undefined;
    if (abortedRef.current) return undefined;
    trainVisualDoneRef.current = false;
    trainAudioDoneRef.current = false;

    play('train', {
      onEnded: () => {
        trainAudioDoneRef.current = true;
        tryFinishTraining();
      },
    });

    return undefined;
  }, [state, play, tryFinishTraining]);

  const onTrainStepDone = useCallback(() => {
    if (abortedRef.current) return;
    setTrainStep((s) => {
      const last = TRAINING_SEQUENCE.steps.length;
      if (s >= last) {
        trainVisualDoneRef.current = true;
        tryFinishTraining();
        // Filet : si ended audio ne vient jamais
        timersRef.current.push(
          setTimeout(() => {
            if (abortedRef.current) return;
            trainAudioDoneRef.current = true;
            tryFinishTraining();
          }, 3000)
        );
        return s;
      }
      return s + 1;
    });
  }, [tryFinishTraining]);

  // Simulation : audio + étapes typewriter
  useEffect(() => {
    if (state !== TRINITY_STATES.FINAL_SIMULATION) return undefined;
    if (abortedRef.current) return undefined;
    setSimStep(1);
    setDisconnectReady(false);
    play('simulation');
    return undefined;
  }, [state, play]);

  const onSimStepDone = useCallback(() => {
    if (abortedRef.current) return;
    setSimStep((s) => {
      const last = FINAL_SIMULATION_SEQUENCE.steps.length;
      if (s >= last) {
        setDisconnectReady(true);
        return s;
      }
      const next = s + 1;
      if (next >= last) {
        // dernière étape encore affichée via simStep
      }
      return next;
    });
  }, []);

  // Quand on entre sur l'étape 7, marquer disconnect après typing (géré côté UI via onTypingDone)
  const onSimFinalTypingDone = useCallback(() => {
    if (abortedRef.current) return;
    setDisconnectReady(true);
  }, []);

  const confirmDisconnect = useCallback(() => {
    if (abortedRef.current) return;
    stopAudio();
    go(TRINITY_STATES.EXIT_TRANSITION);
    timersRef.current.push(setTimeout(() => completeToHome(), EXIT_TRANSITION_MS));
  }, [completeToHome, go, stopAudio]);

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

  useEffect(() => {
    audio.setVolume(volume);
  }, [audio, volume]);

  // Nettoyage uniquement au démontage du didacticiel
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
    authPhase,
    simStep,
    trainStep,
    disconnectReady,
    audioError,
    usingPlaceholders,
    startProgram,
    submitPersonalCode,
    startTraining,
    onTrainStepDone,
    onSimStepDone,
    onSimFinalTypingDone,
    confirmDisconnect,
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
      }
    },
  };
}
