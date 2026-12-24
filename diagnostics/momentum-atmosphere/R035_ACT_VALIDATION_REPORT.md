# R035-ACT — Rapport de validation

**Commits :** aucun  
**Compte personnel :** aucune mutation  
**Welcome / Loading :** HOLD  
**R036 :** non commencé

## Distinctions demandées

| Domaine | Verdict |
|---|---|
| Intégration dans Momentum principal | **GO** — Paramètres, Gate, Studio, store |
| Activation disponible | **GO** après code App Lock |
| Activation effectivement testée | **GO isolé** sur `localhost:3001` ; **compte personnel non sélectionné** |
| Configuration personnelle restant à faire | **OUVERT** — PIN + choix Atmosphere par l’utilisateur |
| Validation technique du verrouillage | **GO ciblé** isolé |
| Validation artistique | **OPEN** |
| Recette immersive | **OPEN** |
| Non-régression Edge | **PASS 18/18** sur `localhost:3001` et `127.0.0.1:4173` |

## Pourquoi le GO précédent ne correspondait pas

La recette R034-ACT créait un PIN sur un compte isolé. Sur le parcours quotidien, le compte était en « aucun verrouillage ». Le bouton restait cliquable, le refus était hors champ, la sélection ne changeait pas.

## Scène personnelle

Présente sur `localhost:3001` pour le compte observé : Music `scene-music-mxjvjhfc`, géométrie personnalisée conservée. Ce n’est pas un preset intégré. Une autre composition existe sur `127.0.0.1` et nécessite export/import.

## Fonds

Catalogue 334 + welcome conservé. Les 6 fonds d’accueil du compte sont réutilisés par référence (`w157`…`w165`) et apparaissent dans **Mes fonds**. Un id personnel manquant ne retombe plus silencieusement sur `w201`.

## Edge

Preuves R034/R035 18/18 conservées. Rejeu R035-ACT :
- `http://localhost:3001` : **18/18** (`proof/r035_act_edge_verify.json`)
- `http://127.0.0.1:4173` : **18/18** (`proof/r035_act_edge_4173.json`)

## Tests unitaires

- R035 `r035.studio.sse.test.js` : 21/21
- scope scènes + fonds personnels : PASS

## Procédure utilisateur courte

1. Ouvrir `http://localhost:3001` (pas 4173). Pas besoin de vider le stockage.
2. Paramètres → Compte & sécurité → définir un PIN ou un code texte.
3. Écran de verrouillage → **Momentum Atmosphere**.
4. Vérifier la scène Music personnelle.
5. Verrouiller, déverrouiller.
6. Si la scène manque : Sauvegarder / Importer depuis l’origine d’origine.

Pas de redémarrage serveur nécessaire sur 3001 HMR.
