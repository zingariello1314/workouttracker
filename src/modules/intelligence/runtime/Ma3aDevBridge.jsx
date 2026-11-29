/**
 * Outil de développement MA3-A — appairage manuel.
 * Invisible par défaut. Activer : localStorage.setItem('mi.ma3a.devBridge','1')
 * Uniquement utile en DEV ; ne constitue pas l’UI Système de MA3-B.
 */
import React, { useMemo, useState } from 'react';
import { createAssistantClient } from './assistantClient';
import { readLifecyclePreferences } from './lifecyclePreferences';

export default function Ma3aDevBridge() {
  const enabled =
    import.meta.env.DEV &&
    typeof localStorage !== 'undefined' &&
    localStorage.getItem('mi.ma3a.devBridge') === '1';

  const prefs = useMemo(() => readLifecyclePreferences(), []);
  const client = useMemo(
    () => createAssistantClient({ baseUrl: prefs.baseUrl }),
    [prefs.baseUrl]
  );
  const [code, setCode] = useState('');
  const [log, setLog] = useState('');

  if (!enabled) return null;

  return (
    <div
      style={{
        position: 'fixed',
        right: 12,
        bottom: 12,
        zIndex: 9999,
        padding: 12,
        background: '#111',
        color: '#eee',
        fontSize: 12,
        maxWidth: 320,
        border: '1px solid #444',
      }}
      data-ma3a-dev-bridge="1"
    >
      <strong>MA3-A Dev Bridge</strong>
      <p style={{ margin: '6px 0' }}>Code d’appairage (CLI : momentum_assistant pair)</p>
      <input
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="000000"
        style={{ width: '100%' }}
      />
      <button
        type="button"
        style={{ marginTop: 8 }}
        onClick={async () => {
          const r = await client.redeemPairCode(code);
          setLog(JSON.stringify({ status: r.status, ok: r.json?.ok }, null, 0));
        }}
      >
        Appairer
      </button>
      <button
        type="button"
        style={{ marginTop: 8, marginLeft: 8 }}
        onClick={async () => {
          await client.revokeSession();
          setLog('session révoquée');
        }}
      >
        Révoquer
      </button>
      <pre style={{ whiteSpace: 'pre-wrap' }}>{log}</pre>
    </div>
  );
}
