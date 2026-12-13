/**
 * R023 A4 — consommation unique (par chargement de page) du handoff Atmosphere → Accueil.
 * Résultat mémorisé : StrictMode double-invoque les initialiseurs d'état.
 * Le handoff n'est PAS une autorisation : App Lock / Auth restent seuls juges.
 */
import { consumeUnlockHandoff } from './unlockHandoff.js';

let cached = null;

export function consumeAtmosphereHandoffOnce() {
  if (cached !== null) return cached;
  try {
    const res = consumeUnlockHandoff();
    cached = Boolean(res.ok && String(res.payload?.reason || '').length > 0);
  } catch {
    cached = false;
  }
  return cached;
}

/** Tests uniquement. */
export function __resetAtmosphereHandoffConsumerForTests() {
  cached = null;
}
