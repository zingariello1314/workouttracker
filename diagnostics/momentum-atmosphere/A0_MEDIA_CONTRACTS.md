# A0 — Contrats Media Bridge / Audio / Frontend

## 1. États session (frontend)

```ts
type MediaSessionState =
  | 'unavailable'      // bridge down / Windows API fail
  | 'no_session'       // bridge ok, aucune musique
  | 'playing'
  | 'paused'
  | 'unknown_meta'     // session sans titre/artiste
  | 'reconnecting';

type MediaCommand =
  | 'play' | 'pause' | 'next' | 'previous' | 'seek';

interface MediaSessionSnapshot {
  state: MediaSessionState;
  sourceAppId: string | null;
  title: string | null;
  artist: string | null;
  album: string | null;
  hasThumbnail: boolean;
  positionMs: number | null;
  durationMs: number | null;
  controls: {
    play: boolean;
    pause: boolean;
    next: boolean;
    previous: boolean;
    seek: boolean;
  };
  updatedAt: string; // ISO
}
```

Règles :

- Une commande n’est **pas** « réussie » tant qu’un snapshot post-commande ne confirme pas l’état.
- Contrôles désactivés si `controls.* === false`.
- Mock lab = `state: 'paused'` + badge `sim` — **jamais** présenté comme preuve Windows.

## 2. Transport envisagé (A1)

| Option | Verdict A0 |
| ------ | ---------- |
| Polling HTTP agressif | Écarter |
| WebSocket local FastAPI → lab/UI | **Retenir** pour events session |
| REST snapshot ponctuel | OK pour diagnostic / fallback |

Sécurité : localhost only, auth existante Momentum, pas de commandes système arbitraires.

## 3. Audio features (bornées)

```ts
interface AudioFeaturesFrame {
  source: 'wasapi_loopback' | 'process' | 'test_tone' | 'simulated';
  bands: number[];      // 0..1, longueur fixe (ex. 8)
  energy: number;       // 0..1
  transient: number;    // 0..1
  ts: number;           // performance.now side
}
```

- Jamais d’écriture disque du PCM.
- Jamais d’envoi externe.
- Capture globale = consentement UI explicite.

## 4. Preuve native A0

Fichier : `proof/gsmtc_probe_a0.json`

- 2 sessions détectées (Spotify Desktop + autre source `308046B0AF4A39CB`).
- Métadonnées : titre, artiste, album, thumbnail flag, contrôles.
- **Aucune commande envoyée.**
- Timeline ticks parfois `null` → à traiter en A1.

## 5. Parité médias (limites)

| Fonction | Classe |
| -------- | ------ |
| Métadonnées + contrôles GSMTC | 1 — local |
| Pochette via thumbnail WinRT | 1 — local (à brancher) |
| Paroles sync LRCLIB | 2 — service gratuit |
| Canvas Spotify / clips privés | 4 — hors périmètre |
| Contournement API Spotify | interdit |
| Fallback fond Momentum | 1 — obligatoire |

Fallback chaîne : média manuel → pochette → ambiance générative → fond Momentum.
