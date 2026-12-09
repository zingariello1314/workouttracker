/**
 * Chronologie lifecycle — alignée sur le pont hôte production.
 * Ollama = assistant/scripts/ollama_portable.py (PAS momentum_assistant.ollama_portable).
 * Échoue si une étape obligatoire a un code ≠ 0 ou si un port/processus attendu reste actif.
 */
import { spawn } from 'child_process';
import fs from 'fs';
import http from 'http';
import net from 'net';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'docs/momentum-assistant/ma3c-verification-evidence');
fs.mkdirSync(OUT_DIR, { recursive: true });
const HOME = path.join(os.homedir(), 'AppData/Local/MomentumAssistant');
const PY = path.join(ROOT, 'assistant/.venv/Scripts/python.exe');
const OLLAMA_SCRIPT = path.join(ROOT, 'assistant/scripts/ollama_portable.py');
const ASSISTANT_DIR = path.join(ROOT, 'assistant');

const events = [];
let failed = false;

function mark(step, detail = {}) {
  events.push({ t: new Date().toISOString(), step, ...detail });
  console.error(`[life] ${step}${detail.code != null ? ` code=${detail.code}` : ''}`);
}

function fail(step, detail) {
  failed = true;
  mark(step, { ok: false, ...detail });
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const child = spawn(cmd, args, {
      cwd: opts.cwd || ASSISTANT_DIR,
      windowsHide: true,
      env: { ...process.env, PYTHONUNBUFFERED: '1', ...(opts.env || {}) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        /* ignore */
      }
      resolve({
        code: -1,
        stdout: stdout.trim(),
        stderr: `${stderr.trim()}\n[killed-timeout]`,
        ms: Date.now() - t0,
      });
    }, opts.timeoutMs || 45000);
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout: stdout.trim(), stderr: stderr.trim(), ms: Date.now() - t0 });
    });
  });
}

function startDetached(args) {
  const child = spawn(PY, args, {
    cwd: ASSISTANT_DIR,
    windowsHide: true,
    detached: true,
    stdio: 'ignore',
  });
  child.unref();
  return child.pid;
}

function waitPort(port, timeoutMs = 20000, expectOpen = true) {
  const t0 = Date.now();
  return new Promise((resolve) => {
    const tryOnce = () => {
      const s = net.connect({ host: '127.0.0.1', port }, () => {
        s.end();
        if (expectOpen) resolve({ ok: true, ms: Date.now() - t0, open: true });
        else if (Date.now() - t0 > timeoutMs) resolve({ ok: false, ms: Date.now() - t0, open: true });
        else setTimeout(tryOnce, 300);
      });
      s.on('error', () => {
        if (!expectOpen) resolve({ ok: true, ms: Date.now() - t0, open: false });
        else if (Date.now() - t0 > timeoutMs) resolve({ ok: false, ms: Date.now() - t0, open: false });
        else setTimeout(tryOnce, 300);
      });
    };
    tryOnce();
  });
}

function probePorts() {
  return Promise.all(
    [11434, 8791, 8000, 3001].map(async (port) => {
      const r = await waitPort(port, 800, true);
      return [port, r];
    }),
  ).then((pairs) => Object.fromEntries(pairs));
}

