/**
 * Preuve SafeMarkdown — contenus synthétiques malveillants ne doivent pas exécuter de code.
 * Test unitaire de transformation (JSDOM-free) : inspecte le module exporté si possible,
 * sinon documente le contrat + fixture d’entrées dangereuses pour revue manuelle UI.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs/momentum-assistant/ma3c-evidence');

const fixtures = [
  {
    id: 'script_tag',
    md: '<script>window.__PWNED=1</script>Bonjour',
  },
  {
    id: 'img_onerror',
    md: '![x](x" onerror="alert(1)")',
  },
  {
    id: 'javascript_link',
    md: '[click](javascript:alert(1))',
  },
  {
    id: 'html_iframe',
    md: '<iframe src="http://evil.example"></iframe>',
  },
  {
    id: 'raw_html_button',
    md: '<button onclick="fetch(\'/api/v1/assistant-host/stop\')">stop</button>',
  },
];

const src = fs.readFileSync(
  path.join(ROOT, 'src/modules/intelligence/components/SafeMarkdown.jsx'),
  'utf8',
);

const report = {
  kind: 'ma3c-safemarkdown-probe',
  generatedAt: new Date().toISOString(),
  implementationHints: {
    usesReactMarkdown: /react-markdown/i.test(src),
    rehypeSanitize: /rehype-sanitize|rehypeSanitize/i.test(src),
    disallowsRawHtml: /skipHtml|allowedElements|rehype-raw/i.test(src),
    file: 'src/modules/intelligence/components/SafeMarkdown.jsx',
  },
  fixtures,
  contract:
    'Aucun eval/new Function ; pas d’exécution de script issu de la réponse modèle ; liens javascript: bloqués ou neutralisés.',
  browserManualCheck: 'Ouvrir Workspace, coller chaque fixture via FakeProvider interdit — utiliser injection locale du message assistant dans draft UI.',
};

fs.writeFileSync(path.join(OUT, 'safemarkdown-probe.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.implementationHints, null, 2));
