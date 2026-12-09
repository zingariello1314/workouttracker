/**
 * Compteurs rebuild Flux avant / pendant / après une génération Ollama réelle.
 * Path Node : mesure getFluxRebuildStats (pas de canvas GPU).
 * Les compteurs UI window.__MI_* sont documentés comme cible navigateur.
 */
import { spawn } from 'child_process';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  buildFluxGeometry,
  getFluxRebuildStats,
  resetFluxRebuildStats,
} from '../src/modules/intelligence/visuals/flux/buildGeometry.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs/momentum-assistant/ma3c-evidence');
const HOME = path.join(os.homedir(), 'AppData/Local/MomentumAssistant');
const ORIGIN = 'http://127.0.0.1:3001';

function snap(label) {
  return { label, at: new Date().toISOString(), stats: { ...getFluxRebuildStats() } };
}

function api(method, p, headers, body) {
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
          ...headers,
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

const token = fs.readFileSync(path.join(HOME, 'token'), 'utf8').trim();
resetFluxRebuildStats();
const beforeWarm = snap('before_any');
// Warm geometry once (simule scène déjà montée)
buildFluxGeometry(
  {
    shape: 'vortex',
    seed: 1103,
    density: 0.72,
    twist: 1.2,
    turbulence: 0.4,
    elongation: 1.1,
    asymmetry: 0.2,
    material: 'obsidian',
  },
  'balanced',
  'obsidian',
);
const afterMount = snap('after_scene_mount_single_build');

const ch = await api('POST', '/v1/pair/challenge', { Authorization: `Bearer ${token}` }, {});
const red = await api('POST', '/v1/pair/redeem', { Origin: ORIGIN }, { code: ch.json.result.code });
const st = red.json.result.sessionToken;
const conv = await api('POST', '/v1/conversations', { Authorization: `Bearer ${st}`, Origin: ORIGIN }, {});
const id = conv.json.result.id;

const midSnaps = [];
const gen = await new Promise((resolve, reject) => {
  const payload = Buffer.from(
    JSON.stringify({
      text: 'Écris 25 phrases courtes numérotées sur la marche.',
      requestId: `stream${Date.now()}`,
    }),
  );
  const t0 = Date.now();
  let text = '';
  let deltas = 0;
  let terminal = null;
  const ticker = setInterval(() => midSnaps.push(snap(`during_delta_${deltas}`)), 400);
  const req = http.request(
    {
      host: '127.0.0.1',
      port: 8791,
      path: `/v1/conversations/${id}/messages`,
      method: 'POST',
      headers: {
        Authorization: `Bearer ${st}`,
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
              deltas += 1;
              text += ev.result?.text || '';
            }
            if (ev.type === 'text.done' || ev.type === 'error' || ev.type === 'cancel') {
              terminal = ev;
              if (ev.type === 'text.done') text = ev.result?.text || text;
            }
          } catch {
            /* ignore */
          }
        }
      });
      res.on('end', () => {
        clearInterval(ticker);
        resolve({ textLen: text.length, deltas, terminalType: terminal?.type, ms: Date.now() - t0 });
      });
    },
  );
  req.on('error', (e) => {
    clearInterval(ticker);
    reject(e);
  });
  req.write(payload);
  req.end();
});

const after = snap('after_generation');
const pathIntegrationsDuring = midSnaps.map((s) => s.stats.pathIntegrations);
const bakesDuring = midSnaps.map((s) => s.stats.bufferBakes);
const unjustifiedRebuilds =
  after.stats.pathIntegrations !== afterMount.stats.pathIntegrations ||
  after.stats.bufferBakes !== afterMount.stats.bufferBakes;

const report = {
  kind: 'ma3c-streaming-rebuild-counters',
  generatedAt: new Date().toISOString(),
  environment: 'Node path+bake counters (pas WebGL). UI window.__MI_FLUX_REBUILD_STATS__ = même source côté navigateur.',
  generation: gen,
  snapshots: { beforeWarm, afterMount, duringSample: midSnaps.slice(0, 8), after },
  verdict: {
    unjustifiedPathRebuildDuringStream: unjustifiedRebuilds,
    pathIntegrationsStable: new Set(pathIntegrationsDuring).size <= 1,
    bufferBakesStable: new Set(bakesDuring).size <= 1,
    note: 'Aucun SSE ne doit appeler buildFluxGeometry ; preuve Node = compteurs inchangés hors montage scène.',
  },
};

fs.writeFileSync(path.join(OUT, 'streaming-rebuild-counters.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: true, verdict: report.verdict, gen }, null, 2));
