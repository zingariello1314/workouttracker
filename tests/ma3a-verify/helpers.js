import fs from 'fs';
import path from 'path';

export const VERIFY_DIR = path.join(process.cwd(), 'assistant', 'eval', 'ma3a-verify');
export const ASSISTANT_BASE =
  process.env.MA3A_ASSISTANT_BASE || 'http://127.0.0.1:18766';
export const ORIGIN = 'http://127.0.0.1:3001';

export function ensureVerifyDir() {
  fs.mkdirSync(VERIFY_DIR, { recursive: true });
}

export function writeJson(name, data) {
  ensureVerifyDir();
  const p = path.join(VERIFY_DIR, name);
  fs.writeTextSync
    ? fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n', 'utf-8')
    : fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n', 'utf-8');
  return p;
}

export async function measureLongTasks(page, durationMs = 2000) {
  return page.evaluate(async (ms) => {
    const entries = [];
    const obs = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        entries.push({ name: e.name, duration: e.duration, startTime: e.startTime });
      }
    });
    try {
      obs.observe({ type: 'longtask', buffered: true });
    } catch {
      /* unsupported */
    }
    await new Promise((r) => setTimeout(r, ms));
    obs.disconnect();
    return entries;
  }, durationMs);
}

/**
 * Client minimal dans le contexte page (réutilise la logique d'auth Origin navigateur).
 */
export async function pageAssistantApi(page, { method, path, token, body, origin = ORIGIN }) {
  return page.evaluate(
    async ({ method, path, token, body, base, origin }) => {
      const headers = {
        Accept: method.includes('messages') ? 'text/event-stream' : 'application/json',
      };
      if (token) headers.Authorization = `Bearer ${token}`;
      if (body != null) headers['Content-Type'] = 'application/json';
      // fetch from page → Origin is the page origin automatically
      const res = await fetch(`${base}${path}`, {
        method,
        headers,
        body: body != null ? JSON.stringify(body) : undefined,
      });
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('text/event-stream')) {
        const text = await res.text();
        return { status: res.status, streamText: text.slice(0, 8000), ok: res.ok };
      }
      const json = await res.json().catch(() => ({}));
      return { status: res.status, json, ok: res.ok };
    },
    { method, path, token, body, base: ASSISTANT_BASE, origin }
  );
}
