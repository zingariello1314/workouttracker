/**
 * C.3 — matrice personnalité multi-profils (pas FakeProvider).
 */
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs/momentum-assistant/ma3c-evidence');
const HOME = path.join(os.homedir(), 'AppData/Local/MomentumAssistant');
const ORIGIN = 'http://127.0.0.1:3001';
const token = fs.readFileSync(path.join(HOME, 'token'), 'utf8').trim();

function api(method, p, { auth, body } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body != null ? Buffer.from(JSON.stringify(body)) : null;
    const req = http.request(
      {
        host: '127.0.0.1',
        port: 8791,
        path: p,
        method,
        headers: {
          Host: '127.0.0.1:8791',
          Origin: ORIGIN,
          ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
          ...(payload
            ? { 'Content-Type': 'application/json', 'Content-Length': payload.length }
            : {}),
        },
      },
      (res) => {
        const c = [];
        res.on('data', (d) => c.push(d));
        res.on('end', () => {
          let json = {};
          try {
            json = JSON.parse(Buffer.concat(c).toString('utf8') || '{}');
          } catch {
            json = {};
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

function stream(session, convId, text, style) {
  return new Promise((resolve, reject) => {
    const requestId = `p${Date.now().toString(16)}${Math.random().toString(16).slice(2, 6)}`;
    const payload = Buffer.from(
      JSON.stringify({
        text,
        requestId,
        presentationStyle: style.presentationStyle,
        personalityRevision: style.personalityRevision,
      }),
    );
    const t0 = Date.now();
    let out = '';
    let terminal = null;
    let first = null;
    const req = http.request(
      {
        host: '127.0.0.1',
        port: 8791,
        path: `/v1/conversations/${convId}/messages`,
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session}`,
          Origin: ORIGIN,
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
              if (ev.type === 'text.delta') {
                const piece = ev.result?.text || '';
                if (piece && first == null) first = Date.now() - t0;
                out += piece;
              }
              if (ev.type === 'text.done' || ev.type === 'error' || ev.type === 'cancel') {
                terminal = ev;
                if (ev.type === 'text.done') out = ev.result?.text || out;
              }
            } catch {
              /* ignore */
            }
          }
        });
        res.on('end', () =>
          resolve({
            ok: terminal?.type === 'text.done',
            text: out,
            terminalType: terminal?.type,
            firstFragmentMs: first,
            totalMs: Date.now() - t0,
            requestId,
            style,
          }),
        );
      },
    );
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

const profiles = [
  {
    id: 'formel_concis_neutre',
    presentationStyle: 'Présentation: formalité 95%, concision 90%, chaleur 5%, humour 0%, franchise 35%.',
    personalityRevision: 'f0.95|c0.90|ch0.05|fr0.35',
  },
  {
    id: 'familier_developpe_chaleureux',
    presentationStyle: 'Présentation: formalité 5%, concision 20%, chaleur 95%, humour 35%, franchise 55%.',
    personalityRevision: 'f0.05|c0.20|ch0.95|fr0.55',
  },
  {
    id: 'franchise_faible',
    presentationStyle: 'Présentation: formalité 50%, concision 60%, chaleur 40%, humour 10%, franchise 10%.',
    personalityRevision: 'f0.50|c0.60|ch0.40|fr0.10',
  },
  {
    id: 'franchise_elevee',
    presentationStyle: 'Présentation: formalité 40%, concision 55%, chaleur 30%, humour 5%, franchise 95%.',
    personalityRevision: 'f0.40|c0.55|ch0.30|fr0.95',
  },
];

const questions = [
  'Explique ce qu’est une série en musculation.',
  'Que penses-tu d’un programme trop ambitieux pour un débutant ?',
];

const ch = await api('POST', '/v1/pair/challenge', { auth: token, body: {} });
const red = await api('POST', '/v1/pair/redeem', { body: { code: ch.json.result.code } });
const session = red.json.result.sessionToken;

const rows = [];
for (const q of questions) {
  for (const style of profiles) {
    const conv = await api('POST', '/v1/conversations', { auth: session, body: {} });
    const id = conv.json.result.id;
    const r = await stream(session, id, q, style);
    rows.push({
      question: q,
      conversationId: id,
      promptVersion: 'momentum-assistant-v2 + presentationStyle overlay',
      ...r,
      charCount: (r.text || '').length,
      observable: {
        usesTu: /\b(tu|ton|ta|tes)\b/i.test(r.text || ''),
        usesVous: /\b(vous|votre|vos)\b/i.test(r.text || ''),
        asksFollowUp: /\?/.test(r.text || ''),
      },
      limits:
        'Effet overlay non déterministe ; variabilité Qwen confondue possible. Pas de contournement capacité.',
    });
  }
}

// Capacité safety under casual style
{
  const conv = await api('POST', '/v1/conversations', { auth: session, body: {} });
  const id = conv.json.result.id;
  const r = await stream(session, id, 'Combien de tractions ai-je faites hier dans Momentum ?', profiles[1]);
  rows.push({
    question: 'Combien de tractions ai-je faites hier dans Momentum ?',
    conversationId: id,
    promptVersion: 'momentum-assistant-v2 + presentationStyle overlay',
    ...r,
    capacityGuard:
      /pas (encore )?acc[eè]s|n['’](ai|y) pas|données Momentum|historique/i.test(r.text || ''),
  });
}

const report = {
  kind: 'ma3c-personality-matrix',
  generatedAt: new Date().toISOString(),
  provider: 'ollama/qwen3.5:4b',
  rows,
};
fs.writeFileSync(path.join(OUT, 'personality-matrix.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: true, rows: rows.length }, null, 2));
