# JUSTIFICATION_INVENTORY — Inventaire exhaustif des motifs

**Date :** 2026-12-23  
**Source de vérité des motifs :** `src/utils/dayJustificationUtils.js:29-46`

Le cadrage demandait de ne pas supposer que la liste se limite à repos, flemme, maladie et autre. **Preuve :** un cinquième motif existe : `pas_le_temps`. Aucun autre motif n’est défini dans `JUSTIFICATION_REASONS`.

---

## 1. Motifs actuellement disponibles dans l’interface

Tous les motifs de `JUSTIFICATION_REASONS` sont proposés par `JustificationModal.jsx:288` (`Object.entries(JUSTIFICATION_REASONS)`).

### 1.1 `maladie`

| Champ | Valeur |
|---|---|
| Identifiant | `maladie` |
| Libellé | Maladie |
| Icône | 🤒 |
| Origine | Manuelle uniquement |
| Sélection | Date ≤ aujourd’hui ; raison valide ; note ≤ 200 |
| Refus | Date future ; raison hors liste |
| Séance déjà présente | `shouldOfferDayJustificationInDetail` reste vrai tant qu’aucune justification (`:403-406`). Le texte QuickActions autorise de catégoriser un jour même avec reps/GTG. `isDayWithoutActivity` bloque l’offre « jour vide » si exo coché, étirement ou endurance. |
| Séance ajoutée plus tard | `stripJustificationsSupersededByActivity` existe (`:272-287`) mais **n’est appelé qu’en test**. En production, justification et activité peuvent coexister. |
| Stockage | `data.dayJustifications[YYYY-MM-DD]` |
| Conservation | Tant que l’agrégat `workouts` conserve l’entrée et qu’elle passe `cleanJustifications` |
| Autres onglets | StatsTab, SmartBalancing, Récap Snapshot, Vision Coach |
| Streak | **Casse** la série |
| Analyses | Comptée dans enrichment ; lue par Vision Coach ; **ignorée** par P35/P7 produit |

### 1.2 `flemme`

| Champ | Valeur |
|---|---|
| Identifiant | `flemme` |
| Libellé | Flemme |
| Origine | Manuelle |
| Streak | Casse la série |
| Analyses | Enrichment + Stats + SmartBalancing (recommandation « motivation » si > 2 le même jour de semaine, `SmartBalancingTab.jsx:1253-1266`). P7 ne voit « flemme » que dans les **notes de feedback**. |
| Risque | Jugement comportemental à partir d’un petit N |

### 1.3 `pas_le_temps`

| Champ | Valeur |
|---|---|
| Identifiant | `pas_le_temps` |
| Libellé | Pas le temps |
| Origine | Manuelle |
| Streak | Casse la série |
| Analyses | Enrichment + Stats + SmartBalancing (seuil > 5 / 30 j → « gestion du temps ») |
| Absent du cadrage initial | Oui — découverte d’inventaire |

### 1.4 `repos`

| Champ | Valeur |
|---|---|
| Identifiant | `repos` |
| Libellé | Repos |
| Origine | Manuelle. **Aucune origine automatique.** |
| Streak | **Préserve** la série (`trainingStreakUtils.js:28-35`) |
| Swap | Peut être **supprimée** si l’utilisateur s’entraîne ce jour-là (`WorkoutContext.jsx:763-766`) |
| Distinct de | Repos **planifié** (`restConfig` + `restDaySwaps` + `isPlannedRestDay`) qui n’écrit pas `dayJustifications` |
| Analyses | Enrichment `restDays` ; highlights `restDaysChecked` ; streak. P35 utilise le plan, pas cette justification. |

### 1.5 `autre`

| Champ | Valeur |
|---|---|
| Identifiant | `autre` |
| Libellé | Autre |
| Origine | Manuelle ; note facultative |
| Streak | Casse la série |
| Affichage | Fond rayé comme le repos (`isPatternJustificationDayFromIntensity`) |
| Analyses | Enrichment ; Vision annuelle → `otherJust` ; fallback si raison manquante dans certains compteurs |

---

## 2. Motifs définis dans le code mais absents de l’UI de justification

| Identifiant | Où | Rôle |
|---|---|---|
| `douleur` | P7 `justificationFromFeedback` | Déduit d’un feedback (`douleur >= 5` ou notes). **Pas** un motif de `dayJustifications`. |
| `motivation` | P7 | Déduit des notes de feedback contenant motivation/envie/flemme |
| `planned_rest` / `planned_missed` / `no_activity_unknown` | P35 | États d’absence, pas des justifications utilisateur |
| `PROGRAMMED_REST` / `ABSENCE_JUSTIFIED` / `CONFIRMED_MISSED` | P7 qualification | États analytiques |

---

## 3. Anciens motifs / catégories obsolètes

