# Assets TRINITY (hors dépôt)

Les fichiers audio, GIF, images et polices issus de l’expérience de référence
**ne sont pas versionnés**. Ils doivent être importés localement uniquement si
les droits / autorisations nécessaires sont établis.

## Import local

Depuis la racine du dépôt :

```bash
node scripts/trinity-sync-assets.mjs
```

Ce script copie les ressources depuis `.local/trinity-reference/` vers
`public/trinity-assets/` (chemins attendus par le module).

## Placeholders

Sans assets autorisés, le module utilise `placeholders/` (clairement
identifiés comme remplacements de test). Ne pas présenter ces fichiers
comme les originaux.

## Fichiers attendus

| Fichier | Rôle |
|---|---|
| `welcome.mp3` | Accueil |
| `init.mp3` | Code personnel |
| `login.mp3` | Authentification narrative |
| `train.mp3` | Première séquence d’entraînement |
| `simulation.mp3` | Simulation finale |
| `trinitycove.jpg` | Pochette accueil |
| `trini.png` | Illustration login |
| `helicopter.gif` | Mode hélicoptère (artistique) |
| `sniper.gif` | Mode sniper (artistique) |
| `share-tech-mono.woff2` | Typographie Share Tech Mono |
