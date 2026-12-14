/**
 * Modulation musicale Edge — IAE-01/02
 * Triple temporalité : attaques / spectral / ambiance lente. Signal natif uniquement.
 */

export function createEdgeAudioMod({
  attackMs = 90,
  releaseMs = 420,
  silenceThreshold = 0.045,
  adaptRate = 0.002
} = {}) {
  let env = 0;
  let ambience = 0;
  let bassEnv = 0;
  let midEnv = 0;
  let trebleEnv = 0;
  let fluxEnv = 0;
  let remanence = 0;
  let peakEma = 0.25;
  let prevEnergy = 0;
  let prevBands = null;

  const smooth = (cur, target, atk, rel, dt) => {
    const tau = target > cur ? atk : rel;
    const k = 1 - Math.exp(-dt / Math.max(0.001, tau));
    return cur + (target - cur) * k;
  };

  return {
    step({
      energy = 0,
      bands = null,
      dt = 0.016,
      attackMs: atkMs = attackMs,
      releaseMs: relMs = releaseMs,
      silenceThreshold: sil = silenceThreshold
    }) {
      const raw = Math.min(1, Math.max(0, Number(energy) || 0));
      const hasBands = Array.isArray(bands) && bands.length >= 4;
      const atk = Math.max(0.02, Number(atkMs) || 90) / 1000;
      const rel = Math.max(0.05, Number(relMs) || 420) / 1000;
      const atkFast = Math.min(atk, 0.045);
      const relFast = Math.min(rel, 0.11);
      const atkMid = Math.max(atk, 0.12);
      const relMid = Math.max(rel, 0.35);
      const atkSlow = Math.max(atk * 2.2, 0.45);
      const relSlow = Math.max(rel * 2.5, 1.1);

      // Normalisation adaptative (calme lisible, intense non saturé)
      const peakTarget = Math.max(raw, peakEma * 0.985);
      peakEma = peakEma * (1 - adaptRate * 2) + peakTarget * adaptRate * 2;
      peakEma = Math.max(0.08, Math.min(1, peakEma));
      const norm = Math.min(1, raw / peakEma);

      env = smooth(env, norm, atk, rel, dt);
      ambience = smooth(ambience, norm, atkSlow, relSlow, dt);
      const silent = env < sil && raw < sil && ambience < sil * 1.4;

      let bassT = silent ? 0 : norm;
      let midT = silent ? 0 : norm * 0.7;
      let trebleT = silent ? 0 : norm * 0.55;
      let spectralFlux = 0;
      if (hasBands && !silent) {
        const n = bands.length;
        const b0 = bands[0] || 0;
        const b1 = bands[1] || 0;
        const bm = bands[Math.floor(n / 2)] || 0;
        const bt = bands[n - 1] || 0;
        const bt2 = bands[n - 2] || 0;
        bassT = Math.min(1, (b0 * 1.15 + b1) / 2);
        midT = Math.min(1, bm);
        trebleT = Math.min(1, (bt + bt2) / 2);
        if (Array.isArray(prevBands) && prevBands.length === n) {
          let acc = 0;
          for (let i = 0; i < n; i += 1) acc += Math.abs((bands[i] || 0) - (prevBands[i] || 0));
          spectralFlux = Math.min(1, acc / n);
        }
        prevBands = bands.slice();
      } else {
        prevBands = null;
      }

      bassEnv = smooth(bassEnv, silent ? 0 : bassT, atkSlow, relSlow, dt);
      midEnv = smooth(midEnv, silent ? 0 : midT, atkMid, relMid, dt);
      trebleEnv = smooth(trebleEnv, silent ? 0 : trebleT, atkFast, relFast, dt);

      const flux = Math.max(0, norm - prevEnergy);
      prevEnergy = norm;
      fluxEnv = smooth(
        fluxEnv,
        silent ? 0 : Math.min(1, flux * 4.2 + spectralFlux * 1.6),
        atkFast,
        relFast,
        dt
      );

      remanence = smooth(remanence, silent ? 0 : Math.min(1, ambience * 0.85 + fluxEnv * 0.2), atkSlow, relSlow * 1.2, dt);

      const punch = silent ? 0 : Math.min(1, fluxEnv * 0.9 + trebleEnv * 0.22);
      const body = silent ? remanence * 0.35 : Math.min(1, 0.15 + 0.55 * env + 0.35 * ambience);
      const depth = silent ? remanence * 0.25 : Math.min(1, bassEnv);
      const detail = silent ? 0 : Math.min(1, trebleEnv);

      return {
        silent,
        energy: silent ? remanence * 0.2 : env,
        raw,
        norm,
        bass: bassEnv,
        mid: midEnv,
        treble: trebleEnv,
        flux: fluxEnv,
        spectralFlux,
        ambience,
        remanence,
        punch,
        body,
        depth,
        detail,
        reactive: hasBands ? 'bands' : 'energy'
      };
    },
    reset() {
      env = ambience = bassEnv = midEnv = trebleEnv = fluxEnv = remanence = 0;
      peakEma = 0.25;
      prevEnergy = 0;
      prevBands = null;
    }
  };
}
