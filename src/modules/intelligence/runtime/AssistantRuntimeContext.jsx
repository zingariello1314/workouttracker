import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createAssistantClient } from './assistantClient';
import { createAssistantHostClient } from './assistantHostClient';
import { readLifecyclePreferences } from './lifecyclePreferences';

const AssistantRuntimeContext = createContext(null);

function mapLifecycleLabel(hostResult, sessionPresent, healthOk, provider = null) {
  // Compat : ancien format { result } ou nouveau { assistant, ollama }
  const assistantBlock = hostResult?.assistant?.result || hostResult?.result || hostResult || {};
  const ollamaBlock = hostResult?.ollama?.result || {};
  const diagnosis = hostResult?.diagnosis || {};
  const state = assistantBlock.lifecycleState || assistantBlock.state;
  const assistantAlive = Boolean(assistantBlock.alive || state === 'service_disponible');
  const ownership = ollamaBlock.ownershipClass || diagnosis.ollamaOwnershipClass || null;
  const ollamaOwned = Boolean(
    ollamaBlock.ownedAlive ?? diagnosis.ollamaAlive ?? ollamaBlock.alive,
  );
  const ollamaHttp = Boolean(ollamaBlock.httpReady ?? diagnosis.ollamaHttpReady);
  const providerAvailable = provider?.json?.available === true;
  // Réponse historique ≠ disponibilité provider. Probe host + provider API.
  const ollamaUsable = ollamaOwned || (ollamaHttp && ownership === 'tracked_owned') || providerAvailable;
  if (state === 'processus_étranger') {
    return { status: 'error', label: 'Processus non propriétaire détecté' };
  }
  if (ownership === 'foreign' || ownership === 'path_only_untracked') {
    return {
      status: 'warn',
      label:
        ownership === 'foreign'
          ? 'Ollama étranger détecté — non géré'
          : 'Ollama portable non propriétaire — non géré',
    };
  }
  if (assistantAlive) {
    if (sessionPresent && healthOk && ollamaUsable) {
      return { status: 'ready', label: 'Trinity disponible' };
    }
    if (sessionPresent && healthOk && !ollamaUsable) {
      return { status: 'degraded', label: 'Assistant OK — Ollama indisponible' };
    }
    if (sessionPresent) return { status: 'degraded', label: 'Session présente — santé incertaine' };
    return { status: 'waiting', label: 'Connectez Trinity pour commencer' };
  }
  return { status: 'offline', label: 'Trinity arrêtée' };
}