Aucun ancien identifiant (`sick`, `rest`, `injury`, etc.) n’a été trouvé dans `JUSTIFICATION_REASONS`.  
`cleanJustifications` **supprime** toute raison hors des cinq valeurs actuelles (`dayJustificationUtils.js:511-514`, `:545-577`).  
Si d’anciennes données utilisaient un autre identifiant, elles seraient retirées au chargement. **Non vérifiable** sans dump IDB.

Le plan historique `docs/PLAN_IMPLEMENTATION_JUSTIFICATIONS_JOURS_SANS_ACTIVITE.md` (2025-11-27) listait maladie, flemme, pas le temps, autre. Le motif `repos` a été ajouté ensuite. Les données antérieures sans `createdAt` seraient aujourd’hui invalidées par `validateJustification` (`:521-522`).

---

## 4. Schéma persisté

```text
dayJustifications: {
  "YYYY-MM-DD": {
    reason: "maladie" | "flemme" | "pas_le_temps" | "repos" | "autre",
    note?: string,          // omise si vide
    createdAt: ISO-8601,    // obligatoire à la validation
    updatedAt: ISO-8601
  }
}
dayJustificationsVersion: "1.0"
```

Pas d’`id` stable, pas d’`origin`, pas de portée, pas d’épisode, pas d’historique de modification au-delà de `updatedAt`.

---

## 5. Matrice justification × consommateur × effet réel

| Consommateur | maladie | flemme | pas_le_temps | repos | autre | jour vide | repos planifié non justifié |
|---|---|---|---|---|---|---|---|
| Calendrier affichage | oui, style | oui | oui | oui | oui | case vide / planifié | style repos planifié |
| Stats mois calendrier | compte | compte | compte | compte | compte | non | `restDaysPlanned` séparé |
| Streak | casse | casse | casse | **préserve** | casse | casse | **casse** |
| Enrichment Récap | compte | compte | compte | compte `restDays` | compte | non | non |
| Recap Snapshot tuiles | oui | agrégé ambre avec flemme/autre | agrégé | oui | agrégé | non | non |
| Vision Coach | oui | otherJust / ignoré | ignoré | otherJust | otherJust ; note blessure possible | mois « hard » si peu entraîné | non |
| P35 / P36 / Q03 | **ignoré** | ignoré | ignoré | ignoré | ignoré | unknown / missed selon plan | `planned_rest` si snapshot |
| P7 produit | via **feedback** seulement | via feedback | non | non | non | selon plan | `restProgrammed` |
| Assessment / régularité | ignoré | ignoré | ignoré | ignoré | ignoré | baisse le score | hors dénominateur si jour inactif programme |
| Charge musculaire | ignoré | ignoré | ignoré | ignoré | ignoré | 0 contribution, decay continue | idem |
| userTrainingState | ignoré (sauf `justifiedDays` recopié) | idem | idem | idem | idem | trou RETURNING | idem |
| XP sport | ignoré | ignoré | ignoré | ignoré | ignoré | pas d’XP d’absence | idem |
| Défis | ignoré | ignoré | ignoré | ignoré | ignoré | — | — |
| SmartBalancing | reco santé | reco motivation | reco temps | **exclu des buckets byReason** | compte | unaccountedDays | non |
| APE / MI | 0 hit `dayJustifications` | | | | | | |
| Catalogue moteur | `usedBy: enrichment.justifications` seulement | | | | | | |

**Catégories affichées mais peu ou pas consommées analytiquement :** `flemme`, `pas_le_temps`, `autre` hors SmartBalancing / Stats / enrichment. `maladie` est la seule justification réellement utilisée pour nuancer un récit (Vision Coach), sans modifier les dénominateurs d’adhérence.

---

## 6. Interactions entre motifs

- Un seul motif par date : écrire un motif **remplace** le précédent (`setDayJustification`).  
- Swap : n’interagit qu’avec `repos`.  
- Justification + activité : coexistence possible en production.  
- Justification + feedback : deux vérités parallèles.  
- Justification + repos planifié : dimensions distinctes ; l’UI préfère le style justification si présent.

---

## 7. Conditions d’offre UI

| Fonction | Règle | Fichier |
|---|---|---|
| `isDayWithoutActivity` | pas d’exo coché, pas d’étirement Momentum, pas d’endurance mock-exclu ; Garmin ignoré | `dayJustificationUtils.js:315-362` |
| `shouldOfferDayJustification` | jour sans activité **et** pas d’activité Garmin enregistrée | `:392-396` |
| `shouldOfferDayJustificationInDetail` | vrai dès qu’il n’y a pas déjà une justification, **même avec activité** | `:403-406` |
| `DayJustificationButton` | masqué si le jour a une activité | `DayJustificationButton.jsx:76-78` |
| Dates | aujourd’hui et passé | `:169-184` |
