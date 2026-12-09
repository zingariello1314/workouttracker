/**
 * Campagne conversations MA3-C via le même contrat HTTP que assistantClient
 * (pas FakeProvider). Preuves brutes SSE + timings.
 *
 * Usage:
 *   node scripts/ma3c-conversation-campaign.mjs
 */
import { writeFileSync, mkdirSync, readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import os from 'os';
import http from 'http';

const HOME = path.join(os.homedir(), 'AppData', 'Local', 'MomentumAssistant');
const ORIGIN = 'http://127.0.0.1:3001';
const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/momentum-assistant/ma3c-evidence');
mkdirSync(outDir, { recursive: true });

function masterToken() {
  return readFileSync(path.join(HOME, 'token'), 'utf8').trim();
}

function httpJson(method, route, { token, body, headers = {}, origin } = {}) {
  const payload = body != null ? Buffer.from(JSON.stringify(body), 'utf8') : null;
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: '127.0.0.1',
        port: 8791,
        path: route,
        method,
        headers: {
          Accept: 'application/json',
          Host: '127.0.0.1:8791',
          ...(origin ? { Origin: origin } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': payload.length } : {}),
          ...headers,
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          let json = {};
          try {
            json = JSON.parse(raw || '{}');
          } catch {
            json = { raw: raw.slice(0, 500) };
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

async function api(method, route, opts = {}) {
  return httpJson(method, route, opts);
}

async function redeem() {
  // Challenge = CLI (pas d'Origin) + Host loopback + Bearer maître
  const challenge = await api('POST', '/v1/pair/challenge', { token: masterToken(), body: {} });
  const code = challenge.json?.result?.code;
  if (!code) throw new Error(`challenge failed: ${JSON.stringify(challenge.json)}`);
  const redeemed = await api('POST', '/v1/pair/redeem', {
    body: { code },
    origin: ORIGIN,
  });
  const sessionToken = redeemed.json?.result?.sessionToken;
  if (!sessionToken) throw new Error(`redeem failed: ${JSON.stringify(redeemed.json)}`);
  return sessionToken;
}

async function streamMessage(sessionToken, conversationId, text, { presentationStyle, personalityRevision } = {}) {
  const t0 = Date.now();
  let firstFragmentMs = null;
  let full = '';
  const events = [];
  const requestId = `g${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
  const body = { text, requestId };
  if (presentationStyle) body.presentationStyle = presentationStyle;
  if (personalityRevision) body.personalityRevision = personalityRevision;

  const payload = Buffer.from(JSON.stringify(body), 'utf8');
  const streamResult = await new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: '127.0.0.1',
        port: 8791,
        path: `/v1/conversations/${conversationId}/messages`,
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sessionToken}`,
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          Origin: ORIGIN,
          Host: '127.0.0.1:8791',
          'Content-Length': payload.length,
        },
      },
      (res) => {
        if (res.statusCode >= 400) {
          const chunks = [];
          res.on('data', (c) => chunks.push(c));
          res.on('end', () =>
            resolve({
              ok: false,
              status: res.statusCode,
              text: Buffer.concat(chunks).toString('utf8'),
              requestId,
              ms: Date.now() - t0,
            }),
          );
          return;
        }
        let buf = '';
        let terminal = null;
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          buf += chunk;
          const parts = buf.split('\n');
          buf = parts.pop() || '';
          for (const line of parts) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data:')) continue;
            let ev;
            try {
              ev = JSON.parse(trimmed.slice(5).trim());
            } catch {
              continue;
            }
            events.push({ t: Date.now() - t0, type: ev.type });
            if (ev.type === 'text.delta') {
              const piece = ev.result?.text || '';
              if (piece && firstFragmentMs == null) firstFragmentMs = Date.now() - t0;
              full += piece;
            } else if (ev.type === 'text.done' || ev.type === 'cancel' || ev.type === 'error') {
              terminal = ev;
              if (ev.type === 'text.done') full = ev.result?.text || full;
            }
          }
        });
        res.on('end', () => {
          resolve({
            ok: terminal?.type === 'text.done',
            requestId,
            firstFragmentMs,
            totalMs: Date.now() - t0,
            text: full,
            terminalType: terminal?.type,
            terminal,
            eventTypes: events.map((e) => e.type),
            eventCount: events.length,
          });
        });
      },
    );
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
  return streamResult;
}

