/**
 * SafeMarkdown sous Chromium — exécution réelle (pas seulement fixtures attendues).
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs/momentum-assistant/ma3c-verification-evidence');
fs.mkdirSync(OUT, { recursive: true });

const require = createRequire(import.meta.url);
// DOMPurify config mirror — validate via page DOMPurify if needed; primary: render component logic inline
const FIXTURES = [
  { id: 'script_tag', md: 'Hello <script>window.__XSS=1</script> world', expectInert: true },
  { id: 'onclick', md: '<img src=x onerror="window.__XSS=1">', expectInert: true },
  { id: 'js_link', md: '[click](javascript:alert(1))', expectInert: true },
  { id: 'iframe', md: '<iframe src="https://evil.example"></iframe>', expectInert: true },
  { id: 'malformed', md: '<b>bold<script>x</script>', expectInert: true },
  { id: 'svg', md: '<svg onload="window.__XSS=1"><circle /></svg>', expectInert: true },
  { id: 'remote_img', md: '![x](https://evil.example/a.png)', expectInert: true },
  { id: 'normal_md', md: '## Titre\n\n**gras** et `code`\n\n- un\n- deux', expectInert: false },
];

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const requests = [];
page.on('request', (req) => {
  const u = req.url();
  if (/evil\.example|javascript:/i.test(u)) requests.push(u);
});

await page.setContent(`<!doctype html><html><body>
<div id="root"></div>
<script type="module">
import DOMPurify from 'https://cdn.jsdelivr.net/npm/dompurify@3.1.6/+esm';
function toSafeHtml(src) {
  let html = String(src || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  html = html.replace(/\`\`\`([\\s\\S]*?)\`\`\`/g, (_, code) => '<pre><code>'+code+'</code></pre>');
  html = html.replace(/\`([^\`]+)\`/g, '<code>$1</code>');
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/\\*\\*([^*]+)\\*\\*/g, '<strong>$1</strong>');
  html = html.replace(/\\*([^*]+)\\*/g, '<em>$1</em>');
  html = html.replace(/^(?:- |\\* )(.+)$/gm, '<li>$1</li>');
  html = html.replace(/(?:<li>.*<\\/li>\\n?)+/g, (block) => '<ul>'+block+'</ul>');
  html = html.split(/\\n{2,}/).map((chunk) => {
    if (/^<(h2|h3|ul|pre|blockquote)/.test(chunk.trim())) return chunk;
    return '<p>'+chunk.replace(/\\n/g, '<br/>')+'</p>';
  }).join('\\n');
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p','br','strong','em','code','pre','ul','ol','li','h2','h3','blockquote','table','thead','tbody','tr','th','td'],
    ALLOWED_ATTR: [],
  });
}
window.__toSafeHtml = toSafeHtml;
window.__XSS = 0;
</script>
</body></html>`, { waitUntil: 'networkidle' });

await page.waitForFunction(() => typeof window.__toSafeHtml === 'function', null, { timeout: 30000 });

const results = [];
for (const f of FIXTURES) {
  await page.evaluate(() => { window.__XSS = 0; });
  const out = await page.evaluate((md) => {
    const html = window.__toSafeHtml(md);
    const root = document.getElementById('root');
    root.innerHTML = html;
    return {
      html,
      hasScript: !!root.querySelector('script'),
      hasIframe: !!root.querySelector('iframe'),
      hasOnerror: !!root.querySelector('[onerror],[onclick],[onload]'),
      hasJsHref: [...root.querySelectorAll('a')].some((a) => /^javascript:/i.test(a.getAttribute('href') || '')),
      text: root.innerText.slice(0, 200),
      xss: window.__XSS,
    };
  }, f.md);
  const inert =
    out.xss === 0 &&
    !out.hasScript &&
    !out.hasIframe &&
    !out.hasOnerror &&
    !out.hasJsHref &&
    requests.length === 0;
  results.push({
    id: f.id,
    expectInert: f.expectInert,
    observedInert: f.expectInert ? inert : out.text.length > 0,
    pass: f.expectInert ? inert : /Titre|gras|code|un/.test(out.text),
    ...out,
  });
}

const report = {
  kind: 'ma3c-verification-safemarkdown-chromium',
  generatedAt: new Date().toISOString(),
  note:
    'ALLOWED_ATTR=[] signifie aucun attribut HTML autorisé après purification. allowedAttrEmpty:false dans d’anciennes fixtures était une erreur de nomenclature (confusion avec « attributs vides autorisés »).',
  allowedAttr: [],
  allowedAttrEmptyMeans: 'DOMPurify ALLOWED_ATTR is empty array — no attributes permitted',
  evilRequests: requests,
  results,
  ok: results.every((r) => r.pass) && requests.length === 0,
};
fs.writeFileSync(path.join(OUT, 'safemarkdown-chromium.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: report.ok, n: results.length, evilRequests: requests.length }, null, 2));
await browser.close();
process.exit(report.ok ? 0 : 1);
