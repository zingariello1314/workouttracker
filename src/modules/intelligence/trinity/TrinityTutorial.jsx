import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { TRINITY_STATES } from './states';
import {
  AUTHENTICATION_SEQUENCE,
  DISCUSS_SPRINOIR_SEQUENCE,
  FINAL_DIALOGUE_SEQUENCE,
  FINAL_SIMULATION_SEQUENCE,
  PERSONAL_CODE_SEQUENCE,
  RECONNECT_SEQUENCE,
  TRAINING_SELECTION_SEQUENCE,
  TRAINING_SEQUENCE,
  WELCOME_SEQUENCE,
} from './sequences';
import { resolveTrinityAsset, trinityAssetUrl } from './assets';
import Typewriter from './Typewriter';
import { applyOverridesToLines } from './timelineOverrides';
import PersonalCodeInput from './PersonalCodeInput';
import MatrixRain from './MatrixRain';
import InteractionStage from './InteractionStage';
import { useTrinityMachine } from './useTrinityMachine';
import './trinity.css';

function useAssetUrls(ids) {
  const [urls, setUrls] = useState(() =>
    Object.fromEntries(ids.map((id) => [id, trinityAssetUrl(id)]))
  );
  const [placeholders, setPlaceholders] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next = {};
      let anyPh = false;
      for (const id of ids) {
        const r = await resolveTrinityAsset(id);
        next[id] = r.url || trinityAssetUrl(id);
        if (r.isPlaceholder || r.missing) anyPh = true;
      }
      if (!cancelled) {
        setUrls(next);
        setPlaceholders(anyPh);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ids]);

  return { urls, placeholders };
}

const ASSET_IDS = [
  'helicopter',
  'sniper',
  'welcome',
  'init',
  'login',
  'train',
  'simulation',
  'crash',
  'hillzEnd',
  'interaction',
  'trinityFace',
  'manuel',
  'laylowdraw',
  'sprinoirdraw',
  'body',
  'trinitydraw',
];

