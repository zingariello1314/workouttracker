# TR0/TR1 — Audit HAR `laylow.netlify.app` & inventaire TRINITY

Date : 2026-11-29  
Source : export HAR fourni (≈116 requêtes, ≈7,02 Mo)  
Extraction locale : `.local/trinity-reference/` (hors git)

## 1. Nature du bundle

Le JavaScript livré (`main-Cwz6pePw.js`, extrait `main.js`) est un **bundle Vite/React minifié**, pas le projet source.  
Il ne doit **pas** être exécuté dans Momentum. L’implémentation TRINITY est une réécriture indépendante.

Fichiers d’erreur (`Error-*.js/css`) : chunk React Router / page d’erreur — **hors parcours**.

## 2. Ressources indispensables au parcours Momentum

| Ressource | Taille locale | Intégrité | Usage |
|---|---:|---|---|
| `welcome.mp3` | 69 706 | OK (HAR 206 Content-Range complet) | Écran exécution |
| `init.mp3` | 293 770 | OK | Code personnel |
| `login.mp3` | 120 010 | OK | Auth narrative |
| `train.mp3` | 341 819 | OK (~14,21 s) | Entraînement |
| `simulation.mp3` | 624 250 | OK (~38,95 s) | Simulation finale |
| `trinitycove.jpg` | 289 826 | OK | Pochette accueil 150×150 CSS |
| `trini.png` | 15 281 | OK | Illustration login |
| `helicopter.gif` | 166 853 | OK | Sim. étape 3 |
| `sniper.gif` | 199 250 | OK | Sim. étape 4 |
| `share-tech-mono.woff2` | 13 500 | OK | Typo Share Tech Mono |
| CSS règles `#0f0`, boutons, glitch | — | OK | Direction artistique |

## 3. Ressources volontairement exclues

- Pilules rouge / bleue et bifurcations
- HILLZ / discussions S.Pri (`hillz-*.mp3`, dessins)
- Clips YouTube (`youtube-nocookie`)
- Écrans pression / trinityville / merch / télémétrie
- Audios hors parcours : `interaction`, `trinity-face`, `manuel-utilisation`, etc.
- Images merch (`cd2`, `tee`, `olympia`, `body`, cartes)

## 4. Machine narrative de référence (extraits)

Typewriter : `avgTypingDelay=70`, `stdTypingDelay=25`, Delay via `setTimeout`.

| Écran réf. | Contenu | Audio |
|---|---|---|
| Accueil | Cover + TRINITY + « Exécuter le programme » | — (jusqu’au clic) |
| Init | « Initialisation du programme TRINITY... » | `welcome` → puis login après ~5 s (réf.) |
| Login | Bienvenue + code 3 chiffres (45×45, disc) | `init` |
| Auth | Authentification… (3,5 s) → Accès autorisé ; leave 8,5 s | `login` |
| 6 Train | 4 étapes texte | `train` → réf. page 7 HILLZ |
| 12 Sim | 7 états + délais 3 / 1,5 / 2,5 / 2,5 / 1 / 2 s | `simulation` |
| DECONNEXION | → page 13 reconnexion (exclue) | — |

## 5. Adaptations Momentum (volontaires)

1. Onglet principal nommé **Momentum Intelligence** (pas « TRINITY »).
2. TRINITY = didacticiel immersif fullscreen optionnel.
3. Pas de pilules → bouton **ENTRAÎNEMENT**.
4. Fin train → simulation (pas HILLZ).
5. DECONNEXION → transition vers Intelligence (pas reconnexion).
6. Welcome → code personnel sur événement `ended` (+ filet 5,5 s), pour éviter chevauchement audio.
7. Assets hors dépôt ; placeholders marqués si absents.

## 6. Droits

Les extraits musicaux et visuels originaux **ne sont pas redistribués** via git.  
Import local : `node scripts/trinity-sync-assets.mjs` depuis `.local/trinity-reference/`.

## 7. Fidélité visuelle — statut

Reproduit : fond noir, vert `#0f0`/`#00FF00`, Share Tech Mono, glitch (keyframes portées), tailles 150/45, boutons bordure verte, typewriter, rythme Delay.  

**Non revendiqué comme pixel-perfect** sans validation artistique navigateur (captures à fournir en session de test).
