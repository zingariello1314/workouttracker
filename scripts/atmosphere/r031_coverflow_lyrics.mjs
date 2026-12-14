/**
 * R031 ART — Cover Flow via __ATM_SET_COVER_HISTORY__ + changement LRC.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R031_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const DEMO_A = `[00:00.00]Track Alpha line one
[00:03.00]Track Alpha line two`;
const DEMO_B = `[00:00.00]Track Beta completely different
[00:03.00]Track Beta sync proof`;

const covers = [
  { hash: 'h1', title: 'Alpha', artist: 'A', src: '/wallpaper-bank/thumbs/w201.webp', thumbnailDataUrl: '/wallpaper-bank/thumbs/w201.webp' },
  { hash: 'h2', title: 'Beta', artist: 'B', src: '/wallpaper-bank/thumbs/w264.webp', thumbnailDataUrl: '/wallpaper-bank/thumbs/w264.webp' },
  { hash: 'h3', title: 'Gamma', artist: 'C', src: '/wallpaper-bank/thumbs/w210.webp', thumbnailDataUrl: '/wallpaper-bank/thumbs/w210.webp' }
];

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
let report = { round: 'R031', ok: false };

async function waitLab() {
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) return;
    await page.waitForTimeout(500);
  }
}

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await waitLab();

  await page.evaluate(({ demoA }) => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    const lyrics = scene.items.find((i) => i.type === 'lyrics');
    if (lyrics) {
      lyrics.visible = true;
      lyrics.props = {
        ...(lyrics.props || {}),
        localLrcText: demoA,
        emptyMode: 'show',
        allowLrclib: false,
        model: 'monumental'
      };
    }
    const cf = scene.items.find((i) => i.type === 'coverFlow');
    if (cf) {
      cf.visible = true;
      cf.props = { ...(cf.props || {}), mode: 'flow', hideWhenSingle: false };
    }
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
  }, { demoA: DEMO_A });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  await waitLab();
  await page.waitForTimeout(800);

  const seeded = await page.evaluate((items) => {
    if (typeof window.__ATM_SET_COVER_HISTORY__ === 'function') {
      return window.__ATM_SET_COVER_HISTORY__(items);
    }
    return false;
  }, covers);
  await page.waitForTimeout(600);

  const coverSnap = await page.evaluate(() => {
    const root =
      document.querySelector('[data-testid="atm-coverflow"]') ||
      document.querySelector('.atm-coverflow');
    const imgs = root ? [...root.querySelectorAll('img')] : [];
    return {
      present: Boolean(root),
      imgCount: imgs.length,
      provenance: imgs.slice(0, 5).map((i) => i.getAttribute('src') || i.currentSrc),
      historyClass: imgs.length > 0 ? 'non_empty_ok' : root ? 'present_empty' : 'missing'
    };
  });

  const lyricsBefore = await page.evaluate(() => {
    const el = document.querySelector('[data-lyrics-model], .atm-lyrics');
    return (el?.innerText || document.body.innerText || '').slice(0, 300);
  });

  await page.evaluate((demoB) => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    const lyrics = scene.items.find((i) => i.type === 'lyrics');
    if (lyrics) {
      lyrics.visible = true;
      lyrics.props = { ...(lyrics.props || {}), localLrcText: demoB, emptyMode: 'show' };
    }
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
  }, DEMO_B);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  await waitLab();
  await page.evaluate((items) => {
    window.__ATM_SET_COVER_HISTORY__?.(items);
  }, covers);
  await page.waitForTimeout(900);

  const lyricsAfter = await page.evaluate(() => {
    const el = document.querySelector('[data-lyrics-model], .atm-lyrics');
    return (el?.innerText || document.body.innerText || '').slice(0, 300);
  });

  const trackChanged = /Beta/i.test(lyricsAfter) && /Alpha/i.test(lyricsBefore);

  report = {
    round: 'R031',
    origin: ORIGIN,
    coverSeeded: seeded,
    coverFlow: coverSnap,
    lyrics: {
      before: lyricsBefore.slice(0, 120),
      after: lyricsAfter.slice(0, 120),
      trackChanged
    },
    ok: Boolean(trackChanged && coverSnap.present && (coverSnap.imgCount > 0 || seeded))
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
} finally {
  writeFileSync(join(PROOF, 'r031_coverflow_lyrics.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await browser.close().catch(() => {});
}
process.exit(report.ok ? 0 : 1);
