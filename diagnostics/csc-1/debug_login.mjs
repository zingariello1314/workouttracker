import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PROFILE = path.join(ROOT, '.local', 'csc-1', 'browser-profile-debug');
fs.rmSync(PROFILE, { recursive: true, force: true });
fs.mkdirSync(PROFILE, { recursive: true });
const USER = { username: `csc1dbg_${Date.now().toString(36)}`, password: 'Csc1Iso!99' };

const context = await chromium.launchPersistentContext(PROFILE, {
  channel: 'chrome', headless: true, viewport: { width: 1440, height: 960 }, args: ['--disable-extensions']
});
const page = context.pages()[0] || (await context.newPage());
await page.addInitScript(() => { window.__P8_RECIPE_ENABLE__ = true; });
await page.goto('http://localhost:3001', { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForFunction(() => Boolean(window.__P8_AUTH__) || Boolean(window.__P8_RECIPE__), null, { timeout: 120000 });
const created = await page.evaluate(async ({ username, password }) => {
  const { generateSalt, hashPassword } = await import('/src/utils/authCrypto.js');
  const authDb = await import('/src/utils/authIndexedDB.js');
  const id = crypto.randomUUID();
  const salt = generateSalt(16);
  const passwordHash = await hashPassword(password, salt);
  const now = new Date().toISOString();
  const createResult = await authDb.createUser({
    id, username, firstName: 'CSC1', lastName: 'Iso', email: `${username}@csc1.local`,
    emailVerified: true, passwordSalt: salt, passwordHash, avatarId: null, createdAt: now, updatedAt: now
  });
  const found = await authDb.getUserByUsername(username);
  const t0 = Date.now();
  while (window.__P8_AUTH__?.loading && Date.now() - t0 < 30000) await new Promise((r) => setTimeout(r, 100));
  const login = await window.__P8_AUTH__.login({ username, password, rememberMe: true });
  return {
    createResult,
    found: found ? { id: found.id, username: found.username, hasHash: Boolean(found.passwordHash), keys: Object.keys(found) } : null,
    login,
    authKeys: window.__P8_AUTH__ ? Object.keys(window.__P8_AUTH__) : null
  };
}, USER);
console.log(JSON.stringify(created, null, 2));
await context.close();
