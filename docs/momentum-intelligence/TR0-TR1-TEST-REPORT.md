# TR0/TR1 — Rapport de tests

Date : 2026-11-29

## Unitaires (Vitest)

`npx vitest run src/modules/intelligence/__tests__/trinityPreferences.test.js`

- 10/10 OK (préférences, shouldPlay, transitions d’états)

## Navigateur (manuel / automation Cursor)

Base : `http://127.0.0.1:3001/index.html`  
Assets locaux : `public/trinity-assets/` (sync depuis `.local/trinity-reference/`)

| # | Scénario | Résultat |
|---|---|---|
| 1 | Onglet principal « Momentum Intelligence » | OK |
| 2 | Overlay immersif plein viewport, chrome masqué | OK |
| 3 | Accueil TRINITY + cover + Exécuter | OK (capture `01-welcome`) |
| 4 | Skip permanent discret | OK |
| 5 | Écran code personnel + trini + 3 champs | OK (capture `03-personal-code`) |
| 6 | Pas de pilules | OK |
| 7 | Bouton ENTRAÎNEMENT | OK (capture `05-training-select`) |
| 8 | Enchaînement train → simulation | OK (observé « Tous vos taux… » puis sniper) |
| 9 | Skip → Intelligence Home + hasSeenIntro | OK |
| 10 | Prefs persistées localStorage | OK |
| 11 | Aucune requête YouTube / Netlify pendant le parcours | Non observé (pas d’iframe YT) |
| 12 | Unit prefs / states | OK |

## Captures

Dossier `diagnostics/trinity-screens/` :

- `01-welcome.png`
- `03-personal-code.png`
- `05-training-select.png`
- `07-simulation.png`

## Performances (observation qualitative)

- Ouverture app sans visite Intelligence : chunk TRINITY non chargé (lazy).
- Après skip : overlay démonté, `overflow` body restauré, audio stoppé.
- Mesure chiffrée avant/après (Lighthouse / heap) **non exécutée** dans cette passe — à refaire sur demande.

## Incidents rencontrés

1. Remontage du didacticiel en cours de simulation (probablement HMR / effet prefs) → corrigé : ne plus recalculer `showTutorial` tant qu’un run est actif.
2. Modal « Remplir mon profil » peut recouvrir Intelligence Home (préexistant Momentum, hors TRINITY).

## Fidélité artistique

Direction globale (noir, `#0f0`, Share Tech Mono, glitch, rythme typewriter, composition) **conforme à la référence** sur les écrans capturés.  
**Non déclaré pixel-perfect** — validation artistique utilisateur requise avant commit de clôture.

## Non fait / hors scope cette passe

- Enregistrement vidéo complet du parcours
- Playwright e2e CI vert (spec écrite : `tests/e2e/intelligence-trinity.spec.js`)
- Fullscreen API optionnelle
- Connexion moteur IA
