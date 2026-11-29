#!/usr/bin/env node
/**
 * Copie les assets TRINITY autorisés depuis .local/trinity-reference/
 * vers public/trinity-assets/. Ne versionne rien — réservé à un usage local.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, '.local', 'trinity-reference');
const dstDir = join(root, 'public', 'trinity-assets');

const MAP = {
  'welcome.mp3': 'welcome.mp3',
  'init.mp3': 'init.mp3',
  'login.mp3': 'login.mp3',
  'train.mp3': 'train.mp3',
  'simulation.mp3': 'simulation.mp3',
  'helicopter.gif': 'helicopter.gif',
  'sniper.gif': 'sniper.gif',
  'trinitycove.jpg': 'trinitycove.jpg',
  'trini.png': 'trini.png',
  'share-tech-mono.woff2': 'share-tech-mono.woff2',
};

if (!existsSync(srcDir)) {
  console.error('[trinity-sync] Source manquante:', srcDir);
  console.error('Placez les assets autorisés dans .local/trinity-reference/ puis relancez.');
  process.exit(1);
}

mkdirSync(dstDir, { recursive: true });

let copied = 0;
for (const [from, to] of Object.entries(MAP)) {
  const src = join(srcDir, from);
  if (!existsSync(src)) {
    console.warn('[trinity-sync] absent:', from);
    continue;
  }
  copyFileSync(src, join(dstDir, to));
  const size = statSync(src).size;
  console.log(`[trinity-sync] ${to} (${size} octets)`);
  copied += 1;
}

console.log(`[trinity-sync] ${copied}/${Object.keys(MAP).length} fichiers copiés.`);
console.log('[trinity-sync] Contenu source:', readdirSync(srcDir).join(', '));