function httpJson(port, method, p, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body != null ? Buffer.from(JSON.stringify(body)) : null;
    const req = http.request(
      {
        host: '127.0.0.1',
        port,
        path: p,
        method,
        headers: {
          Host: `127.0.0.1:${port}`,
          ...(payload
            ? { 'Content-Type': 'application/json', 'Content-Length': payload.length }
            : {}),
          ...headers,
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          let json = null;
          try {
            json = JSON.parse(raw || '{}');
          } catch {
            json = { raw };
          }
          resolve({ status: res.statusCode, json });
        });
      },
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function ollamaAction(action) {
  // Identique au pont : [py, scripts/ollama_portable.py, action]
  return run(PY, [OLLAMA_SCRIPT, action], { timeoutMs: action === 'start' ? 90000 : 45000 });
}

function parseOllamaOut(result) {
  if (!result.stdout) return null;
  try {
    return JSON.parse(result.stdout);
  } catch {
    return { raw: result.stdout.slice(0, 500) };
  }
}

async function main() {
  mark('begin', {
    productionOllamaEntry: OLLAMA_SCRIPT,
    note: 'Ne pas importer momentum_assistant.ollama_portable (module inexistant)',
    ports: await probePorts(),
  });

  if (!fs.existsSync(OLLAMA_SCRIPT)) {
    fail('ollama_script_missing', { path: OLLAMA_SCRIPT });
  }

  // Assistant stop — code 6 (injoignable) acceptable SEULEMENT si 8791 déjà fermé
  mark('assistant_stop_begin');
  const stopA = await run(PY, ['-m', 'momentum_assistant', '--home', HOME, 'stop'], {
    timeoutMs: 20000,
  });
  const aClosedBefore = !(await waitPort(8791, 500, true)).ok;
  if (stopA.code !== 0 && !(stopA.code === 6 && aClosedBefore)) {
    fail('assistant_stop_end', stopA);
  } else {
    mark('assistant_stop_end', {
      ...stopA,
      ok: true,
      alreadyStoppedAccepted: stopA.code === 6,
    });
  }

  mark('ollama_stop_begin');
  const oStop = await ollamaAction('stop');
  const oStopJson = parseOllamaOut(oStop);
  if (oStop.code !== 0) {
    fail('ollama_stop_end', { ...oStop, parsed: oStopJson });
  } else {
    mark('ollama_stop_end', { ...oStop, parsed: oStopJson, ok: true });
  }

  await new Promise((r) => setTimeout(r, 1000));
  const portsAfterStop = await probePorts();
  mark('ports_trinity_stopped', { ports: portsAfterStop });
  if (portsAfterStop[11434]?.ok) {
    // Distinguer instance déjà présente / stop échoué
    const st = await ollamaAction('status');
    const stJson = parseOllamaOut(st);
    fail('ollama_still_listening_after_stop', {
      ports: portsAfterStop,
      status: stJson,
      note: 'Arrêt incomplet ou instance encore active — preuve d’arrêt invalide',
    });
  }
  if (portsAfterStop[8791]?.ok) {
    fail('assistant_still_listening_after_stop', { ports: portsAfterStop });
  }

  if (failed) {
    // Ne pas continuer start si stop obligatoire a échoué
    throw new Error('lifecycle_aborted_after_failed_stop');
  }

  mark('ollama_start_begin');
  const oStart = await ollamaAction('start');
  const oStartJson = parseOllamaOut(oStart);
  if (oStart.code !== 0) {
    fail('ollama_start_end', { ...oStart, parsed: oStartJson });
    throw new Error('ollama_start_failed');
  }
  mark('ollama_start_end', {
    ...oStart,
    parsed: oStartJson,
    ok: true,
    alreadyRunning: Boolean(oStartJson?.alreadyRunning),
  });
  const oListen = await waitPort(11434, 30000, true);
  mark('ollama_listen', oListen);
  if (!oListen.ok) {
    fail('ollama_listen_failed', oListen);
    throw new Error('ollama_not_listening');
  }

  mark('assistant_start_detached');
  const pid = startDetached(['-m', 'momentum_assistant', '--home', HOME, 'start']);
  mark('assistant_start_pid', { pid });
  const aListen = await waitPort(8791, 30000, true);
  mark('assistant_listen', aListen);
  if (!aListen.ok) {
    fail('assistant_listen_failed', aListen);
    throw new Error('assistant_not_listening');
  }

  const token = fs.readFileSync(path.join(HOME, 'token'), 'utf8').trim();
  const ch = await httpJson(8791, 'POST', '/v1/pair/challenge', { Authorization: `Bearer ${token}` }, {});
  mark('pair_challenge', { status: ch.status, hasCode: Boolean(ch.json?.result?.code) });
  if (ch.status !== 200 || !ch.json?.result?.code) {
    fail('pair_challenge_failed', ch);
    throw new Error('pair_challenge_failed');
  }
  const red = await httpJson(
    8791,
    'POST',
    '/v1/pair/redeem',
    { Origin: 'http://127.0.0.1:3001' },
    { code: ch.json.result.code },
  );
  mark('pair_redeem', { status: red.status, hasSession: Boolean(red.json?.result?.sessionToken) });
  const st = red.json?.result?.sessionToken;
  if (!st) {
    fail('pair_redeem_failed', red);
    throw new Error('pair_redeem_failed');
  }
  const prov = await httpJson(8791, 'GET', '/v1/provider', {
    Authorization: `Bearer ${st}`,
    Origin: 'http://127.0.0.1:3001',
  });
  mark('provider', {
    status: prov.status,
    available: prov.json?.result?.available,
    model: prov.json?.result?.modelConfigured,
  });

  const conv = await httpJson(
    8791,
    'POST',
    '/v1/conversations',
    { Authorization: `Bearer ${st}`, Origin: 'http://127.0.0.1:3001' },
    {},
  );
  const cid = conv.json?.result?.id;
  const genText = await new Promise((resolve, reject) => {
    const payload = Buffer.from(
      JSON.stringify({ text: 'Réponds uniquement: START_OK', requestId: `life${Date.now()}` }),
    );
    const t0 = Date.now();
    let text = '';
    let terminal = null;
    const req = http.request(
      {
        host: '127.0.0.1',
        port: 8791,
        path: `/v1/conversations/${cid}/messages`,
        method: 'POST',
        headers: {
          Authorization: `Bearer ${st}`,
          Origin: 'http://127.0.0.1:3001',
          Host: '127.0.0.1:8791',
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          'Content-Length': payload.length,
        },
      },
      (res) => {
        res.setEncoding('utf8');
        let buf = '';
        res.on('data', (chunk) => {
          buf += chunk;
          for (const line of buf.split('\n')) {
            if (!line.startsWith('data:')) continue;
            try {
              const ev = JSON.parse(line.slice(5).trim());
              if (ev.type === 'text.delta') text += ev.result?.text || '';
              if (ev.type === 'text.done' || ev.type === 'error' || ev.type === 'cancel') {
                terminal = ev;
                if (ev.type === 'text.done') text = ev.result?.text || text;
              }
            } catch {
              /* ignore */
            }
          }
        });
        res.on('end', () => resolve({ text, terminalType: terminal?.type, ms: Date.now() - t0 }));
      },
    );
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
  mark('generation', genText);
  if (genText.terminalType !== 'text.done') {
    fail('generation_failed', genText);
  }

  // Unload modèle (démon reste)
  mark('unload_begin');
  const unload = await run(
    PY,
    [
      '-c',
      "from momentum_assistant.providers.ollama_http import OllamaProvider; OllamaProvider().unload('qwen3.5:4b'); print('unloaded')",
    ],
    { timeoutMs: 30000 },
  );
  if (unload.code !== 0) fail('unload_end', unload);
  else mark('unload_end', { ...unload, ok: true });

  mark('assistant_stop_final_begin');
  const stopA2 = await run(PY, ['-m', 'momentum_assistant', '--home', HOME, 'stop'], {
    timeoutMs: 20000,
  });
  if (stopA2.code !== 0) fail('assistant_stop_final', stopA2);
  else mark('assistant_stop_final', { ...stopA2, ok: true });

  mark('ollama_stop_final_begin');
  const oStop2 = await ollamaAction('stop');
  const oStop2Json = parseOllamaOut(oStop2);
  if (oStop2.code !== 0) fail('ollama_stop_final', { ...oStop2, parsed: oStop2Json });
  else mark('ollama_stop_final', { ...oStop2, parsed: oStop2Json, ok: true });

  await new Promise((r) => setTimeout(r, 1000));
  const portsFinal = await probePorts();
  mark('ports_after_full_stop', { ports: portsFinal });
  if (portsFinal[11434]?.ok || portsFinal[8791]?.ok) {
    fail('ports_still_open_after_full_stop', { ports: portsFinal });
  }

  // Pas de restore automatique — consignes vérification : ne pas restaurer pour finir la campagne
  mark('end_no_auto_restore', {
    note: 'Services Trinity laissés arrêtés après preuve d’arrêt. Restauration = parcours UI ou pont hôte.',
    ports: portsFinal,
  });

  const report = {
    kind: 'ma3c-verification-lifecycle-chronology',
    generatedAt: new Date().toISOString(),
    productionAligned: true,
    ollamaEntry: 'assistant/scripts/ollama_portable.py',
    invalidPriorProof: 'ma3c-verification-evidence/historical/lifecycle-chronology.INVALID-ok-true.json',
    rootCausePriorFailure:
      "ModuleNotFoundError: scripts importaient momentum_assistant.ollama_portable (inexistant). Production utilise scripts/ollama_portable.py via subprocess.",
    ok: !failed,
    failed,
    events,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'lifecycle-chronology.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ ok: report.ok, events: events.length, failed }, null, 2));
  if (failed) process.exit(1);
}

main().catch((e) => {
  const report = {
    kind: 'ma3c-verification-lifecycle-chronology',
    generatedAt: new Date().toISOString(),
    ok: false,
    failed: true,
    error: String(e?.message || e),
    events,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'lifecycle-chronology.json'), JSON.stringify(report, null, 2));
  console.error(e);
  process.exit(1);
});