export function AssistantRuntimeProvider({ children }) {
  const lifePrefs = useMemo(() => readLifecyclePreferences(), []);
  const clientRef = useRef(null);
  const hostRef = useRef(null);
  if (!clientRef.current) {
    clientRef.current = createAssistantClient({ baseUrl: lifePrefs.baseUrl });
  }
  if (!hostRef.current) {
    hostRef.current = createAssistantHostClient();
  }

  const [hostStatus, setHostStatus] = useState(null);
  const [health, setHealth] = useState(null);
  const [provider, setProvider] = useState(null);
  const [busy, setBusy] = useState(false);
  const [lastError, setLastError] = useState(null);
  const [sessionPresent, setSessionPresent] = useState(() =>
    clientRef.current.getSessionTokenPresent(),
  );
  const [pairOpen, setPairOpen] = useState(false);

  const refresh = useCallback(async () => {
    const host = hostRef.current;
    const client = clientRef.current;
    let hostJson = null;
    try {
      const hs = await host.status();
      hostJson = hs.json;
      setHostStatus(hostJson);
    } catch (e) {
      setHostStatus({ ok: false, error: 'host_unreachable', message: String(e?.message || e) });
    }

    const present = client.getSessionTokenPresent();
    setSessionPresent(present);
    if (!present) {
      setHealth(null);
      setProvider(null);
      return;
    }
    try {
      const h = await client.health();
      setHealth(h);
      if (h.status === 200) {
        const p = await client.provider();
        setProvider(p);
      }
    } catch (e) {
      setHealth({ status: 0, json: { error: String(e?.message || e) } });
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 12000);
    return () => clearInterval(t);
  }, [refresh]);

  useEffect(() => {
    const life = readLifecyclePreferences();
    if (life.enabled && life.startMode === 'on_open') {
      hostRef.current.start().finally(() => refresh());
    }
  }, [refresh]);

  const startService = useCallback(async () => {
    setBusy(true);
    setLastError(null);
    try {
      const out = await hostRef.current.start();
      if (!out.json?.ok) setLastError(out.json?.result?.error || out.json?.error || 'start_failed');
      await refresh();
      return out;
    } finally {
      setBusy(false);
    }
  }, [refresh]);

  const stopService = useCallback(async () => {
    setBusy(true);
    setLastError(null);
    try {
      const out = await hostRef.current.stop();
      clientRef.current.clearSession();
      setSessionPresent(false);
      await refresh();
      return out;
    } finally {
      setBusy(false);
    }
  }, [refresh]);

  const requestPairChallenge = useCallback(async () => {
    setBusy(true);
    setLastError(null);
    try {
      return await hostRef.current.pairChallenge();
    } finally {
      setBusy(false);
    }
  }, []);

  const redeemPairCode = useCallback(
    async (code) => {
      setBusy(true);
      setLastError(null);
      try {
        const out = await clientRef.current.redeemPairCode(code);
        setSessionPresent(clientRef.current.getSessionTokenPresent());
        if (out.status !== 200) {
          setLastError(out.json?.error?.message || out.json?.error || 'pair_failed');
        }
        await refresh();
        return out;
      } finally {
        setBusy(false);
      }
    },
    [refresh],
  );

  const revokeSession = useCallback(async () => {
    await clientRef.current.revokeSession({ scope: 'owner' });
    setSessionPresent(false);
    setHealth(null);
    setProvider(null);
    await refresh();
  }, [refresh]);

  // Verrouillage Momentum → révocation session + purge caches privés (pas un simple masquage).
  useEffect(() => {
    const onLocked = () => {
      void (async () => {
        try {
          await clientRef.current.revokeSession({ scope: 'owner' });
        } catch {
          try {
            clientRef.current.clearSession();
          } catch {
            /* ignore */
          }
        }
        setSessionPresent(false);
        setHealth(null);
        setProvider(null);
        setPairOpen(false);
        setLastError(null);
        await refresh();
      })();
    };
    const onStorage = (e) => {
      if (e.key === 'mi.assistant.privacyEpoch' && e.newValue) onLocked();
    };
    window.addEventListener('momentum:app-locked', onLocked);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('momentum:app-locked', onLocked);
      window.removeEventListener('storage', onStorage);
    };
  }, [refresh]);

  const healthOk = health?.status === 200;
  const availability = mapLifecycleLabel(hostStatus, sessionPresent, healthOk, provider);

  const value = useMemo(
    () => ({
      client: clientRef.current,
      hostStatus,
      health,
      provider,
      sessionPresent,
      availability,
      busy,
      lastError,
      pairOpen,
      setPairOpen,
      refresh,
      startService,
      stopService,
      requestPairChallenge,
      redeemPairCode,
      revokeSession,
    }),
    [
      hostStatus,
      health,
      provider,
      sessionPresent,
      availability,
      busy,
      lastError,
      pairOpen,
      refresh,
      startService,
      stopService,
      requestPairChallenge,
      redeemPairCode,
      revokeSession,
    ],
  );

  return (
    <AssistantRuntimeContext.Provider value={value}>{children}</AssistantRuntimeContext.Provider>
  );
}

export function useAssistantRuntime() {
  const ctx = useContext(AssistantRuntimeContext);
  if (!ctx) {
    throw new Error('useAssistantRuntime hors AssistantRuntimeProvider');
  }
  return ctx;
}

/** Variante douce pour composants qui peuvent rendre hors provider. */
export function useOptionalAssistantRuntime() {
  return useContext(AssistantRuntimeContext);
}
