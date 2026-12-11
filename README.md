# Momentum

**PWA personnelle de suivi d’entraînement et de progression** — force, endurance, corps, nutrition, et les autres leviers du quotidien (quêtes, apprentissage, lecture, code, finance).

Les données sportives et de vie restent surtout **locales** (IndexedDB). L’app tourne en React + Vite.

---

## À quoi ça sert concrètement

Momentum sert à **planifier → faire → mesurer → ajuster** :

1. Construire un programme (musculation / salle / maison)
2. Exécuter la séance du jour et noter les reps
3. Voir l’historique sur calendrier, graphiques et récap coach
4. Croiser avec Garmin, nutrition et suivi corporel
5. Gamifier le reste (quêtes, XP, défis endurance)

Ce n’est pas « un simple journal de musculation » : Sport est le cœur, mais la barre principale couvre aussi habit tracking, savoir, finance et assistant.

---

## Carte des modules (barre principale)

| Onglet | Rôle |
|--------|------|
| **Home** | Hub du jour : XP, cal. fusion, raccourcis modules, actualité, niveaux |
| **Dashboard** | Vue transverse de progression |
| **Sport** | Cœur produit — 15 sous-onglets (détail ci-dessous) |
| **Quests** | Habitudes / défis quotidiens gamifiés |
| **Learning** | Suivi d’apprentissage |
| **Rubik’s cube** | Entraînement / timing cube |
| **Books** | Bibliothèque et stats de lecture |
| **TikTop** | Base de connaissances / contenus |
| **Code** | Calendrier, journal et stats de contributions |
| **Finance** | Budget, bourse, synthèse patrimoine |
| **Momentum Intelligence** | Couche assistant / intelligence |
| **Settings** | Compte, sync, préférences, Spotify, tuiles calendrier, etc. |

---

## Sport — logique d’ensemble

Sous-barre (ordre réel) :

`Anatomy → Recap → Today → Data Entry → Program → Quit addictions → Nutrition → Library → Body Tracking → Endurance → Calendar → Charts → Performance → Analytics & forecasts → Garmin`

**Boucle produit :**

```
Anatomie / Banque  →  comprendre & choisir les mouvements
        ↓
Programme (+ quiz)  →  planifier la semaine (A/B, étirements, circuits)
        ↓
Today / Saisie      →  exécuter & enregistrer
        ↓
Calendrier / Charts / Endurance / Performance
        ↓
Recap + Analytics + Garmin  →  interpréter & ajuster
        ↓
Suivi corporel / Nutrition / Addictions  →  contexte corps & discipline
```

Les sections suivantes détaillent les piliers. Les autres sous-onglets sont résumés plus bas.

---

### Aujourd’hui (`today`)

**C’est la vue d’exécution.** Elle lit le **programme actif** et affiche la séance du jour.

Ce qu’on y trouve :

- Liste des exercices du jour avec cases à cocher
- Saisie des répétitions (autofill depuis la prescription du programme quand c’est possible)
- Notes d’effort / plaisir par exercice (étoiles)
- **Mode salle** et variantes **semaine A / B** (week-end ou jours configurés avec `salleVariants`)
- Exercices **exceptionnels** (ajout hors programme pour la journée)
- Variations journalières (masquer / restaurer un exo pour aujourd’hui)
- Justification d’un **jour sans activité**
- Sessions / défis endurance du jour (aperçu)
- Durée de séance estimée à partir des exos complétés
- Barre **XP sport**
- Navigation de date (rejouer / compléter un jour passé, revenir à aujourd’hui)

**Liens :**

- ← **Program** définit la séance
- → **Calendrier**, **Charts**, **Recap**, **Analytics** consomment l’historique coché / reps
- ↔ **Endurance** / défis apparaissent aussi dans la journée

**Techniques :** clés d’exercice « smart » (date + mode salle + variante A/B), prescription → reps planifiées, sync via `WorkoutContext` / IndexedDB.

---

### Calendrier (`calendar`)

**Vue temporelle de toute l’activité sportive**, force + endurance + signaux Garmin.

Ce qu’on y trouve :

- Grille / heatmap sur l’année
- Stats globales (séances, volume, streaks…)
- **Tuiles mensuelles** configurables : reps, km, steps, meilleurs jours, honneurs de semaine
- Fusion des données **workout** + **Garmin** (pasos, kcal, courses…)
- Détail au jour / highlights cliquables
- Nettoyage des sessions mock au chargement

Les tuiles sous les mois se **réordonnent / masquent** (réglage aussi dans Settings → blocs calendrier).

**Liens :**

- ← **Today** / **Data Entry** / **Endurance** / **Garmin**
- → **Recap** réutilise des analytics calendaires sur la fenêtre de période choisie

---

### Programme (`program`)

**C’est le planificateur.** Un programme actif pilote ce que Today affiche.

Ce qu’on y trouve :

- Création, édition, activation / désactivation, suppression
- Planning **lundi → dimanche** (exercices, étirements, focus)
- Variantes **salle A/B**
- Circuits et définitions associées
- Génération / préremplissage depuis le **questionnaire profil** (durée, jours d’entraînement, structure)
- Vue détaillée (`ProgramDetailView`) pour éditer jour par jour
- Export / import JSON
- Estimation des **jours d’utilisation réelle** à partir des séances cochées

**Liens :**

- → **Today** (séance du jour)
- → **Banque** (« Mon programme », ajout d’exos depuis la library)
- → **Recap** (analyse plan vs réel, volume musculaire prévu)
- → **Nutrition** peut s’aligner sur le programme sport (jours entraînement / repos)