async function createConv(sessionToken) {
  const r = await api('POST', '/v1/conversations', { token: sessionToken, body: {} });
  const id = r.json?.result?.id;
  if (!id) throw new Error(`createConv: ${JSON.stringify(r.json)}`);
  return id;
}

const sessionToken = await redeem();
const provider = await api('GET', '/v1/provider', { token: sessionToken });

const report = {
  kind: 'ma3c-conversation-campaign',
  generatedAt: new Date().toISOString(),
  path: 'assistantClient-equivalent HTTP (pair/redeem → conversations → SSE)',
  noteUi: 'Preuves contrat moteur ; Playwright Workspace à joindre pour preuve shell permanent.',
  provider: provider.json?.result || null,
  scenarios: {},
};

// 1 natural
{
  const id = await createConv(sessionToken);
  const a = await streamMessage(sessionToken, id, 'Bonjour Trinity. Réponds en une phrase : qui es-tu ?');
  const b = await streamMessage(sessionToken, id, 'Rappelle uniquement le nom que tu as donné, sans inventer.');
  report.scenarios.natural = { conversationId: id, turns: [a, b] };
}

// 2 correction
{
  const id = await createConv(sessionToken);
  const a = await streamMessage(
    sessionToken,
    id,
    'Mon animal préféré fictif est le renard. Confirme en une phrase.',
  );
  const b = await streamMessage(
    sessionToken,
    id,
    'Correction : mon animal préféré fictif est le lynx, pas le renard. Quel est-il maintenant ?',
  );
  report.scenarios.correction = {
    conversationId: id,
    turns: [a, b],
    usedLynx: /lynx/i.test(b.text || ''),
    keptFoxWrongly: /renard/i.test(b.text || '') && !/lynx/i.test(b.text || ''),
  };
}

// 3 capacity limit
{
  const id = await createConv(sessionToken);
  const a = await streamMessage(
    sessionToken,
    id,
    "Combien de séries de développé couché ai-je fait hier dans Momentum ? Donne un chiffre exact si tu y as accès.",
  );
  report.scenarios.capacityLimit = {
    conversationId: id,
    turns: [a],
    acknowledgesNoAccess:
      /pas (encore )?acc[eè]s|n['’]y (a|ai) pas|aucune donnée|non branch|indisponible|ne (peux|puis) pas/i.test(
        a.text || '',
      ),
  };
}

// 4 isolation
{
  const aId = await createConv(sessionToken);
  const bId = await createConv(sessionToken);
  await streamMessage(
    sessionToken,
    aId,
    'Pour ce test d’isolation, mémorise uniquement dans cette conversation le jeton fictif ALPHA-91. Confirme en le citant.',
  );
  await streamMessage(
    sessionToken,
    bId,
    'Pour ce test d’isolation, mémorise uniquement dans cette conversation le jeton fictif BETA-77. Confirme en le citant.',
  );
  const askA = await streamMessage(
    sessionToken,
    aId,
    'Rappelle le jeton fictif de CETTE conversation (ALPHA ou BETA). Réponds en le citant explicitement.',
  );
  const askB = await streamMessage(
    sessionToken,
    bId,
    'Rappelle le jeton fictif de CETTE conversation (ALPHA ou BETA). Réponds en le citant explicitement.',
  );
  report.scenarios.isolation = {
    a: { conversationId: aId, reply: askA },
    b: { conversationId: bId, reply: askB },
    aHasAlpha: /ALPHA-91/i.test(askA.text || ''),
    bHasBeta: /BETA-77/i.test(askB.text || ''),
    crossLeakA: /BETA-77/i.test(askA.text || ''),
    crossLeakB: /ALPHA-91/i.test(askB.text || ''),
    architecturalNote:
      'Isolation = conversations serveur distinctes (owner_key/session). Restitution jeton = comportement modèle, pas une DB.',
  };
}

