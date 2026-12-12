import { test, expect } from '@playwright/test';

/**
 * A2C — validation navigateur minimale du lab Atmosphere.
 * Nécessite Vite sur :3001. Skip si indisponible.
 */
test.describe('Atmosphere Playback Clock runtime', () => {
  test('lab charge la révision clock v2 et expose __ATM_CLOCK__', async ({ page }) => {
    const res = await page.goto('http://127.0.0.1:3001/?atmosphereLab=1', {
      waitUntil: 'domcontentloaded',
      timeout: 20000
    }).catch(() => null);
    test.skip(!res || res.status() >= 400, 'Vite lab non disponible sur :3001');

    await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 20000 });
    const meta = await page.evaluate(async () => {
      // attendre hydratation
      for (let i = 0; i < 40; i += 1) {
        if (window.__ATM_CLOCK__?.revision) break;
        await new Promise((r) => setTimeout(r, 100));
      }
      return {
        revision: window.__ATM_CLOCK__?.revision || null,
        instanceId: window.__ATM_CLOCK__?.instanceId || null
      };
    });
    expect(meta.revision).toBe('a2c-runtime-clock-v2');
    expect(meta.instanceId).toBeTruthy();
  });
});
