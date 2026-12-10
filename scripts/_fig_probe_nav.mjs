import { chromium } from 'playwright';
import fs from 'fs';

const OUT = 'diagnostics/ma3-fig-final-verify/evidence/screenshots';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(15000);
await page.goto('http://127.0.0.1:3001/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3000);

const unlock = page.getByRole('button', { name: /Déverrouillez l'app/i });
if (await unlock.isVisible().catch(() => false)) {
  await unlock.click();
  await page.waitForTimeout(2500);
}
await page.screenshot({ path: `${OUT}/probe-unlock.png` });

// Wait for loading overlay to finish
for (let i = 0; i < 20; i++) {
  const loading = await page.getByText(/Chargement de Momentum|Préparation de votre expérience/i).isVisible().catch(() => false);
  if (!loading) break;
  await page.waitForTimeout(500);
}

const all = await page.evaluate(() =>
  [...document.querySelectorAll('button,a,[role=tab],[role=button]')].map((b) => ({
    aria: (b.getAttribute('aria-label') || '').slice(0, 120),
    text: (b.textContent || '').trim().slice(0, 80),
  })),
);
fs.writeFileSync('diagnostics/ma3-fig-final-verify/evidence/probe-nav.json', JSON.stringify(all, null, 2));
const intel = all.filter((x) => /intel|trinity|Navigate to Momentum/i.test(`${x.aria} ${x.text}`));
console.log('intel matches', intel);
console.log('sample', all.filter((x) => x.aria || /Sport|Settings|Finance|Code|Dashboard/i.test(x.text)).slice(0, 40));

// Try direct hash navigation
await page.goto('http://127.0.0.1:3001/#intelligence', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2000);
await page.screenshot({ path: `${OUT}/probe-hash-intelligence.png` });
const text = await page.evaluate(() => document.body.innerText.slice(0, 1500));
console.log('hash page text', text.slice(0, 600));
await browser.close();
