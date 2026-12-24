import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Card, { CardHeader, CardTitle, CardContent } from '../../../ui/Card';
import { settingsTheme as S } from '../settingsThemeClasses';
import { useAuth } from '../../../../context/AuthContext';
import { useAppLock } from '../../../../context/AppLockContext';
import {
  readLockScreenChoice,
  readSurfacePrefs,
  saveLockScreenChoice,
  saveSurfacePrefs
} from '../../../../services/atmosphere/atmosphereLockPrefs';
import {
  describeScenePackLocation,
  exportScenePackJson,
  getActiveScene,
  importScenePackForUser,
  listSceneRecoveryCandidates,
  loadScenePack,
  recoverGlobalPackForUser,
  recoverScenePackFromKey,
  saveScenePack
} from '../../../../dev/atmosphereLab/sceneStore';
import {
  loadWallpaperCatalog,
  resolveWallpaperEntry
} from '../../../../dev/atmosphereLab/wallpaperCatalog';
import { siblingLoopbackOrigin } from '../../../../dev/atmosphereLab/atmosphereOrigin';
import { openAtmosphereStudio } from '../../../../dev/atmosphereLab/boot/AtmosphereStudioHost.jsx';

function thumbForScene(scene, catalog) {
  const id = scene?.background?.mediaIds?.[0];
  if (!id || !catalog) return null;
  const entry = resolveWallpaperEntry(id, catalog);
  return entry?.thumb || entry?.src || null;
}

function protectionLabel(mode) {
  if (mode === 'pin4') return 'PIN à 4 chiffres';
  if (mode === 'pin6') return 'PIN à 6 chiffres';
  if (mode === 'alphanumeric') return 'code texte';
  return 'aucun verrouillage';
}

