import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { TRINITY_STATES } from './states';
import {
  AUTHENTICATION_SEQUENCE,
  FINAL_SIMULATION_SEQUENCE,
  PERSONAL_CODE_SEQUENCE,
  TRAINING_SELECTION_SEQUENCE,
  TRAINING_SEQUENCE,
  WELCOME_SEQUENCE,
} from './sequences';
import { resolveTrinityAsset, trinityAssetUrl } from './assets';
import Typewriter from './Typewriter';
import PersonalCodeInput from './PersonalCodeInput';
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

const ASSET_IDS = ['helicopter', 'sniper', 'welcome', 'init', 'login', 'train', 'simulation'];

export default function TrinityTutorial({
  audioEnabled = true,
  volume = 1,
  reduceMotion = false,
  autoPlay = false,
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
    onFinished,
    onSkip,
  });

  const { urls, placeholders } = useAssetUrls(ASSET_IDS);
  const [codeReady, setCodeReady] = useState(false);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    if (machine.state === TRINITY_STATES.PERSONAL_CODE) setCodeReady(false);
  }, [machine.state]);

  const exiting = machine.state === TRINITY_STATES.EXIT_TRANSITION;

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
                reducedMotion={prefersReduced}
                lines={[{ text: WELCOME_SEQUENCE.initText, className: 'loading-text' }]}
              />
            )}
          </div>
        )}

        {machine.state === TRINITY_STATES.PERSONAL_CODE && (
          <div className="login-container">
            <Typewriter
              key="personal-intro"
              reducedMotion={prefersReduced}
              lines={PERSONAL_CODE_SEQUENCE.lines}
              onTypingDone={() => setCodeReady(true)}
            />
            {codeReady && (
              <PersonalCodeInput
                fields={PERSONAL_CODE_SEQUENCE.digitCount}
                onComplete={machine.submitPersonalCode}
              />
            )}
          </div>
        )}

        {machine.state === TRINITY_STATES.AUTHENTICATION && (
          <div className="login-container">
            {machine.authPhase === 1 && (
              <Typewriter
                key="auth-1"
                reducedMotion={prefersReduced}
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
                reducedMotion={prefersReduced}
                lines={[
                  {
                    text: AUTHENTICATION_SEQUENCE.authorizedText,
                    className: 'login-title',
                  },
                  { delayMs: AUTHENTICATION_SEQUENCE.authorizedDelayMs },
                ]}
              />
            )}
          </div>
        )}

        {machine.state === TRINITY_STATES.TRAINING_SELECTION && (
          <div className="training-select-container">
            <button
              type="button"
              className="submit-btn"
              onClick={machine.startTraining}
            >
              {TRAINING_SELECTION_SEQUENCE.buttonLabel}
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
                  reducedMotion={prefersReduced}
                  lines={step.lines}
                  onTypingDone={machine.onTrainStepDone}
                />
              );
            })}
          </div>
        )}

        {(machine.state === TRINITY_STATES.FINAL_SIMULATION ||
          machine.state === TRINITY_STATES.EXIT_TRANSITION) && (
          <div className="simulation-container">
            {!machine.disconnectReady &&
              FINAL_SIMULATION_SEQUENCE.steps.map((step) => {
                if (machine.simStep !== step.id) return null;
                const lines = step.lines.map((line) => {
                  if (line.image === 'helicopter') {
                    return { ...line, imageUrl: urls.helicopter };
                  }
                  if (line.image === 'sniper') {
                    return { ...line, imageUrl: urls.sniper };
                  }
                  return line;
                });
                return (
                  <Typewriter
                    key={`sim-${step.id}`}
                    reducedMotion={prefersReduced}
                    lines={lines}
                    onTypingDone={() => {
                      if (step.showDisconnectButton) {
                        machine.onSimFinalTypingDone();
                      } else {
                        machine.onSimStepDone();
                      }
                    }}
                  />
                );
              })}
            {machine.disconnectReady && (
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
                {autoPlay && <p className="trinity-auto-hint">Mode automatique…</p>}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(content, document.body);
}
