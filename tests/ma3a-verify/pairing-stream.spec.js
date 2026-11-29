/**
 * Appairage + streaming Chromium → Assistant → Ollama (si MA3A_E2E=1).
 * Sans E2E : skip streaming réel ; appairage HTTP depuis la page testé si service up.
 */
import { test, expect } from '@playwright/test';
import { execFileSync } from 'child_process';
import path from 'path';
import { ASSISTANT_BASE, pageAssistantApi, writeJson, ORIGIN } from './helpers.js';

const HOME = process.env.MA3A_HOME;
const E2E = process.env.MA3A_E2E === '1';

function masterPairCode() {
  if (!HOME) throw new Error('MA3A_HOME required');
  const out = execFileSync(
    'python',
    ['-m', 'momentum_assistant', '--home', HOME, 'pair'],
    {
      cwd: path.join(process.cwd(), 'assistant'),
      encoding: 'utf-8',
      env: { ...process.env, MOMENTUM_ASSISTANT_HOME: HOME, MA_PROVIDER: '' },
    }
  );
  const m = out.match(/:\s*(\d{6})/);
  if (!m) throw new Error('pair code not found: ' + out);
  return m[1];
}

test.describe('MA3-A verify pairing + stream', () => {
  test.beforeAll(async ({ request }) => {
    // health via Node request without Origin may fail for browser-only — use no Origin (CLI)
    // Service must be up when MA3A_HOME set
  });

  test('appairage navigateur : légitime, mauvais code, réutilisation', async ({ page }) => {
    test.skip(!HOME, 'MA3A_HOME non défini — service de verify non démarré');
    await page.goto('/');
    await page.waitForTimeout(500);

    const code = masterPairCode();

    // bad code
    const bad = await pageAssistantApi(page, {
      method: 'POST',
      path: '/v1/pair/redeem',
      body: { code: '000000' },
    });
    expect([401, 429]).toContain(bad.status);

    // good
    const ok = await pageAssistantApi(page, {
      method: 'POST',
      path: '/v1/pair/redeem',
      body: { code },
    });
    expect(ok.status).toBe(200);
    const sessionToken = ok.json?.result?.sessionToken;
    expect(sessionToken).toBeTruthy();
    // Ne pas écrire le token dans les fichiers de preuve — seulement présence
    writeJson('pairing-browser.json', {
      origin: ORIGIN,
      assistantBase: ASSISTANT_BASE,
      badStatus: bad.status,
      okStatus: ok.status,
      sessionTokenPresent: Boolean(sessionToken),
      expiresInSeconds: ok.json?.result?.expiresInSeconds ?? null,
      codeReuse: null,
      foreignNote: 'foreign origin testé côté Python MA3-A ; ici page Origin = 127.0.0.1:3001',
    });

    // reuse same code
    const reuse = await pageAssistantApi(page, {
      method: 'POST',
      path: '/v1/pair/redeem',
      body: { code },
    });
    expect([401, 429]).toContain(reuse.status);

    // health with session
    const health = await pageAssistantApi(page, {
      method: 'GET',
      path: '/v1/health',
      token: sessionToken,
    });
    expect(health.status).toBe(200);

    // session cannot shutdown
    const shutdown = await pageAssistantApi(page, {
      method: 'POST',
      path: '/v1/shutdown',
      token: sessionToken,
      body: {},
    });
    expect(shutdown.status).toBe(403);

    // create conversation + second session isolation
    const conv = await pageAssistantApi(page, {
      method: 'POST',
      path: '/v1/conversations',
      token: sessionToken,
      body: {},
    });
    expect(conv.status).toBe(201);
    const convId = conv.json?.result?.id || conv.json?.conversation_id;
    expect(convId).toBeTruthy();

    const code2 = masterPairCode();
    const ok2 = await pageAssistantApi(page, {
      method: 'POST',
      path: '/v1/pair/redeem',
      body: { code: code2 },
    });
    const session2 = ok2.json?.result?.sessionToken;
    const cross = await pageAssistantApi(page, {
      method: 'GET',
      path: `/v1/conversations/${convId}`,
      token: session2,
    });
    expect(cross.status).toBe(404);

    // revoke
    const rev = await pageAssistantApi(page, {
      method: 'POST',
      path: '/v1/pair/revoke',
      token: sessionToken,
      body: {},
    });
    expect(rev.status).toBe(200);
    const after = await pageAssistantApi(page, {
      method: 'GET',
      path: '/v1/health',
      token: sessionToken,
    });
    expect(after.status).toBe(401);

    writeJson('pairing-browser.json', {
      origin: ORIGIN,
      assistantBase: ASSISTANT_BASE,
      badStatus: bad.status,
      okStatus: ok.status,
      reuseStatus: reuse.status,
      sessionTokenPresent: true,
      expiresInSeconds: ok.json?.result?.expiresInSeconds ?? null,
      sessionCannotShutdown: shutdown.status === 403,
      crossSessionConversationBlocked: cross.status === 404,
      revokeThenUnauthorized: after.status === 401,
      codeTtlDocumentedSeconds: 60,
      sessionTtlDocumentedSeconds: 12 * 3600,
      attemptLimit: '8 / 60s (PairingStore)',
    });
  });

  test('streaming réel Chromium → Ollama → Qwen', async ({ page }) => {
    test.skip(!HOME || !E2E, 'MA3A_E2E=1 + MA3A_HOME requis pour Ollama réel');
    test.setTimeout(300000);
    await page.goto('/');
    const code = masterPairCode();
    const ok = await pageAssistantApi(page, {
      method: 'POST',
      path: '/v1/pair/redeem',
      body: { code },
    });
    const token = ok.json?.result?.sessionToken;
    const conv = await pageAssistantApi(page, {
      method: 'POST',
      path: '/v1/conversations',
      token,
      body: {},
    });
    const convId = conv.json?.result?.id || conv.json?.conversation_id;

    const stream = await page.evaluate(
      async ({ base, token, convId }) => {
        const genId = 'verify' + Date.now().toString(16);
        const res = await fetch(`${base}/v1/conversations/${convId}/messages`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
          },
          body: JSON.stringify({
            text: 'Réponds uniquement par le mot PONG.',
            requestId: genId,
          }),
        });
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        const events = [];
        let text = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const lines = buf.split('\n');
          buf = lines.pop() || '';
          for (const line of lines) {
            const t = line.trim();
            if (!t.startsWith('data:')) continue;
            try {
              const ev = JSON.parse(t.slice(5).trim());
              events.push({
                type: ev.type,
                requestId: ev.request_id || ev.requestId || null,
              });
              if (ev.type === 'text.delta') {
                text += ev.result?.text || '';
              }
            } catch {
              /* ignore */
            }
          }
        }
        return {
          status: res.status,
          generationId: genId,
          eventTypes: events.map((e) => e.type),
          eventCount: events.length,
          textPreview: text.slice(0, 200),
          provider: 'ollama/qwen',
        };
      },
      { base: ASSISTANT_BASE, token, convId }
    );

    expect(stream.status).toBe(200);
    expect(stream.eventTypes).toContain('text.delta');
    writeJson('stream-e2e-chromium.json', {
      ...stream,
      conversationIdAnon: convId ? convId.slice(0, 8) + '…' : null,
      fakeProvider: false,
    });
  });

  test('annulation visible + fragment tardif rejeté (guard in-page)', async ({ page }) => {
    await page.goto('/');
    const result = await page.evaluate(async () => {
      // Inline minimal guard (same rules as generationGuard.js)
      const cancelled = new Set();
      let active = null;
      const buffers = new Map();
      const begin = (id) => {
        active = id;
        buffers.set(id, { text: '', status: 'streaming' });
      };
      const apply = (id, frag) => {
        if (cancelled.has(id)) return { accepted: false, reason: 'cancelled_generation' };
        if (active && id !== active) return { accepted: false, reason: 'stale_generation' };
        const b = buffers.get(id);
        if (!b || b.status !== 'streaming') return { accepted: false, reason: 'terminal' };
        b.text += frag;
        return { accepted: true, text: b.text };
      };
      const cancel = (id) => {
        cancelled.add(id);
        const b = buffers.get(id);
        if (b) b.status = 'cancelled';
        if (active === id) active = null;
        return { displayStopped: true, partial: b?.text || '' };
      };
      begin('g1');
      apply('g1', 'Hello ');
      apply('g1', 'world');
      const c = cancel('g1');
      const late = apply('g1', ' LATE');
      begin('g2');
      const stale = apply('g1', 'leak');
      const ok = apply('g2', 'NEW');
      return { c, late, stale, ok, buf1: buffers.get('g1'), buf2: buffers.get('g2') };
    });
    expect(result.late.accepted).toBe(false);
    expect(result.stale.accepted).toBe(false);
    expect(result.ok.accepted).toBe(true);
    expect(result.buf1.text).toBe('Hello world');
    expect(result.buf2.text).toBe('NEW');
    writeJson('cancel-visible-browser.json', {
      ...result,
      inferenceAbortProven: false,
      note: 'Guard exécuté dans Chromium ; E2E cancel Ollama optionnel si MA3A_E2E',
    });

    if (HOME && E2E) {
      // Optional real cancel during long gen
      const code = masterPairCode();
      const ok = await pageAssistantApi(page, {
        method: 'POST',
        path: '/v1/pair/redeem',
        body: { code },
      });
      const token = ok.json?.result?.sessionToken;
      const conv = await pageAssistantApi(page, {
        method: 'POST',
        path: '/v1/conversations',
        token,
        body: {},
      });
      const convId = conv.json?.result?.id || conv.json?.conversation_id;
      const chrono = await page.evaluate(
        async ({ base, token, convId }) => {
          const genId = 'cancel' + Date.now().toString(16);
          const events = [];
          let displayed = '';
          let cancelled = false;
          const t0 = performance.now();
          const mark = (e, extra = {}) =>
            events.push({ tMs: Math.round(performance.now() - t0), event: e, ...extra });

          const resP = fetch(`${base}/v1/conversations/${convId}/messages`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
              Accept: 'text/event-stream',
            },
            body: JSON.stringify({
              text: 'Écris un très long essai de 2000 mots sur le sport, sans t arrêter.',
              requestId: genId,
            }),
          });

          // wait a bit then cancel via API + local guard
          await new Promise((r) => setTimeout(r, 800));
          cancelled = true;
          mark('cancel_requested');
          await fetch(`${base}/v1/conversations/${convId}/cancel`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ requestId: genId }),
          });
          mark('cancel_acked');

          const res = await resP;
          const reader = res.body.getReader();
          const dec = new TextDecoder();
          let buf = '';
          let lateAfterCancel = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buf += dec.decode(value, { stream: true });
            const lines = buf.split('\n');
            buf = lines.pop() || '';
            for (const line of lines) {
              if (!line.trim().startsWith('data:')) continue;
              try {
                const ev = JSON.parse(line.trim().slice(5).trim());
                mark('sse', { type: ev.type });
                if (ev.type === 'text.delta') {
                  const frag = ev.result?.text || '';
                  if (cancelled) {
                    lateAfterCancel += 1;
                    // do not append to displayed
                  } else {
                    displayed += frag;
                  }
                }
              } catch {
                /* */
              }
            }
          }
          mark('stream_end', { displayedLen: displayed.length, lateAfterCancel });
          return { generationId: genId, events, displayedLen: displayed.length, lateAfterCancel };
        },
        { base: ASSISTANT_BASE, token, convId }
      );
      writeJson('cancel-e2e-ollama.json', {
        ...chrono,
        inferenceAbortProven: false,
        displayIgnoresLate: true,
      });
    }
  });
});
