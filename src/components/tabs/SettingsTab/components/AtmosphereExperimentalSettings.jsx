import React, { useCallback, useEffect, useState } from 'react';
import Card, { CardHeader, CardTitle, CardContent } from '../../../ui/Card';
import { settingsTheme as settingsUi } from '../settingsThemeClasses';
import {
  parseAtmosphereShortcut,
  readExperimentalPrefs,
  resetExperimentalPrefs,
  saveExperimentalPrefs
} from '../../../../dev/atmosphereLab/boot/atmosphereBootFlags.js';
import {
  loadUnlockAppearance,
  saveUnlockAppearance
} from '../../../../dev/atmosphereLab/unlock/unlockAppearanceStore.js';

/**
 * Réglages expérimentaux Atmosphere (SPEC §14–15).
 * Flags réversibles seulement : l’écran historique, le Welcome Gate et App Lock
 * de production restent en place. Aucun de ces interrupteurs n’accorde d’autorisation.
 */
export default function AtmosphereExperimentalSettings() {
  const [prefs, setPrefs] = useState(() => readExperimentalPrefs());
  const [shortcutDraft, setShortcutDraft] = useState(() => readExperimentalPrefs().shortcut || '');
  const [shortcutError, setShortcutError] = useState('');

  const reload = useCallback(() => {
    const next = readExperimentalPrefs();
    setPrefs(next);
    setShortcutDraft(next.shortcut || '');
  }, []);

  useEffect(() => {
    const onFlags = () => reload();
    window.addEventListener('momentum:atmosphere-flags', onFlags);
    window.addEventListener('storage', onFlags);
    return () => {
      window.removeEventListener('momentum:atmosphere-flags', onFlags);
      window.removeEventListener('storage', onFlags);
    };
  }, [reload]);

  const applyUnlockLook = (next) => {
    const current = loadUnlockAppearance();
    if (next.unlockButton || next.pinPanel) {
      const snapshot = next.unlockSnapshot || current;
      saveUnlockAppearance({
        ...current,
        modelId: next.unlockButton ? 'U02' : (snapshot.modelId || 'U10'),
        legacyFidelity: next.unlockButton ? false : snapshot.modelId === 'U10' || snapshot.legacyFidelity !== false,
        pinPresentation: next.pinPanel ? 'glass' : 'legacy'
      });
      return snapshot;
    }
    if (next.unlockSnapshot) {
      saveUnlockAppearance(next.unlockSnapshot);
    }
    return next.unlockSnapshot || null;
  };

  const commit = (partial) => {
    const merged = { ...prefs, ...partial };
    let unlockSnapshot = prefs.unlockSnapshot;
    if ((partial.unlockButton || partial.pinPanel) && !unlockSnapshot) {
      unlockSnapshot = loadUnlockAppearance();
    }
    if (partial.unlockButton === false && partial.pinPanel !== true && !merged.pinPanel && !merged.unlockButton) {
      applyUnlockLook({ ...merged, unlockSnapshot });
      unlockSnapshot = undefined;
    } else if (partial.unlockButton != null || partial.pinPanel != null) {
      unlockSnapshot = applyUnlockLook({ ...merged, unlockSnapshot }) || unlockSnapshot;
    }
    const saved = saveExperimentalPrefs({
      ...partial,
      unlockSnapshot: unlockSnapshot || null
    });
    setPrefs(saved);
  };

  const onShortcut = () => {
    const spec = shortcutDraft.trim();
    if (!spec) {
      commit({ shortcut: '' });
      setShortcutError('');
      return;
    }
    if (!parseAtmosphereShortcut(spec)) {
      setShortcutError('Format : Alt+Shift+A (un modificateur Alt, Ctrl ou Meta est requis).');
      return;
    }
    setShortcutError('');
    commit({ shortcut: spec });
  };

  const onReset = () => {
    if (prefs.unlockSnapshot) saveUnlockAppearance(prefs.unlockSnapshot);
    resetExperimentalPrefs();
    reload();
    setShortcutError('');
  };

  const toggleClass = (on) => (on ? settingsUi.btnPrimary : settingsUi.btnSecondary);

  return (
    <Card variant="settings">
      <CardHeader variant="settings">
        <CardTitle tone="settings" className="normal-case tracking-normal">
          Atmosphere — expérimental
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-4 text-sm text-red-100/80">
          Choix réversibles pour comparer Atmosphere à l’écran historique. Ils ne remplacent pas
          le Welcome Gate ni le verrouillage de production, et n’accordent aucun accès.
        </p>
        <div className="space-y-3">
          <div>
            <p className="mb-1 text-xs text-red-100/70">Écran au démarrage (localhost)</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={toggleClass(prefs.screen !== 'atmosphere')}
                onClick={() => commit({ screen: 'historical' })}
              >
                Écran historique
              </button>
              <button
                type="button"
                className={toggleClass(prefs.screen === 'atmosphere')}
                onClick={() => commit({ screen: 'atmosphere' })}
              >
                Atmosphere expérimental
              </button>
            </div>
          </div>
          <button
            type="button"
            className={`${toggleClass(prefs.loading)} w-full sm:w-auto`}
            onClick={() => commit({ loading: !prefs.loading })}
          >
            Chargement Studio : {prefs.loading ? 'expérimental' : 'historique'}
          </button>
          <button
            type="button"
            className={`${toggleClass(prefs.unlockButton)} w-full sm:w-auto`}
            onClick={() => commit({ unlockButton: !prefs.unlockButton })}
          >
            Bouton Déverrouiller : {prefs.unlockButton ? 'expérimental (Lab)' : 'historique (Lab)'}
          </button>
          <button
            type="button"
            className={`${toggleClass(prefs.pinPanel)} w-full sm:w-auto`}
            onClick={() => commit({ pinPanel: !prefs.pinPanel })}
          >
            Panneau PIN : {prefs.pinPanel ? 'verre expérimental' : 'historique'}
          </button>
          <button
            type="button"
            className={`${toggleClass(prefs.quickAccess)} w-full sm:w-auto`}
            onClick={() => commit({ quickAccess: !prefs.quickAccess })}
          >
            Accès rapide : {prefs.quickAccess ? 'bouton Atmosphere' : 'masqué'}
          </button>
          <div>
            <label className="mb-1 block text-xs text-red-100/70" htmlFor="atm-experimental-shortcut">
              Raccourci d’accès rapide (ignoré dans un champ de texte)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="atm-experimental-shortcut"
                className="min-w-[12rem] flex-1 rounded-md border border-red-900/40 bg-black/40 px-3 py-2 text-sm text-red-50"
                value={shortcutDraft}
                placeholder="Alt+Shift+A"
                onChange={(e) => setShortcutDraft(e.target.value)}
              />
              <button type="button" className={settingsUi.btnSecondary} onClick={onShortcut}>
                Enregistrer le raccourci
              </button>
            </div>
            {shortcutError ? <p className="mt-1 text-xs text-red-300">{shortcutError}</p> : null}
          </div>
          <button type="button" className={`${settingsUi.btnSecondary} w-full sm:w-auto`} onClick={onReset}>
            Revenir aux flags historiques
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
