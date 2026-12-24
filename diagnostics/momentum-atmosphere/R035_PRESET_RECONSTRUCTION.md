# R035 — Reconstruction artistique des presets

## Principes appliqués

- Chaque preset / composition IAE a une géométrie explicite, un fond catalogue, une famille de lecteur, des matières.
- Application = **nouvelle scène** (`· copie` / duplication composition). Les scènes personnelles restent.
- Preset intégré immuable dans le générateur ; la copie devient `preset: custom`.
- Pas de `repairCollidingMusicLayout` à l’import (évite de déplacer une composition volontaire).
- Tests unitaires : aucun chevauchement accidentel détecté sur les générateurs.

## Ce qui a été reconstruit

| Id | Fond | Lecteur | Typo / focus | Notes |
|---|---|---|---|---|
| ambient | w237 | — | editorial | date sous horloge |
| music | w201 | floating | monumental + date | paroles hide si vides |
| lyrics-focus | w217 | minimal | apple + monumental | emptyMode quiet |
| cover-focus | w202 | cover | minimal | Cover Flow solo |
| training | w264 | compact | apple | widgets sport |
| analytics | w259 | compact | apple | calendrier |
| custom | w201 | — | monumental | vide volontaire |
| nocturne | w201 | floating smoked | glass | paroles cinema quiet |
| cinema | w259 | showcase obsidian | minimal | paroles quiet |
| album-gallery | w202 | editorial matte | editorial | gallery |
| lyrics-focus comp. | w217 | minimal | apple | monumental quiet |
| midnight-vinyl | w281 | vinyl obsidian | monochrome | paroles editorial quiet |
| ambient-room | w237 | liquid-glass crystal | swiss-editorial | date |
| hifi-lounge | w257 | hifi brushed | editorial | stack covers |

## Miniatures

Capturées depuis `.atm-stage-canvas` après application réelle :

- `proof/r035_thumb_preset_*.png`
- `proof/r035_thumb_composition_*.png`
- UI Studio : `r035_presets.png`

Ce ne sont pas des illustrations marketing. Le chrome Lab reste visible dans les fichiers.

## Planche avant / après

Avant : presets historiques IAE / R034 (captures R034 / début R035).  
Après : board R035 ci-dessus.

La reconstruction **géométrique** est réelle. La reconstruction **artistique au niveau du preset personnel** n’est **pas** déclarée atteinte.

## Application utilisateur

| Action | État |
|---|---|
| Prévisualiser | oui, application immédiate de la copie |
| Appliquer | copie, pas d’écrasement |
| Dupliquer | ⧉ scènes |
| Personnaliser | inspecteurs |
| Annuler | undo Studio |
| Sauver sous nouveau nom | copie déjà nommée ; renommage calque/scène |

## Verdict artistique

**PARTIAL / USER OPEN.** JSON valide ≠ preset beau. Plusieurs compositions restent en dessous d’une direction artistique aboutie (Album Gallery, Cinema showcase, Lyrics sans LRC, sport 127.0.0.1).