---

### Banque / Library (`exercises`)

**Catalogue d’exercices et d’outils**, plus large qu’une simple liste.

Sous-vues internes :

| Vue | Contenu |
|-----|---------|
| **Exercices** | Base filtrable (muscles, équipement, difficulté, discipline), fiches détail, GIFs / vidéos, aperçu anatomie |
| **Étirements** | Banque d’étirements |
| **Pathologies** | Pathologies & rééducation |
| **Mon programme** | Exos + étirements du programme actif, sync depuis les programmes |
| **Circuits** | Routines / circuits |

On peut **ajouter un exercice au programme** depuis une fiche (modal dédiée). La banque fusionne référence force, cardio et scoring d’intensité.

**Liens :**

- ↔ **Anatomy** (aperçus musculaires, navigation exo → muscle)
- ↔ **Program** / **Today**
- → charge d’entraînement / coeffs pour analyses

---

### Recap (`recap`)

**Le cockpit d’interprétation** sur une fenêtre de temps.

Sélecteur de période : aujourd’hui, 7 jours, 30 jours, 3 / 6 mois, 1 an, 2 ans, all time.

Vues principales :

| Vue | Rôle |
|-----|------|
| **Snapshot** | Photo d’ensemble de la période |
| **Analyse** | Vision coach, insights denses, programme vs réel, export |
| **Notes / grades** | Notation / grades d’exercices |
| **Corps** | Carte corporelle / charge musculaire |
| **Tendances** | Courbes et tendances multi-métriques |
| **Sessions** | Détail des séances de la fenêtre |

Panneaux notables :

- Séance prévue du jour (raccourci vers Today)
- Zones musculaires / charge
- Digest endurance + trophées course
- **Cross-coach** : piliers entraînement + corps + nutrition (+ chargement Garmin)
- Benchmarks, progressions d’exos, analytics calendaires de période

**Liens :**

- ← Program, historique Today, Endurance, Body Tracking, Nutrition, Garmin
- → Analytics hub pour stats / prédictions / équilibrage plus « outil »

**Techniques :** fenêtres de période, moteur de charge musculaire, analyse coach programme (push/pull/legs, exposition mouvements plan vs réel), métriques lazy / chunks de vues, exports multi-périodes.

---

### Garmin (`garmin`)

**Pont vers Garmin Connect** : sync, stockage local, exploitation dans tout Sport.

Ce qu’on y trouve :

- Sync manuelle / forcée sur une plage de dates
- Activités (course, natation, cardio, etc.)
- Métriques quotidiennes (FC, sommeil, stress, body battery, steps…)
- Cache multi-niveaux (UI + IndexedDB + serveur / parsing)
- Import possible vers **Endurance**
- Modes dégradés / retry / circuit breaker côté sync

**Liens :**

- → **Calendrier**, **Recap**, **Endurance** (trophées / allure), **Analytics** (corrélations), **Today** (métriques du jour)

---

### Anatomie (`anatomy`)

**Référentiel pédagogique du corps**, pas un tracker.

Navigation :

- Accueil / explorateur
- Catalogue de **familles musculaires**
- Fiche **famille** (intro, sections, guide vidéo éventuel)
- Fiche **muscle** (fonctions, contenu riche, preview 3D)
- Atlas
- Recherche : un exercice peut renvoyer vers le muscle principal concerné

**Techniques :** écorché 3D, focus mesh par muscle / région, camera tuning, routing hash (`home` / `family` / `muscle` / `atlas`).

**Liens :**

- ↔ **Banque** (aperçus, compréhension des mouvements)
- → choix d’exercices dans **Program**

---

### Autres sous-onglets Sport (résumé)

| Sous-onglet | En bref |
|-------------|---------|
| **Data Entry** | Saisie manuelle complète d’une séance (hors flux « Today ») |
| **Quit addictions** | Suivi d’arrêt / discipline parallèle, lié à l’XP / habitudes |
| **Nutrition** | Programmes macros, repas, ajustement jours entraînement / repos |
| **Body Tracking** | Photos, mesures, suivi corporel dans le temps |
| **Endurance** | Course & cardio, historique, trophées (souvent enrichis Garmin) |
| **Charts** | Graphiques de progression sur l’historique de force |
| **Performance** | Défis / challenges de performance |
| **Analytics & forecasts** | Hub unique : **stats · prédictions · équilibrage intelligent · historique** (remplace les anciens onglets séparés) |

---

## Stack (aperçu)

- **Frontend :** React 18, Vite, Tailwind
- **Données :** IndexedDB (multi-bases : workout, Garmin, nutrition, finance, code…)
- **Visualisation :** Recharts / Canvas
- **Wearable :** sync Garmin Connect (service dédié)
- **PWA** installable

---

## Installation locale

```bash
git clone https://github.com/zingariello1314/workouttracker.git
cd workouttracker
npm install
npm run dev
```

L’app est servie sur **http://localhost:3001/** (Vite + API locales via `concurrently`).

```bash
npm run build    # build production
npm run preview  # prévisualiser le build
```

---

## Confidentialité

Les données d’entraînement et de vie sont conçues pour rester **sur l’appareil** (IndexedDB). Export / import disponibles selon les modules. Pas de tracking publicitaire tiers dans le cœur produit.

---

## Licence

Voir le fichier [LICENSE](LICENSE) du dépôt.

---

## Auteur

Projet personnel — [zingariello1314/workouttracker](https://github.com/zingariello1314/workouttracker)
