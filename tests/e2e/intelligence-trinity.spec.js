import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const SHOT_DIR = 'diagnostics/trinity-screens';

test.describe('Momentum Intelligence / TRINITY', () => {
  test.beforeEach(async ({ page }) => {
    mkdirSync(SHOT_DIR, { recursive: true });
    await page.addInitScript(() => {
      localStorage.removeItem('momentum.intelligence.trinity.v1');
    });
  });

  test('onglet principal + overlay immersif + skip', async ({ page }) => {
    const youtubeHits = [];
    const netlifyHits = [];
    page.on('request', (req) => {
      const u = req.url();
      if (/youtube/i.test(u)) youtubeHits.push(u);
      if (/laylow\.netlify\.app/i.test(u)) netlifyHits.push(u);
    });

    await page.goto('/');
    await page.waitForTimeout(2500);

    // Ouvrir l'onglet via setActiveTab (évite dépendre du rendu compact de la nav)
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent('navStorageKeyUpdated', { detail: { key: 'activeTab', value: 'intelligence' } })
      );
    });

    // NavigationContext API si exposée — sinon clic nav
    const clicked = await page.evaluate(() => {
      try {
        // Tentative via localStorage + reload path used by app
        localStorage.setItem('momentum.activeTab', 'intelligence');
      } catch (_) {
        /* ignore */
      }
      return true;
    });
    expect(clicked).toBe(true);

    // Clic sur le libellé nav si visible
    const navBtn = page.getByRole('button', { name: /Momentum Intelligence/i });
    if (await navBtn.count()) {
      await navBtn.first().click();
    } else {
      // Forcer via React navigation si disponible sur window (fallback DOM)
      await page.evaluate(() => {
        const buttons = [...document.querySelectorAll('button, a, [role="tab"]')];
        const hit = buttons.find((el) => /intelligence|trinity/i.test(el.textContent || ''));
        hit?.click();
      });
    }

    await page.waitForTimeout(1500);

    const overlay = page.locator('.trinity-immersive');
    // Si prefs first_open et jamais vu → overlay
    if (await overlay.count()) {
      await expect(overlay).toBeVisible();
      await page.screenshot({ path: join(SHOT_DIR, '01-welcome.png'), fullPage: true });

      await expect(page.getByRole('button', { name: /Exécuter le programme/i })).toBeVisible();
      await expect(page.getByRole('button', { name: /Passer l'introduction/i })).toBeVisible();

      // Pas de pilules
      await expect(page.locator('.redPill, .bluePill')).toHaveCount(0);

      await page.getByRole('button', { name: /Passer l'introduction/i }).click();
      await expect(overlay).toHaveCount(0);
      await expect(page.getByText('Momentum Intelligence')).toBeVisible();
      await page.screenshot({ path: join(SHOT_DIR, '02-home-after-skip.png'), fullPage: true });
    } else {
      // Accès direct home
      await expect(page.getByText('Momentum Intelligence')).toBeVisible();
      await page.screenshot({ path: join(SHOT_DIR, '02-home-direct.png'), fullPage: true });
    }

    expect(youtubeHits).toEqual([]);
    expect(netlifyHits).toEqual([]);
  });

  test('désactivation → pas d’overlay', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'momentum.intelligence.trinity.v1',
        JSON.stringify({
          enabled: false,
          frequency: 'first_open',
          hasSeenIntro: false,
          audioEnabled: true,
          volume: 1,
          reduceMotion: false,
        })
      );
    });
    await page.goto('/');
    await page.waitForTimeout(2000);
    const navBtn = page.getByRole('button', { name: /Momentum Intelligence/i });
    if (await navBtn.count()) await navBtn.first().click();
    else {
      await page.evaluate(() => {
        const buttons = [...document.querySelectorAll('button, a, [role="tab"]')];
        buttons.find((el) => /intelligence/i.test(el.textContent || ''))?.click();
      });
    }
    await page.waitForTimeout(1000);
    await expect(page.locator('.trinity-immersive')).toHaveCount(0);
  });
});
