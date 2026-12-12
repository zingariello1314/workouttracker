# A2 — Cause racine paroles (L21)

## Défaut utilisateur
« Des fois c'est bien calé, puis l'enchaînement bug, puis on se retrouve deux phrases plus tard. »
Vidéo utilisateur : **non fournie / inaccessible dans cette session**. Reproduction via code path + fixtures + musique réelle Spotify.

## Causes racines (combinées)

1. **Horloge double / stagnante (majeure)**  
   `AtmosphereLabRoot` calculait `timeline = useMemo(extrapolatePosition(selected), [selected])` sans tick.  
   Les paroles ne progressaient qu'à chaque snapshot GSMTC (~1 s). Le lecteur avait son propre intervalle 500 ms.  
   Conséquence : phrase « collée », puis saut de 1–2 lignes au prochain snapshot.

2. **Référence temporelle wall-clock**  
   Extrapolation via `Date.parse(_localReceivedAt)` + `Date.now()` (pas monotone).  
   Risque de dérive / resync brutale.

3. **Appariement LRCLIB naïf**  
   Premier hit `syncedLyrics || plainLyrics` sans score durée/album/version → timings d'une mauvaise version → sauts « deux phrases plus tard ».

4. **Présentation**  
   Une seule ligne sans continuité spatiale ; pas d'annulation de transition ; faux timings `i*4000` pour plain (corrigé : plain = non sync).

## Correctifs
- `playbackClock.js` : ancre monotone unique partagée lecteur+paroles
- `lyricsEngine.js` : parse robuste, dichotomie, scoring, générations
- `LyricsPanel.jsx` : styles + transitions interruptibles + diag + offset manuel
- Seek WinRT : ticks 100 ns (int)

## Preuves
- `lyricsEngine.test.mjs` (15 PASS)
- Lab A2 live + Scene Studio
- Seek observé 69249 → 69259 ms
