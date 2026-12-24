# R035-ACT — Différences d’environnements

Les règles inter-origines ne sont pas contournées. Aucune nouvelle base n’a été créée.

## Matrice

| Origine | Scènes | Fonds IndexedDB | Sport / compte | Usage |
|---|---|---|---|---|
| `http://localhost:3001` | pack compte + global | `HomepageImagesDB` de ce profil | données quotidiennes | **entrée quotidienne observée** |
| `http://127.0.0.1:3001` | autre localStorage | autre IndexedDB | souvent vide / autre profil | Lab historique |
| `http://127.0.0.1:4173` | preview | preview | preview | recettes R035 ; bundle actuel **sans** `atm-lock-choice-atmosphere` |
| `:8000` | API | — | auth serveur | inchangé |

## Observations lecture seule

**localhost:3001, profil outil, compte `87d06f9f…`**
- Pack compte présent, schéma v6
- Scène active `scene-music-mxjvjhfc` · Music · `_userEdited: true`
- Géométrie personnalisée conservée (lyrics / player / calendar)
- 6 fonds d’accueil, références banque `w162 w164 w165 w163 w157 w158` — réutilisées, non dupliquées
- Préférence lockScreen : absente (`null`) → historique par défaut

**127.0.0.1:3001, autre pack**
- Une seule scène `scene-music-mxjk0lu2`
- Stockage distinct : ne peut pas apparaître tout seul sur localhost

## Procédure de transfert non destructive

1. Rester sur l’origine où la scène a été créée.
2. Paramètres → Écran de verrouillage → **Sauvegarder mes scènes**.
3. Ouvrir l’adresse quotidienne (`localhost:3001` sauf usage contraire).
4. **Importer des scènes**. En cas de conflit, conserver l’actuelle ou remplacer après sauvegarde.
5. Les originaux restent en place.

Si le pack global personnalisé est encore sur **la même** origine, **Récupérer ma composition** copie sans effacer le global.
