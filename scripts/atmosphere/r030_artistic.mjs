/**
 * R030 artistique — reload pack réel (pas d’événement fantôme).
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R030_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const LYRIC_STYLES = [
  'monumental',
  'flow',
  'cinema',
  'echo',
  'karaoke',
  'spread',
  'typewriter',
  'minimal'
];
const EDGE_STYLES = ['ambient', 'pulse', 'liquid', 'liquid-wave'];
const DEMO_LRC = `[00:00.00]Ligne une Atmosphere
[00:03.00]Ligne deux sync
[00:06.00]Ligne trois preuve`;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
let report = { round: 'R030', ok: false };

async function waitLab() {
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) {
      return;
    }
    await page.waitForTimeout(600);
  }
}

async function applyPack(mutatorFn) {
  await page.evaluate((fnBody) => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    if (!pack?.scenes?.length) return false;
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    // eslint-disable-next-line no-new-func
    new Function('scene', 'pack', fnBody)(scene, pack);
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
    return true;
  }, mutatorFn);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  await waitLab();
  await page.waitForTimeout(900);
}

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1`, {
    waitUntil: 'domcontentloaded',
    timeout: 60_000
  });
  await waitLab();

  const lyricResults = [];
  for (const model of LYRIC_STYLES) {
    await applyPack(`
      pack.labFlags = { ...(pack.labFlags||{}), simAudio: true };
      const lyrics = scene.items.find(i => i.type === 'lyrics');
      if (lyrics) {
        lyrics.visible = true;
        lyrics.props = Object.assign({}, lyrics.props||{}, {
          model: ${JSON.stringify(model)},
          localLrcText: ${JSON.stringify(DEMO_LRC)},
          emptyMode: 'show',
          allowLrclib: false
        });
      }
    `);
    const snap = await page.evaluate((m) => {
      const root =
        document.querySelector(`[data-lyrics-model="${m}"]`) ||
        document.querySelector('[data-lyrics-model]') ||
        document.querySelector('.atm-lyrics');
      const text = (root?.innerText || root?.textContent || document.body.innerText || '').slice(0, 400);
      return {
        model: m,
        modelAttr: root?.getAttribute('data-lyrics-model') || null,
        hasText: /Ligne|Atmosphere|sync|preuve/i.test(text),
        fontsLoaded: [...document.fonts].filter((f) => f.status === 'loaded').length
      };
    }, model);
    lyricResults.push(snap);
  }

  const edgeResults = [];
  for (const style of EDGE_STYLES) {
    await applyPack(`
      pack.labFlags = { ...(pack.labFlags||{}), simAudio: true };
      const edge = scene.items.find(i => i.type === 'edge');
      if (edge) {
        edge.visible = true;
        edge.props = Object.assign({}, edge.props||{}, { style: ${JSON.stringify(style)} });
      }
    `);
    const snap = await page.evaluate(() => {
      const c = document.querySelector('canvas.atm-edge');
      return {
        present: Boolean(c),
        style: c?.getAttribute('data-style'),
        family: c?.getAttribute('data-style-family'),
        level: c?.getAttribute('data-level')
      };
    });
    edgeResults.push({ requested: style, ...snap });
  }

  await applyPack(`
    scene.background = Object.assign({}, scene.background||{}, {
      mode: 'rotate', rotationSec: 1, mediaIds: ['w201','w264','w210']
    });
    const cf = scene.items.find(i => i.type === 'coverFlow');
    if (cf) {
      cf.visible = true;
      cf.props = Object.assign({}, cf.props||{}, { mode: 'flow', hideWhenSingle: false });
    }
  `);
  const wallpaper = await page.evaluate(async () => {
    const el = () => document.querySelector('[data-testid="atm-wallpaper"]');
    const id1 = el()?.getAttribute('data-bg-id');
    await new Promise((r) => setTimeout(r, 1600));
    const id2 = el()?.getAttribute('data-bg-id');
    return { id1, id2, rotated: Boolean(id1 && id2 && id1 !== id2) };
  });
  const coverFlow = await page.evaluate(() => {
    const root =
      document.querySelector('[data-testid="atm-coverflow"]') ||
      document.querySelector('.atm-coverflow') ||
      document.querySelector('[class*="coverflow" i]');
    const imgs = root ? [...root.querySelectorAll('img')] : [];
    return {
      present: Boolean(root),
      imgCount: imgs.length,
      provenance: imgs.slice(0, 4).map((i) => i.getAttribute('src') || i.currentSrc || null)
    };
  });

  const menus = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) =>
      /Scene Studio|Éditer|Studio/i.test(b.textContent || '')
    );
    btn?.click();
    return { studioLabel: btn?.textContent?.trim() || null };
  });
  await page.waitForTimeout(700);
  const studioOpen = await page.evaluate(() =>
    Boolean(
      document.querySelector('.atm-studio, [data-testid="atm-studio"]') ||
        [...document.querySelectorAll('h2,h3')].some((h) =>
          /Wallpaper|Inspecteur|Scene|Studio/i.test(h.textContent || '')
        )
    )
  );

  const lyricsOk = lyricResults.filter((r) => r.hasText || r.modelAttr).length >= 5;
  const edgeDistinct = new Set(edgeResults.map((r) => r.family || r.style).filter(Boolean));
  const edgeOk = edgeResults.filter((r) => r.present).length >= 3 && edgeDistinct.size >= 2;

  report = {
    round: 'R030',
    origin: ORIGIN,
    lyrics: { results: lyricResults, ok: lyricsOk },
    edge: { results: edgeResults, families: [...edgeDistinct], ok: edgeOk },
    wallpaper,
    coverFlow,
    menus: { ...menus, studioOpen },
    ok: Boolean(lyricsOk && edgeOk)
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
} finally {
  writeFileSync(join(PROOF, 'r030_artistic.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await browser.close().catch(() => {});
}
process.exit(report.ok ? 0 : 1);