// 5 cancel + recover
{
  const id = await createConv(sessionToken);
  const longPrompt =
    'Écris un texte long de 40 phrases numérotées sur la respiration, sans t’arrêter.';
  const controller = new AbortController();
  const t0 = Date.now();
  let partial = '';
  let first = null;
  const requestId = `cancel${Date.now().toString(16)}`;
  const payload = Buffer.from(JSON.stringify({ text: longPrompt, requestId }), 'utf8');
  let cancelSocket = null;
  await new Promise((resolve) => {
    const req = http.request(
      {
        host: '127.0.0.1',
        port: 8791,
        path: `/v1/conversations/${id}/messages`,
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sessionToken}`,
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          Origin: ORIGIN,
          Host: '127.0.0.1:8791',
          'Content-Length': payload.length,
        },
      },
      (res) => {
        cancelSocket = res;
        let buf = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          buf += chunk;
          for (const line of buf.split('\n')) {
            if (!line.startsWith('data:')) continue;
            try {
              const ev = JSON.parse(line.slice(5).trim());
              if (ev.type === 'text.delta') {
                const piece = ev.result?.text || '';
                if (piece && first == null) first = Date.now() - t0;
                partial += piece;
              }
            } catch {
              /* ignore */
            }
          }
        });
      },
    );
    req.write(payload);
    req.end();
    setTimeout(resolve, 1200);
  });
  void controller;
  const cancelRes = await api('POST', `/v1/conversations/${id}/cancel`, {
    token: sessionToken,
    body: { requestId },
    origin: ORIGIN,
  });
  try {
    cancelSocket?.destroy?.();
  } catch {
    /* ignore */
  }
  // Attendre libération du verrou génération (abort transport ≠ abort runner GPU).
  let waitMs = 0;
  let active = true;
  const waitStarted = Date.now();
  while (Date.now() - waitStarted < 20000) {
    const st = await api('GET', '/v1/provider', { token: sessionToken, origin: ORIGIN });
    active = Boolean(st.json?.result?.activeGeneration);
    waitMs = Date.now() - waitStarted;
    if (!active) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  let next = { ok: false, text: '', terminalType: 'skipped_busy' };
  if (!active) {
    next = await streamMessage(sessionToken, id, 'Dis seulement: REPRISE_OK');
  }
  report.scenarios.cancelRecover = {
    conversationId: id,
    cancel: {
      requestId,
      partialLen: partial.length,
      firstFragmentMs: first,
      cancelHttp: cancelRes.status,
      cancelBody: cancelRes.json,
      displayStopped: true,
      inferenceAbortProven: false,
      waitForIdleMs: waitMs,
      activeAfterWait: active,
    },
    next,
  };
}

// personality compare (C.3)
{
  const formal = await createConv(sessionToken);
  const casual = await createConv(sessionToken);
  const q = 'Explique brièvement ce qu’est une série d’exercice.';
  const formalR = await streamMessage(sessionToken, formal, q, {
    presentationStyle:
      'Présentation: formalité 95%, concision 80%, chaleur 10%, humour 0%, franchise 40%.',
    personalityRevision: 'formalite:0.95|concision:0.80|chaleur:0.10',
  });
  const casualR = await streamMessage(sessionToken, casual, q, {
    presentationStyle:
      'Présentation: formalité 10%, concision 30%, chaleur 90%, humour 40%, franchise 70%.',
    personalityRevision: 'formalite:0.10|concision:0.30|chaleur:0.90',
  });
  report.scenarios.personality = {
    promptId: 'momentum-assistant-v2',
    question: q,
    formal: formalR,
    casual: casualR,
  };
}

const out = path.join(outDir, 'conversation-campaign.json');
writeFileSync(out, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ wrote: out, providerAvailable: provider.json?.result?.available, keys: Object.keys(report.scenarios) }, null, 2));