function scrollToAppLockSettings() {
  const target = document.getElementById('app-lock-settings') || document.getElementById('settings-verrou');
  target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function AtmosphereLockSettings() {
  const { currentUser } = useAuth();
  const { lockReady, hydrated, record } = useAppLock();
  const userId = currentUser?.id || null;
  const lockHydrating = Boolean(userId) && !hydrated;
  const atmosphereAvailable = Boolean(userId) && !lockHydrating;

  const [screen, setScreen] = useState(() => readLockScreenChoice(userId));
  const [prefs, setPrefs] = useState(() => readSurfacePrefs(userId));
  const [pack, setPack] = useState(() => loadScenePack({ userId }));
  const [catalog, setCatalog] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(null);
  const fileRef = React.useRef(null);

  const reload = useCallback(() => {
    setScreen(readLockScreenChoice(userId));
    setPrefs(readSurfacePrefs(userId));
    setPack(loadScenePack({ userId }));
  }, [userId]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    const onChange = () => reload();
    window.addEventListener('momentum:atmosphere-lock-prefs', onChange);
    window.addEventListener('momentum:atmosphere-scenes', onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener('momentum:atmosphere-lock-prefs', onChange);
      window.removeEventListener('momentum:atmosphere-scenes', onChange);
      window.removeEventListener('storage', onChange);
    };
  }, [reload]);

  useEffect(() => {
    let cancelled = false;
    loadWallpaperCatalog({ userId }).then((c) => {
      if (!cancelled) setCatalog(c);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const active = useMemo(() => getActiveScene(pack), [pack]);
  const location = describeScenePackLocation(userId);
  const sibling = siblingLoopbackOrigin();
  const recoverable = userId ? listSceneRecoveryCandidates(userId)[0] || null : null;

  useEffect(() => {
    if (!lockHydrating) {
      setErr((current) =>
        current && /chargement du verrouillage/i.test(current) ? '' : current
      );
    }
  }, [lockHydrating]);

  const persistScreen = (next) => {
    setErr('');
    setMsg('');
    if (!userId) {
      setErr('Connectez-vous pour choisir l’écran de verrouillage.');
      return;
    }
    if (next === 'atmosphere' && lockHydrating) {
      setErr('Le verrouillage est encore en cours de chargement. Réessayez dans un instant.');
      return;
    }
    setSaving(true);
    try {
      const saved = saveLockScreenChoice(userId, next);
      setScreen(saved);
      setPrefs(readSurfacePrefs(userId));
      setMsg(
        saved === 'atmosphere'
          ? lockReady
            ? 'Momentum Atmosphere est maintenant l’apparence du verrouillage sécurisé.'
            : 'Momentum Atmosphere est maintenant votre écran immersif. Sans code, un clic suffit pour entrer. Ce n’est pas un verrouillage.'
          : 'L’écran de verrouillage historique est rétabli. Vos scènes sont conservées.'
      );
    } catch {
      setErr('Impossible d’enregistrer ce choix. Réessayez.');
    } finally {
      setSaving(false);
    }
  };

  const persistSurfaces = (partial) => {
    setErr('');
    setMsg('');
    if (!userId) {
      setErr('Connectez-vous pour choisir les surfaces Atmosphere.');
      return;
    }
    try {
      const saved = saveSurfacePrefs(userId, partial);
      setPrefs(saved);
      setScreen(saved.screen);
      setMsg('Choix des surfaces enregistré. Il sera appliqué au prochain démarrage ou verrouillage.');
    } catch {
      setErr('Impossible d’enregistrer ce choix. Réessayez.');
    }
  };

  const selectScene = (sceneId) => {
    setErr('');
    setMsg('');
    try {
      const saved = saveScenePack({ ...pack, activeSceneId: sceneId }, { userId });
      setPack(saved);
      setMsg('Scène active enregistrée. Elle sera utilisée sur les surfaces Atmosphere.');
    } catch {
      setErr('Impossible d’enregistrer la scène active.');
    }
  };

  const selectSurfaceScene = (surface, sceneId) => {
    persistSurfaces({ scenes: { [surface]: sceneId } });
  };

  const downloadBackup = () => {
    const json = exportScenePackJson(userId);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `momentum-atmosphere-scenes-${userId || 'local'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const applyImport = (text, overwrite) => {
    try {
      const saved = importScenePackForUser(userId, text, { overwrite });
      setPack(saved);
      setConflict(null);
      setMsg('Scènes importées. Vérifiez la scène active puis enregistrez si besoin.');
    } catch (e) {
      if (e?.code === 'scene_conflict' || e?.message === 'scene_conflict') {
        setConflict({ text });
        setErr('Une composition existe déjà. Aucune scène n’a été écrasée.');
        return;
      }
      setErr('Fichier de scènes invalide. Rien n’a été modifié.');
    }
  };

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !userId) return;
    const text = await file.text();
    applyImport(text, false);
  };

  return (
    <Card variant="settings">
      <CardHeader variant="settings">
        <CardTitle tone="settings" className="normal-case tracking-normal">
          Atmosphere — apparence des écrans
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className={`mb-4 text-sm ${S.body}`}>
          L’apparence, la protection et les surfaces sont indépendantes. Le code, le délai
          d’inactivité et le déverrouillage restent ceux de la section Verrouillage.
          Atmosphere sans code est un écran immersif, pas un verrouillage. Ceci ne remplace
          pas le verrouillage de Windows.
        </p>

        <div
          className="mb-4 rounded-lg border border-red-900/40 p-3 text-sm"
          data-testid="atm-lock-status"
        >
          <p className={S.body}>
            Écran immersif / verrouillage :{' '}
            <strong>{screen === 'atmosphere' ? 'Momentum Atmosphere' : 'Écran historique'}</strong>
          </p>
          <p className={`mt-1 ${S.muted}`}>
            Chargement : {prefs.loading === 'atmosphere' ? 'Momentum Atmosphere' : 'Écran historique'}
            {' · '}
            Welcome Gate : {prefs.welcome === 'atmosphere' ? 'Momentum Atmosphere' : 'Écran historique'}
          </p>
          <p className={`mt-1 ${S.muted}`}>
            Scène actuellement utilisée : {active?.name || 'aucune'}
            {prefs.scenePolicy === 'distinct' ? ' — scènes distinctes selon les surfaces.' : ' — scène commune.'}
          </p>
          <p className={`mt-1 ${S.muted}`} data-testid="atm-protection-status">
            Protection :{' '}
            {lockHydrating
              ? 'chargement…'
              : atmosphereAvailable
                ? lockReady
                  ? `${protectionLabel(record?.mode)} — App Lock réel`
                  : 'aucun code — Atmosphere n’est pas un verrouillage'
                : 'connectez-vous pour choisir'}
          </p>
        </div>

        {!lockHydrating && userId && !lockReady ? (
          <div
            className="mb-4 rounded-lg border border-amber-500/50 bg-amber-950/30 p-3 text-sm text-amber-50"
            data-testid="atm-lock-optional-pin"
            role="status"
          >
            <p>
              Aucun code n’est configuré. Atmosphere reste disponible comme écran immersif,
              chargement ou Welcome Gate. Un clic suffit pour revenir à Momentum. Ajoutez un
              code seulement si vous voulez un véritable verrouillage.
            </p>
            <button
              type="button"
              data-testid="atm-lock-configure-pin"
              className={`${S.btnSecondary} mt-3`}
              onClick={scrollToAppLockSettings}
            >
              Ajouter un code, si vous le souhaitez
            </button>
          </div>
        ) : null}

        <div className="mb-5">
          <p className={`mb-2 text-xs ${S.muted}`}>Écran utilisé au verrouillage</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="atm-lock-choice-historical"
              aria-pressed={screen !== 'atmosphere'}
              className={screen !== 'atmosphere' ? S.btnPrimary : S.btnSecondary}
              disabled={saving || !userId}
              onClick={() => persistScreen('historical')}
            >
              Écran historique
            </button>
            <button
              type="button"
              data-testid="atm-lock-choice-atmosphere"
              aria-pressed={screen === 'atmosphere'}
              className={screen === 'atmosphere' ? S.btnPrimary : S.btnSecondary}
              disabled={saving || !userId}
              onClick={() => persistScreen('atmosphere')}
            >
              Momentum Atmosphere
            </button>
          </div>
          {msg ? (
            <p className="mt-3 text-sm text-emerald-300" data-testid="atm-lock-choice-msg">
              {msg}
            </p>
          ) : null}
          {err ? (
            <p className="mt-3 text-sm text-red-300" data-testid="atm-lock-choice-error" role="alert">
              {err}
            </p>
          ) : null}
        </div>

        <div className="mb-5">
          <p className={`mb-2 text-xs ${S.muted}`}>Écran de chargement</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="atm-loading-choice-historical"
              aria-pressed={prefs.loading !== 'atmosphere'}
              className={prefs.loading !== 'atmosphere' ? S.btnPrimary : S.btnSecondary}
              disabled={saving || !userId}
              onClick={() => persistSurfaces({ loading: 'historical' })}
            >
              Chargement historique
            </button>
            <button
              type="button"
              data-testid="atm-loading-choice-atmosphere"
              aria-pressed={prefs.loading === 'atmosphere'}
              className={prefs.loading === 'atmosphere' ? S.btnPrimary : S.btnSecondary}
              disabled={saving || !userId}
              onClick={() => persistSurfaces({ loading: 'atmosphere' })}
            >
              Chargement Atmosphere
            </button>
          </div>
        </div>

        <div className="mb-5">
          <p className={`mb-2 text-xs ${S.muted}`}>Welcome Gate</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="atm-welcome-choice-historical"
              aria-pressed={prefs.welcome !== 'atmosphere'}
              className={prefs.welcome !== 'atmosphere' ? S.btnPrimary : S.btnSecondary}
              disabled={saving || !userId}
              onClick={() => persistSurfaces({ welcome: 'historical' })}
            >
              Welcome historique
            </button>
            <button
              type="button"
              data-testid="atm-welcome-choice-atmosphere"
              aria-pressed={prefs.welcome === 'atmosphere'}
              className={prefs.welcome === 'atmosphere' ? S.btnPrimary : S.btnSecondary}
              disabled={saving || !userId}
              onClick={() => persistSurfaces({ welcome: 'atmosphere' })}
            >
              Welcome Atmosphere
            </button>
          </div>
        </div>

        <div className="mb-5">
          <p className={`mb-2 text-xs ${S.muted}`}>Scènes selon les surfaces</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="atm-scene-policy-shared"
              aria-pressed={prefs.scenePolicy !== 'distinct'}
              className={prefs.scenePolicy !== 'distinct' ? S.btnPrimary : S.btnSecondary}
              disabled={saving || !userId}
              onClick={() => persistSurfaces({ scenePolicy: 'shared' })}
            >
              Même scène partout
            </button>
            <button
              type="button"
              data-testid="atm-scene-policy-distinct"
              aria-pressed={prefs.scenePolicy === 'distinct'}
              className={prefs.scenePolicy === 'distinct' ? S.btnPrimary : S.btnSecondary}
              disabled={saving || !userId}
              onClick={() => persistSurfaces({ scenePolicy: 'distinct' })}
            >
              Scènes distinctes
            </button>
          </div>
          {prefs.scenePolicy === 'distinct' ? (
            <div className="mt-3 grid gap-2">
              {['lock', 'loading', 'welcome'].map((surface) => (
                <label key={surface} className={`text-xs ${S.muted}`}>
                  {surface === 'lock' ? 'Écran immersif / verrouillage' : surface === 'loading' ? 'Chargement' : 'Welcome Gate'}
                  <select
                    data-testid={`atm-scene-surface-${surface}`}
                    className={`${S.input} mt-1`}
                    value={prefs.scenes?.[surface] || pack.activeSceneId || ''}
                    onChange={(event) => selectSurfaceScene(surface, event.target.value)}
                  >
                    {(pack.scenes || []).map((scene) => (
                      <option key={scene.id} value={scene.id}>
                        {scene.name || scene.id}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          ) : null}
        </div>

        <div className="mb-5">
          <p className={`mb-2 text-xs ${S.muted}`}>Scène Atmosphere active</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(pack.scenes || []).map((scene) => {
              const thumb = thumbForScene(scene, catalog);
              const selected = scene.id === pack.activeSceneId;
              return (
                <button
                  key={scene.id}
                  type="button"
                  data-testid={`atm-scene-choice-${scene.id}`}
                  data-active={selected ? '1' : '0'}
                  className={`overflow-hidden rounded-xl border text-left ${
                    selected ? 'border-red-400' : 'border-red-900/40'
                  }`}
                  onClick={() => selectScene(scene.id)}
                >
                  <div
                    className="h-24 bg-zinc-900 bg-cover bg-center"
                    style={thumb ? { backgroundImage: `url(${thumb})` } : undefined}
                  />
                  <div className="px-3 py-2">
                    <p className="text-sm text-red-50">{scene.name || 'Scène'}</p>
                    <p className={`text-xs ${S.muted}`}>
                      {selected ? 'Scène actuellement active' : 'Utiliser cette scène'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
          {active ? (
            <p className={`mt-2 text-xs ${S.muted}`}>
              Active : {active.name} · {location.origin}
            </p>
          ) : null}
        </div>

        <div className="mb-5 flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="atm-open-studio"
            className={S.btnPrimary}
            onClick={() => openAtmosphereStudio()}
          >
            Personnaliser dans Scene Studio
          </button>
          <button type="button" className={S.btnSecondary} onClick={downloadBackup}>
            Sauvegarder mes scènes
          </button>
          <button
            type="button"
            className={S.btnSecondary}
            onClick={() => fileRef.current?.click()}
          >
            Importer des scènes
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={onFile}
          />
        </div>

        {recoverable ? (
          <div className="mb-4 rounded-lg border border-emerald-500/40 bg-emerald-950/20 p-3 text-sm text-emerald-100">
            <p>
              Une composition Atmosphere a été trouvée sur cet appareil
              {recoverable.pack?.scenes?.[0]?.name ? ` (${recoverable.pack.scenes.map((s) => s.name).join(', ')})` : ''}.
              La récupérer sans écraser une scène déjà personnalisée ici ?
            </p>
            <button
              type="button"
              data-testid="atm-recover-scenes"
              className={`${S.btnPrimary} mt-2`}
              onClick={() => {
                try {
                  const saved =
                    recoverable.key === 'momentum.atmosphere.scenes.v3'
                      ? recoverGlobalPackForUser(userId)
                      : recoverScenePackFromKey(userId, recoverable.key);
                  setPack(saved);
                  setMsg('Composition récupérée. Elle sera utilisée au prochain verrouillage.');
                } catch {
                  setErr('Récupération impossible. Vos scènes actuelles sont intactes.');
                }
              }}
            >
              Récupérer ma composition
            </button>
          </div>
        ) : null}

        {conflict ? (
          <div className="mb-4 rounded-lg border border-amber-500/40 bg-amber-950/20 p-3 text-sm text-amber-100">
            <p>Une composition personnelle est déjà présente. Que voulez-vous faire ?</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={S.btnSecondary} onClick={() => setConflict(null)}>
                Conserver la scène actuelle
              </button>
              <button
                type="button"
                className={S.btnPrimary}
                onClick={() => applyImport(conflict.text, true)}
              >
                Remplacer après sauvegarde
              </button>
            </div>
          </div>
        ) : null}

        <div className={`rounded-lg border border-red-900/40 p-3 text-xs ${S.muted}`}>
          <p>
            Les scènes et les fonds personnels restent liés à cette adresse ({location.origin}).
            localhost et 127.0.0.1, ainsi que les ports 3001 et 4173, ne partagent pas le même stockage.
            Aucun transfert automatique inter-origines n’est possible.
          </p>
          {sibling ? (
            <p className="mt-1">
              Si votre composition a été créée sur l’autre adresse : ouvrez{' '}
              <a className="underline" href={`${sibling}${window.location.pathname}${window.location.search}`}>
                {sibling}
              </a>
              , cliquez « Sauvegarder mes scènes », revenez ici, puis « Importer des scènes ».
              Les fichiers d’origine restent en place.
            </p>
          ) : null}
          <p className="mt-1">
            Usage quotidien observé : Momentum principal sur le port 3001. Le preview 4173 est un autre
            environnement, avec un autre stockage.
          </p>
        </div>

      </CardContent>
    </Card>
  );
}