export default function TrinityTutorial({
  audioEnabled = true,
  volume = 1,
  reduceMotion = false,
  autoPlay = false,
  syncOffsetMs = 0,
  forcedPath = null,
  onFinished,
  onSkip,
}) {
  const prefersReduced =
    reduceMotion ||
    (typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  const machine = useTrinityMachine({
    audioEnabled,
    volume,
    autoPlay,
    forcedPath,
    onFinished,
    onSkip,
  });

  const { urls, placeholders } = useAssetUrls(ASSET_IDS);
  const [codeReady, setCodeReady] = useState(false);
  const [reconnectCodeReady, setReconnectCodeReady] = useState(false);

  const getMediaTime = useCallback(() => machine.audioManager?.currentTime ?? 0, [machine.audioManager]);
  const isMediaPaused = useCallback(() => {
    const a = machine.audioManager?._audio;
    if (!a || !audioEnabled) return false;
    return a.paused && !a.ended;
  }, [machine.audioManager, audioEnabled]);

  const twProps = useMemo(
    () => ({
      reducedMotion: prefersReduced,
      syncOffsetMs,
      getMediaTime: audioEnabled ? getMediaTime : null,
      isMediaPaused: audioEnabled ? isMediaPaused : null,
    }),
    [prefersReduced, syncOffsetMs, audioEnabled, getMediaTime, isMediaPaused]
  );

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    if (machine.state === TRINITY_STATES.PERSONAL_CODE) setCodeReady(false);
    if (machine.state === TRINITY_STATES.RECONNECT) {
      setReconnectCodeReady(false);
      machine.setReconnectPhase?.(0);
    }
  }, [machine.state]); // eslint-disable-line react-hooks/exhaustive-deps

  const exiting = machine.state === TRINITY_STATES.EXIT_TRANSITION;
  /** Pluie Matrix : horloge audio (matrixAtMs), pas dès le début du dialogue. */
  const showMatrixSoft =
    machine.matrixActive || machine.state === TRINITY_STATES.FINAL_REVEAL;

  const discussStep = DISCUSS_SPRINOIR_SEQUENCE.steps[machine.discussStep];
  /** Toutes les répliques sur une seule horloge — pas de remount à chaque step (anti-dérive). */
  const discussAllLines = useMemo(
    () =>
      applyOverridesToLines(
        DISCUSS_SPRINOIR_SEQUENCE.steps.flatMap((s) => s.lines),
        'hillz-end'
      ),
    []
  );

  /** Simulation : une seule horloge + GIFs en atMs absolus (anti-étirement / remount). */
  const simulationAllLines = useMemo(() => {
    const base = FINAL_SIMULATION_SEQUENCE.steps.flatMap((step) =>
      step.lines.map((line) => {
        if (line.image === 'helicopter') {
          return { ...line, imageUrl: urls.helicopter };
        }
        if (line.image === 'sniper') {
          return { ...line, imageUrl: urls.sniper };
        }
        return line;
      })
    );
    return applyOverridesToLines(base, 'simulation');
  }, [urls.helicopter, urls.sniper]);

  const content = (
    <div
      className={`trinity-immersive${exiting ? ' trinity-exiting' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Didacticiel TRINITY"
    >
      <button
        type="button"
        className="trinity-skip"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          machine.skip();
        }}
      >
        Passer l&apos;introduction
      </button>

      {(placeholders || machine.usingPlaceholders) && (
        <div className="trinity-asset-banner">
          Ressources de remplacement / locales — pas les originaux distribués.
        </div>
      )}

      {machine.audioError && (
        <div className="trinity-asset-banner" style={{ bottom: 40, opacity: 0.85 }}>
          {machine.audioError}{' '}
          <button
            type="button"
            className="trinity-skip"
            style={{ position: 'static' }}
            onClick={machine.continueWithoutAudio}
          >
            Continuer
          </button>
        </div>
      )}

      {machine.state === TRINITY_STATES.CRASH_RAIN && (
        <MatrixRain active reducedMotion={prefersReduced} />
      )}

      {showMatrixSoft && (
        <MatrixRain
          active
          reducedMotion={prefersReduced}
          opacity={FINAL_DIALOGUE_SEQUENCE.matrixOpacity}
          className="trinity-matrix-soft"
        />
      )}

      <div className="trinity-stage">
        {(machine.state === TRINITY_STATES.WELCOME ||
          machine.state === TRINITY_STATES.INITIALIZATION) && (
          <div className="loading-container">
            {machine.state === TRINITY_STATES.WELCOME && (
              <>
                <p className="loading-title">{WELCOME_SEQUENCE.title}</p>
                <button
                  type="button"
                  className="btn-exec"
                  onClick={machine.startProgram}
                >
                  {WELCOME_SEQUENCE.execLabel}
                </button>
              </>
            )}
            {machine.state === TRINITY_STATES.INITIALIZATION && (
              <Typewriter
                key="init-text"
                {...twProps}
                lines={
                  WELCOME_SEQUENCE.lines || [
                    { text: WELCOME_SEQUENCE.initText, className: 'loading-text' },
                  ]
                }
              />
            )}
          </div>
        )}

        {machine.state === TRINITY_STATES.PERSONAL_CODE && (
          <div className="login-container">
            <Typewriter
              key="personal-intro"
              {...twProps}
              lines={PERSONAL_CODE_SEQUENCE.lines}
              onTypingDone={() => setCodeReady(true)}
            />
            {codeReady && (
              <PersonalCodeInput
                fields={PERSONAL_CODE_SEQUENCE.digitCount}
                onComplete={(code) => machine.submitPersonalCode(code)}
              />
            )}
          </div>
        )}

        {machine.state === TRINITY_STATES.AUTHENTICATION && (
          <div className="login-container">
            {AUTHENTICATION_SEQUENCE.lines?.length ? (
              <Typewriter
                key="auth-clock"
                {...twProps}
                lines={applyOverridesToLines(
                  AUTHENTICATION_SEQUENCE.lines,
                  'login'
                )}
              />
            ) : (
              <>
                {machine.authPhase === 1 && (
                  <Typewriter
                    key="auth-1"
                    {...twProps}
                    lines={[
                      {
                        text: AUTHENTICATION_SEQUENCE.authenticatingText,
                        className: 'login-title',
                      },
                    ]}
                  />
                )}
                {machine.authPhase === 2 && (
                  <Typewriter
                    key="auth-2"
                    {...twProps}
                    lines={[
                      {
                        text: AUTHENTICATION_SEQUENCE.authorizedText,
                        className: 'login-title',
                      },
                      { delayMs: AUTHENTICATION_SEQUENCE.authorizedDelayMs },
                    ]}
                  />
                )}
              </>
            )}
          </div>
        )}

        {machine.state === TRINITY_STATES.TRAINING_SELECTION && (
          <div className="training-select-container training-select-dual">
            <button
              type="button"
              className="submit-btn"
              onClick={machine.startTraining}
            >
              {TRAINING_SELECTION_SEQUENCE.trainingLabel}
            </button>
            <button
              type="button"
              className="submit-btn"
              onClick={machine.startDiscuss}
            >
              {TRAINING_SELECTION_SEQUENCE.discussLabel}
            </button>
            {autoPlay && <p className="trinity-auto-hint">Mode automatique…</p>}
          </div>
        )}

        {machine.state === TRINITY_STATES.TRAINING_SEQUENCE && (
          <div className="train-container">
            {TRAINING_SEQUENCE.steps.map((step, index) => {
              const stepNum = index + 1;
              if (machine.trainStep !== stepNum) return null;
              return (
                <Typewriter
                  key={`train-${stepNum}`}
                  {...twProps}
                  lines={step.lines}
                  onTypingDone={machine.onTrainStepDone}
                />
              );
            })}
          </div>
        )}

        {machine.state === TRINITY_STATES.DISCUSS_SPRINOIR && discussStep && (
          <div className="discussion-container">
            <div className="discussion-content">
              {discussStep.speaker === 'user' && (
                <img
                  src={urls.laylowdraw}
                  alt=""
                  className="draw-icon"
                />
              )}
              {discussStep.speaker === 'spri' && (
                <img
                  src={urls.sprinoirdraw}
                  alt=""
                  className="draw-icon"
                />
              )}
              <div className="discussion-text">
                <Typewriter
                  key="discuss-sprinoir-clock"
                  {...twProps}
                  lines={discussAllLines}
                  onTypingDone={machine.onDiscussStepDone}
                />
              </div>
            </div>
          </div>
        )}

        {machine.state === TRINITY_STATES.INTERACTION_LEVEL_1 && (
          <InteractionStage
            bodyUrl={urls.body}
            reveal={machine.interactionReveal}
            personalCode={machine.personalCode || '•••'}
            onCrash={machine.triggerSystemCrash}
          />
        )}

        {(machine.state === TRINITY_STATES.FINAL_SIMULATION ||
          (machine.state === TRINITY_STATES.EXIT_TRANSITION &&
            machine.path !== 'discuss')) && (
          <div className="simulation-container">
            {!machine.disconnectReady && (
              <Typewriter
                key="simulation-clock"
                {...twProps}
                lines={simulationAllLines}
                onTypingDone={machine.onSimFinalTypingDone}
              />
            )}
            {machine.disconnectReady &&
              machine.state === TRINITY_STATES.FINAL_SIMULATION && (
                <>
                  <p className="simulation-title">D&apos;accord.</p>
                  <p className="simulation-title">Choix confirmé</p>
                  <button
                    type="button"
                    className="submit-btn"
                    onClick={machine.confirmDisconnect}
                  >
                    {FINAL_SIMULATION_SEQUENCE.steps[6].disconnectLabel}
                  </button>
                  {autoPlay && (
                    <p className="trinity-auto-hint">Mode automatique…</p>
                  )}
                </>
              )}
          </div>
        )}

        {machine.state === TRINITY_STATES.CRASH_RAIN && (
          <div className="crash-container" aria-live="polite">
            <p className="crash-hint">Déconnexion…</p>
          </div>
        )}

        {machine.state === TRINITY_STATES.RECONNECT && (
          <div className="trinity-face-container">
            {machine.reconnectPhase <= 1 && (
              <>
                <Typewriter
                  key="reconnect-intro"
                  {...twProps}
                  lines={applyOverridesToLines(
                    RECONNECT_SEQUENCE.introLines,
                    'trinity-face'
                  )}
                  onTypingDone={() => {
                    setReconnectCodeReady(true);
                    machine.onReconnectIntroDone?.();
                  }}
                />
                {(reconnectCodeReady || machine.reconnectPhase >= 1) && (
                  <PersonalCodeInput
                    fields={3}
                    onComplete={(code) => machine.submitReconnectCode(code)}
                  />
                )}
              </>
            )}
            {machine.reconnectPhase === 2 && (
              <Typewriter
                key="reconnect-confirm"
                {...twProps}
                lines={applyOverridesToLines(
                  RECONNECT_SEQUENCE.reconnectConfirmLines,
                  'trinity-face'
                )}
                onTypingDone={machine.onReconnectConfirmDone}
              />
            )}
          </div>
        )}

        {machine.state === TRINITY_STATES.TRINITY_APPEARANCE && (
          <div className="trinity-face-container">
            <img
              src={urls.trinitydraw}
              alt="Trinity"
              className="trinity-icon cover-float"
            />
            <Typewriter
              key="appearance"
              {...twProps}
              lines={applyOverridesToLines(
                RECONNECT_SEQUENCE.appearanceLines,
                'trinity-face'
              )}
              onTypingDone={machine.onAppearanceDone}
            />
          </div>
        )}

        {machine.state === TRINITY_STATES.FINAL_DIALOGUE && (
          <div className="menu-content-container">
            <Typewriter
              key="final-dialogue-clock"
              {...twProps}
              lines={applyOverridesToLines(
                FINAL_DIALOGUE_SEQUENCE.dialogueLines,
                'manuel'
              )}
              onTypingDone={machine.onDialogueTypingDone}
            />
          </div>
        )}

        {machine.state === TRINITY_STATES.FINAL_REVEAL && (
          <div className="menu-content-container menu-reveal">
            <Typewriter
              key="final-reveal-clock"
              {...twProps}
              lines={applyOverridesToLines(
                FINAL_DIALOGUE_SEQUENCE.revealLines,
                'manuel'
              )}
              onTypingDone={() => {}}
            />
            {machine.consultReady && (
              <button
                type="button"
                className="submit-btn"
                onClick={machine.consultIntelligence}
              >
                {FINAL_DIALOGUE_SEQUENCE.consultLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(content, document.body);
}
