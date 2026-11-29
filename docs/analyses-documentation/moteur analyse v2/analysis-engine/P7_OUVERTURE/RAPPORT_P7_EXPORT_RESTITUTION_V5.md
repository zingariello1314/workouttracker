# RAPPORT P7 V5 — Export dossier P7 & restitution explicative

**Édition :** `p7-open-v5` · `p7: explanatory-export-v5`  
**Base :** `p7-open-v4` · P6 clôturée · P8 non ouverte · aucun commit Git.

---

## 1. Objectif sportif — chemin exact

**Paramètres → Compte & sécurité → Objectif sportif (Analyses)**

- Repère DOM : `data-p7-sport-objective="true"`.
- Relocalisé depuis **Comportement → Repos** (trop enfoui) vers **Compte & sécurité**, juste après le Quiz profil.
- « Inconnu » reste valide ; sélection volontaire ; persistance via `trainingPrefs.sportObjective` / `WorkoutContext.setSportObjectivePrefs`.
- Aucune seconde UI d’objectifs. Aucune invention depuis programme/quiz sans confirmation explicite (toggle « Réutiliser l’objectif du questionnaire »).

**Capture utilisateur :** ouvrir Paramètres → onglet **Compte & sécurité** → section **Objectif sportif (Analyses)**.

---

## 2. Bouton d’export

**Récap musculaire → Analyse → Exports → « Exporter le dossier P7 (8 périodes) »**

- API : `window.momentumExportP7Dossier`
- Schéma : `momentum.p7EightPeriodDossier.v1`
- Fichier : `momentum-p7-eight-period-dossier-p7-open-v5-<stamp>.json`
- Déclenché uniquement au clic ; dérivé des paquets 8 périodes déjà calculés ; **ne mute pas** `analyticalMemory`.

### Marche à suivre (Chrome personnel)

1. Ouvrir **Récap musculaire → Analyse**.
2. Dans le bandeau **Exports**, cliquer **Exporter le dossier P7 (8 périodes)**.
3. Récupérer le JSON téléchargé (attendre la fin du calcul 8 périodes si cache froid).

Cursor ne produit pas l’export personnel à votre place.

---

## 3. Contrat JSON — inclus / exclus

### Inclus (compact)

| Section | Contenu |
|--------|---------|
| A Identité | schema, édition, capturedAt, analysisRunId, fingerprint, mémoire, mode calcul/publication, provenance par période |
| B Qualification | agrégats (pas tous les événements bruts), note « sans enregistrement ≠ absence » |
| C Empreinte | fréquences, dispersion, trajectoire, interruptions, reprises |
| D–E Raisonnement / implications | conclusionKey, règles + versions, implication/conseil/scénario, abstentions, contrôles de valeur ajoutée |
| F Recovery | focus compact si présent |
| G Arbitrage | résumé published/suppressed |
| H Mémoire | épisode compact, `exportDidNotMutate` |
| I Objectif / nutrition | présent/absent, sources, abstention |
| Publication | compteurs : non calculé / abstention / admissible / catalogue / carte P6 / arbitrage / DOM |

### Exclus volontairement

Cartes P6 complètes, inspections intégrales, Garmin brut, journaux d’exercices, notes libres, tous les événements historiques.

`passGate.status = INCOMPLETE` si toutes les sorties P7 sont vides (ne pas déclarer PASS sans explication).

---

## 4. Écarts arithmétiques (familles)

**Cause :** `contributionMath` appliquait `Math.round` **indépendamment** sur l’effet fréquence et l’effet contenu (Laspeyres exact avant arrondi). Ex. +948+200 = +1148 vs Δ +1145.

**Correctif :** conserver les bruts ; affichage = `freqRounded` + `contentDisplay = volumeDelta − freqRounded` (`roundingPolicy: round_freq_residualize_content_to_volumeDelta`). Les données enregistrées ne sont pas altérées pour forcer l’équilibre.

Même politique côté Visual Insight (`buildVolumeFreqContent`).

---

## 5. Restitution L1–L4 (généralisable)

Module `p7ExplanatoryPresentation.js` :

- **L1** thèse immédiate (chiffres décisifs)
- **L2** mécanisme (fréquence / contenu / familles)
- **L3** preuves / décomposition / résidus
- **L4** implication P7 à valeur ajoutée (anti-redondance)

Désignation éditoriale des familles (`editorialFamilyLabel`) — pas de concaténation slash en première lecture.

Distinction éditoriale **variation (Δ)** vs **volume non classé (stock)**.

Relations inter-cartes structurées (`p7DiscoveryRelations`) : volume total ↔ volume classique via populations et complément, pas similarité textuelle.

Implication volume P7 : limite d’interprétation en tête, sans reformuler le mécanisme P6.

---

## 6. Exemples avant / après (cartes 30 j.)

### Volume total

| | Avant | Après |
|---|---|---|
| Ouverture | Neuf valeurs + décomp d’emblée | L1 : total↑, jours↑, reps/j.↓ |
| Implication P7 | Répète « vient surtout des journées… » | « Ne démontre pas une amélioration de capacité… » |
| Graphique | freq / contenu / net | + contexte jours et reps/j. ; contributions réconciliées |

### Familles

| | Avant | Après |
|---|---|---|
| Noms | Concaténations `/` | Libellé court + détail en L3 |
| Famille C | Chiffres opaques | « Plus fréquente mais totalise moins… » |
| −37 vs 51 | Vocabulaire Δ/stock technique | Variation nette autres familles vs volume non classé |

---

## 7. Tests exécutés

Fichier : `src/utils/sport/__tests__/p7ExplanatoryExport.test.js` (A–I + export + édition).

Pins d’édition v1–v4 mis à jour vers `p7-open-v5` (contrats préservés).

---

## 8. Limites de validation navigateur

- Le Chrome personnel de l’utilisateur n’est **pas** déclaré vérifié ici.
- Preuve d’interaction agent = présence du bouton `data-p7-export="eight-period-dossier"` et du réglage `data-p7-sport-objective` dans le code.
- Taille réelle du JSON dépend des paquets 8 périodes de l’utilisateur (objectif : quelques Mo max, pas 141 Mo).

---

## 9. Hors périmètre

P8 non ouverte · P6 non rouverte · pas de second moteur · pas de commit Git.
