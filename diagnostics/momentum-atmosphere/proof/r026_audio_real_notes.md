# R026 AXE 3 — AUDIO-REAL (notes)

## État

- Capture isolée : `media/useAtmosphereAudioCapture.js` (consent → `/audio/start` → `connectAudioFeatures` → stop hide/révocation).
- Idle `audioLevel = 0` (plus de 0.15 fantôme) pour Edge sans fausse réactivité.
- `EdgeLighting` : défauts `audioLevel=0`, `sourceLabel='idle'` (plus `sim` / 0.2).
- LabRoot : `audioSourceLabel={sim | real | idle}` selon flags/consent.

## WS / logs

- Client WS audio/média : pas de `console.log` par message (déjà propre).
- Backend `atmosphere_audio_engine` : exception seulement ; pas de spam features.

## Preuve Chromium restante

API `:8000` health OK. Front `:3001` — préférer `/index.html?atmosphereLab=1` jusqu’au redémarrage Vite (plugin SPA fallback ajouté).

```bash
# API smoke (sans UI)
python scripts/atmosphere/a1c_audio_capture_smoke.py
# Edge natif (Lab up, sans simAudio)
node scripts/atmosphere/r024_edge_ambient_native.mjs
```
