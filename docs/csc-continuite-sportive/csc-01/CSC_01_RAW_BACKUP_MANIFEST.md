# CSC-0.1 — Manifeste des sauvegardes brutes

**Date de capture initiale :** 2026-12-23T21:05:58.222Z  
**Source :** Chrome Default, copie fichier pendant que Chrome était ouvert.  
**Limite :** snapshot potentiellement légèrement incohérent (fichiers LevelDB copiés à chaud).  
**Emplacement :** `.local/csc-01/raw/` (hors Git).

Les dumps JSON d’interprétation sont distincts des copies brutes.

## Copies fichiers

| Source | Origine | Fichiers | Octets | SHA-256 |
|---|---|---|---|---|
| IndexedDB leveldb | localhost:3001 | 22 | 32 955 063 | `4a437668c8854ab1553d8b766576434aee2aa80e5ddbe8546dcb624afb97b9bc` |
| IndexedDB blob | localhost:3001 | 295 | 703 190 666 | `271b4a1cb2b04dcb718eac88df9ac44505e90d5238800428d435b76a8045bdd0` |
| IndexedDB leveldb | 127.0.0.1:3001 | 7 | 28 241 | `8860a4b51e5351bc58dfc265c92664b87606d897aec861faba5a33ede7608e9e` |
| IndexedDB leveldb | 127.0.0.1:4173 | 8 | 38 387 | `ffcc7ec6987a8d8f8b9f8ac5b03e14a91411bc11d72d049f41ee68846fe6f3f6` |
| IndexedDB leveldb | 127.0.0.1:5173 | 5 | 62 384 | `c072e84feb869c2ded996174fa7ecfddb179319b51ca1640c43b72e1de172f49` |
| IndexedDB leveldb | localhost:3002 | 7 | 849 885 | `7a0b4996af432fdf5176c0cfc331439dc87e612623a13a47d32773e7e6c6a76d` |
| IndexedDB leveldb | localhost:3012 | 6 | 73 539 | `8fd3b515fc6d6858ec8fdb3c1da1fdb8e65c5676f381255f5169c8c7b5314fbd` |
| IndexedDB leveldb | 127.0.0.1:3010 | 7 | 92 075 | `d07266ac07037a78889644e2e83b8a6bce41ae7d5e65b9854592b004509daf7e` |
| IndexedDB leveldb | 127.0.0.1:3011 | 7 | 41 696 | `d387d97e0764d4d0aeb2e13c247e7aba3521a18f5726fe4f38989e8b5de1edf6` |
| IndexedDB leveldb | 127.0.0.1:3012 | 7 | 44 314 | `950054ee253fdcd65732542fefd4d693fd96fccf2548057604f6fcaef2f57ff5` |
| IndexedDB leveldb | 127.0.0.1:3014 | 7 | 64 075 | `5da9cd58a397bb3ed82b21dd9591eb387b8aa8386e36dcc214ca1cacb7ca619e` |
| IndexedDB leveldb | 127.0.0.1:3027 | 6 | 31 318 | `291b5be0628649fab94a8829562c38f6c2cfc0ebdd21d98ceeb151675f6dd6c0` |
| Local Storage leveldb | toutes origines Chrome Default | 35 | 74 725 792 | `aaf831fc973bfecf51d20a80a6d0e1b9000832897c178cce167c35dc29fb3fb6` |

Le manifeste machine complet est `.local/csc-01/raw/MANIFEST_RAW_FILES.json`.

## Garanties

- Copie sans transformation, sans fusion, sans dédoublonnage, sans normalisation de dates.
- Lecture IndexedDB ultérieure via `favicon.ico` sur un profil Playwright temporaire alimenté par la copie.
- Aucun export applicatif utilisé comme substitut de sauvegarde brute.
- Relance après intervention : 138 séances, 39 334 répétitions, 0 justification, `lastSaved` inchangé.

## Sources non capturées

- Profils Chrome autres que Default s’ils contenaient un jour des données hors localhost.
- Exports JSON éventuellement stockés hors du navigateur (Téléchargements, disques externes).
- Données cloud éventuelles.
- Ancien état LevelDB déjà compacté, inaccessible par lecture des fichiers actuels.
