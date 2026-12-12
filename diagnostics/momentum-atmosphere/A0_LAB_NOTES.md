# A0 — Laboratoire Atmosphere

## Accès

| Élément | Valeur |
| ------- | ------ |
| URL | `http://127.0.0.1:3001/?atmosphereLab=1` (vérifié navigateur 2026-12-11) |
| Script | `npm run dev:atmosphere-lab` (ou `npm run dev` puis ouvrir l’URL) |
| Preuves | `proof/atmosphere-a0-lab-w201.png`, `proof/atmosphere-a0-lab-w237.png` |
| Montage | `src/main.jsx` → `shouldMountAtmosphereLab()` — **n’écrase pas** Welcome Gate / App Lock |
| Code | `src/dev/atmosphereLab/AtmosphereLabRoot.jsx`, `atmosphereLab.css` |

## Fonctionnalités

| Élément | Statut |
| ------- | ------ |
| Horloge 3 modèles (condensée / minimal / Momentum) | opérationnel |
| Sliders taille / largeur / hauteur / edge | opérationnel |
| Lecteur mock + pochette wallpaper-bank | opérationnel (contrat UI) |
| Edge lighting Canvas + signal simulé | opérationnel (simulé) |
| Fonds wallpaper-bank (w201, w237, w264) | opérationnel — **réutilisation non destructive** |
| Fond vidéo welcome muet | opérationnel |
| `AnimatedBackground` Momentum | opérationnel |
| Ambiance dérivée pochette | opérationnel |
| Transition crossfade entre fonds | opérationnel |
| Extraction palette (quantisation légère → OKLCH) | prototype |
| Export JSON diagnostic lab | opérationnel |
| Suspension effets si onglet hidden | partiel (edge + audio sim) |
| Media Bridge live dans le lab | **non** (mock + badge) |
| WASAPI réel | **non** |

## Scène intégrée

Fond + horloge + lecteur + accent chromatique + edge light sont assemblés dans **une** scène (pas cinq pages techniques).

## Reproduire

1. `npm run dev` (port 3001).
2. Ouvrir `http://127.0.0.1:3001/?atmosphereLab=1`.
3. Basculer les toggles ; cliquer « Fond » pour enchaîner banque / vidéo / canvas / pochette.
4. « Export JSON » → preuve locale lab.
5. Quitter via lien « Quitter le labo » → app normale.
