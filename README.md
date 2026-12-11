# 🚀 Momentum — Plateforme de suivi d'entraînement & de progression

<div align="center">

[![Version](https://img.shields.io/badge/Version-1.0.0-blue?style=for-the-badge)](https://github.com/zingariello1314/workouttracker)
![Momentum](https://img.shields.io/badge/Momentum-Fitness-purple?style=for-the-badge&logo=dumbbell)
[![React](https://img.shields.io/badge/React-18.2+-61DAFB?style=for-the-badge&logo=react)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-4.4+-646CFF?style=for-the-badge&logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.3+-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![PWA](https://img.shields.io/badge/PWA-Ready-4285F4?style=for-the-badge&logo=pwa)](https://web.dev/progressive-web-apps/)
[![IndexedDB](https://img.shields.io/badge/IndexedDB-Native-FF6B6B?style=for-the-badge)](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

**Application Web Progressive (PWA) pour tenir dans la durée : sport, corps, nutrition, habitudes, savoir & finance**

[🛠️ Installation](#️-installation--déploiement) • [🏋️ Sport en détail](#️-sport--comment-ça-marche) • [🤝 Contribuer](#-contribution--communauté)

[⭐ Star sur GitHub](https://github.com/zingariello1314/workouttracker/stargazers) • [💬 Discussions](https://github.com/zingariello1314/workouttracker/discussions) • [🐛 Signaler un Bug](https://github.com/zingariello1314/workouttracker/issues)

</div>

---

## 📋 Table des matières

<details>
<summary>Cliquez pour développer la navigation</summary>

- [🎯 À quoi sert Momentum](#-à-quoi-sert-momentum)
- [🗺️ Carte des modules](#️-carte-des-modules-barre-principale)
- [🏋️ Sport — comment ça marche](#️-sport--comment-ça-marche)
  - [Boucle produit](#boucle-produit)
  - [🫀 Anatomie](#-anatomie-anatomy)
  - [🧠 Recap](#-recap-recap)
  - [📅 Aujourd'hui](#-aujourdhui-today)
  - [✏️ Saisie](#️-saisie-data-entry)
  - [🎯 Programme](#-programme-program)
  - [🚭 Quit addictions](#-quit-addictions-addiction-quit)
  - [🥗 Nutrition](#-nutrition-nutrition)
  - [💪 Banque / Library](#-banque--library-exercises)
  - [📸 Body Tracking](#-body-tracking-progress)
  - [🏃 Endurance](#-endurance-endurance)
  - [🗓️ Calendrier](#️-calendrier-calendar)
  - [📊 Charts](#-charts-charts)
  - [🏆 Performance](#-performance-performance-challenges)
  - [📉 Analytics & forecasts](#-analytics--forecasts-sport-analytics)
  - [⌚ Garmin](#-garmin-garmin)
- [🛠️ Installation & déploiement](#️-installation--déploiement)
- [🔒 Sécurité & confidentialité](#-sécurité--confidentialité)
- [🤝 Contribution & communauté](#-contribution--communauté)
- [📄 Licence](#-licence)
- [👨‍💻 Auteur & contact](#-auteur--contact)
- [🌟 Soutenez le projet](#-soutenez-le-projet)
- [🙏 Remerciements](#-remerciements)
- [📝 Conclusion](#-conclusion)

</details>

---

## 🎯 À quoi sert Momentum

**Momentum** est une PWA personnelle pour **planifier → faire → mesurer → ajuster**.

Concrètement, tu peux :

1. **Construire** un programme de musculation (maison / salle, variantes A/B, étirements)
2. **Exécuter** la séance du jour, cocher les exos, saisir les reps
3. **Voir** l'historique sur calendrier, graphiques et récap coach
4. **Croiser** avec Garmin, nutrition et suivi corporel
5. **Gamifier** le reste : quêtes, XP, défis endurance, trophées course
6. **Élargir** au quotidien : apprentissage, livres, code, finance, assistant

Les données restent surtout **locales** (IndexedDB). Ce n'est pas « un simple journal de musculation » : **Sport** est le cœur, mais la barre principale couvre aussi habit tracking, savoir et finance.

### Points forts

| Domaine | Ce que tu gagnes |
|--------|-------------------|
| 🏋️ **Sport** | 15 sous-onglets reliés (plan → séance → analyse → watch) |
| ⌚ **Garmin** | Sync Connect → calendrier, recap, endurance, corrélations |
| 🧠 **Recap** | Synthèse coach sur n'importe quelle fenêtre de temps |
| 💾 **Privé** | Données sur l'appareil, export / import |
| 📱 **PWA** | Installable, stack React + Vite + Tailwind |

---

## 🗺️ Carte des modules (barre principale)

| Onglet | Rôle |
|--------|------|
| 🏠 **Home** | Hub du jour : XP, cal. fusion, raccourcis, actualité, niveaux |
| 📊 **Dashboard** | Vue transverse de progression |
| 🏋️ **Sport** | Cœur produit — détail ci-dessous |
| ⚡ **Quests** | Habitudes / défis quotidiens gamifiés |
| 📖 **Learning** | Suivi d'apprentissage |
| 🧊 **Rubik's cube** | Entraînement / timing cube |
| 📚 **Books** | Bibliothèque et stats de lecture |
| 🧠 **TikTop** | Base de connaissances / contenus |
| 💻 **Code** | Calendrier, journal et stats de contributions |
| 💰 **Finance** | Budget, bourse, synthèse patrimoine |
| ◈ **Momentum Intelligence** | Couche assistant / intelligence |
| ⚙️ **Settings** | Compte, sync, préférences, Spotify, tuiles calendrier… |

---

## 🏋️ Sport — comment ça marche

La sous-barre Sport (ordre réel dans l'app) :

```
Anatomy → Recap → Today → Data Entry → Program → Quit addictions
→ Nutrition → Library → Body Tracking → Endurance → Calendar
→ Charts → Performance → Analytics & forecasts → Garmin
```

### Boucle produit

Tout Sport tourne autour d'une **même mémoire** (séances cochées, reps, programme actif, Garmin, nutrition, corps). Les onglets ne sont pas des silos : chacun est une **porte** sur la même histoire d'entraînement.

```
🫀 Anatomie / 💪 Banque     → comprendre & choisir les mouvements
            ↓
🎯 Programme (+ quiz)       → planifier la semaine (A/B, étirements, circuits)
            ↓
📅 Today / ✏️ Saisie        → exécuter & enregistrer
            ↓
🗓️ Calendrier / 📊 Charts / 🏃 Endurance / 🏆 Performance
            ↓
🧠 Recap + 📉 Analytics + ⌚ Garmin  → interpréter & ajuster
            ↓
📸 Corps / 🥗 Nutrition / 🚭 Addictions  → contexte corps & discipline
```

**Règle simple :** si tu ne sais pas où aller —

- **faire** la séance → `Today`
- **changer le plan** → `Program`
- **comprendre un muscle / un exo** → `Anatomy` / `Library`
- **voir la semaine / l'année** → `Calendar`
- **lire un bilan coach** → `Recap`
- **brancher la montre** → `Garmin`

---

### 🫀 Anatomie (`anatomy`)

**Référentiel pédagogique du corps** — pour comprendre *ce que tu travailles*, pas pour tracker une séance.

**Parcours :**

1. Accueil / explorateur
2. Catalogue des **familles musculaires**
3. Fiche **famille** (intro, sections, guide vidéo éventuel)
4. Fiche **muscle** (fonctions, contenu riche, preview 3D)
5. Atlas + recherche (un exercice peut renvoyer vers le muscle principal)

**Techniques :** écorché 3D, focus mesh par muscle / région, camera tuning, routing hash (`home` / `family` / `muscle` / `atlas`).

**Liens :** ↔ Banque (aperçus) · → choix d'exos dans Programme.

---

### 🧠 Recap (`recap`)

**Le cockpit d'interprétation.** Tu choisis une fenêtre de temps, Momentum assemble un dossier coach.

**Périodes :** aujourd'hui · 7 jours · 30 jours · 3 / 6 mois · 1 an · 2 ans · all time.

| Vue | À quoi ça sert |
|-----|----------------|
| **Snapshot** | Photo d'ensemble de la période |
| **Analyse** | Vision coach, insights denses, plan vs réel, exports |
| **Notes / grades** | Notation / grades d'exercices |
| **Corps** | Carte corporelle / charge musculaire |
| **Tendances** | Courbes multi-métriques |
| **Sessions** | Détail des séances de la fenêtre |

**Panneaux clés :**

- Séance prévue du jour (raccourci vers Today)
- Zones musculaires & charge
- Digest endurance + trophées course
- **Cross-coach** : entraînement + corps + nutrition (+ Garmin)
- Benchmarks, progressions d'exos, analytics calendaires de période

**Comment ça fonctionne :** Recap ne « invente » pas une séance — il **relit** le programme actif, l'historique Today, l'endurance, le body tracking, la nutrition et Garmin, puis produit des lectures (push/pull/legs, exposition mouvements plan vs réel, streaks, etc.).

**Liens :** ← Program, Today, Endurance, Body Tracking, Nutrition, Garmin · → Analytics pour les outils stats / prédictions / équilibrage.

---

### 📅 Aujourd'hui (`today`)

**La vue d'exécution** — celle que tu ouvres pour t'entraîner.

Elle lit le **programme actif** et construit la séance du jour (jour calendaire, éventuellement overridé).

**Ce que tu y fais :**

- Cocher les exercices et saisir les **reps** (autofill depuis la prescription quand c'est possible)
- Noter effort / plaisir (étoiles)
- Activer le **mode salle** et les variantes **semaine A / B**
- Ajouter des exos **exceptionnels** (hors programme, pour aujourd'hui seulement)
- Masquer / restaurer un exo pour la journée
- Justifier un **jour sans activité**
- Voir les défis / sessions endurance du jour
- Estimer la **durée** de séance
- Naviguer sur une date passée (rattrapage) puis revenir à aujourd'hui
- Cumuler de l'**XP sport**

**Astuces de flux :**

- Override du jour d'entraînement (faire « le mardi » un autre jour)
- Combiner plusieurs séances du programme dans une même journée
- Feedback de fin de séance

**Liens :** ← Program définit la liste · → Calendrier / Charts / Recap / Analytics consomment l'historique · ↔ Endurance apparaît aussi dans la journée.

**Techniques :** clés d'exercice « smart » (date + mode salle + variante A/B), prescription → reps planifiées, sync `WorkoutContext` / IndexedDB.

---

### ✏️ Saisie (`data-entry`)

**Complément de Today** pour une saisie plus « bureau » / rattrapage.

- Choix de date libre
- Vue par jours de la semaine (pliables)
- Mode avancé / saisie en masse
- Autofill des reps au focus
- Inclut les variantes salle A/B dans la liste d'exos du jour

Même store que Today : ce que tu saisis ici apparaît partout (calendrier, recap, charts).

---

### 🎯 Programme (`program`)

**Le planificateur.** Un programme **activé** devient la source de vérité de Today.

**Ce que tu gères :**

- Création / édition / activation / suppression
- Planning **lundi → dimanche** (exercices, étirements, focus)
- Variantes **salle A/B**
- Circuits
- Génération depuis le **questionnaire profil** (durée, jours d'entraînement, structure)
- Vue détaillée jour par jour (`ProgramDetailView`)
- Export / import JSON
- Estimation des **jours d'utilisation réelle** (à partir des séances cochées)

**Comment ça se branche :**

```
Quiz profil ──► création programme prérempli
Programme actif ──► Today (séance du jour)
Banque « Mon programme » ──► reflète le plan actif
Recap ──► compare plan prévu vs réel
Nutrition ──► peut s'aligner jours entraînement / repos
```

---

### 🚭 Quit addictions (`addiction-quit`)

Module de **discipline** intégré à Sport (timers, envies, XP).

- Pistes (ex. tabac / THC) avec date d'arrêt
- Timers & milestones
- Journal d'envies (triggers, stratégies, lieux)
- Courbes d'abstinence
- Copilot du jour (hypothèses de risque + stratégies qui ont tenu)
- Relapses documentées
- XP dédié branché sur la progression globale

---

### 🥗 Nutrition (`nutrition`)

Suivi alimentaire **lié** à l'entraînement.

- Programmes nutrition (masse sèche, bulk, sèche, maintenance, recomp, custom)
- Macros / calories, éventuellement **différenciés** jour entraînement vs repos
- Alignement possible sur le **programme sport** actif
- Repas du jour, défis nutrition, analyses
- Photos de progression nutrition (séquences avant/après)

**Liens :** ↔ Program · → Recap cross-coach · → Smart Balancing (dans Analytics).

---

### 💪 Banque / Library (`exercises`)

**Catalogue vivant** — plus qu'une liste d'exos.

| Sous-vue | Contenu |
|----------|---------|
| **Exercices** | Base filtrable (muscles, équipement, difficulté, discipline), fiches, GIF / vidéo, aperçu anatomie |
| **Étirements** | Banque d'étirements |
| **Pathologies** | Pathologies & rééducation |
| **Mon programme** | Exos + étirements du programme actif (sync) |
| **Circuits** | Routines / circuits |

Depuis une fiche, tu peux **ajouter l'exercice au programme**. La banque fusionne force, cardio de référence et scoring d'intensité (utile aux analyses de charge).

**Liens :** ↔ Anatomy · ↔ Program / Today · → coeffs de charge pour Recap / Analytics.

---

### 📸 Body Tracking (`progress`)

**Suivi corporel** dans le temps.

- Photos de progression (pagination, cache)
- Mesures / entrées de suivi
- Nettoyage / rétention des anciennes données
- Alimentation du panneau **Corps** dans Recap et du cross-coach

---

### 🏃 Endurance (`endurance`)

**Course & cardio** — sessions manuelles + enrichissement Garmin.

- Historique de séances (course, marche, autres disciplines)
- Filtres (allure, durée, distance, type)
- **Trophées course** (paliers bronze → élite, XP sport)
- Calendriers dédiés par discipline
- Import / rapprochement avec activités Garmin (allure, tours, métadonnées)

**Liens :** ↔ Garmin · → Recap (digest endurance) · → Today (aperçu du jour) · → XP sport.

---

### 🗓️ Calendrier (`calendar`)

**La mémoire visuelle** de toute l'année sportive.

- Heatmap / grille annuelle
- Stats globales (séances, volume, streaks…)
- **Tuiles mensuelles** configurables : reps, km, steps, meilleurs jours, honneurs de semaine
- Fusion **workout + Garmin**
- Détail au jour / highlights
- Layout des tuiles personnalisable (aussi dans Settings)

**Comment le lire :** un jour coloré = activité. Les tuiles sous le mois racontent *ce qui a compté* (meilleur volume, meilleure course, semaine championne…). Recap réutilise les mêmes briques analytics sur sa fenêtre de période.

**Liens :** ← Today, Data Entry, Endurance, Garmin · → Recap.

---

### 📊 Charts (`charts`)

Graphiques de **progression de force** sur l'historique (reps, volume, tendances par exercice / période). Sert à zoomer sur une courbe précise quand Recap donne la vue d'ensemble.

---

### 🏆 Performance (`performance-challenges`)

**Max / records / retest** — le volet « performance pure ».

- Records max par exercice + historique
- Plans de retest
- Fréquence des exos (quels mouvements tu touches vraiment)
- Progression relative (meilleure amélioration vs meilleure perf absolue)
- Filtres discipline / statut

Complète Endurance (cardio) côté **force / max**.

---

### 📉 Analytics & forecasts (`sport-analytics`)

**Hub unique** qui remplace les anciens onglets séparés `stats` / `predictions` / `smart-balancing` / `history`.

| Panneau | Rôle |
|---------|------|
| **Stats** | Statistiques d'entraînement |
| **Prédictions** | Projections / tendances anticipées |
| **Équilibrage intelligent** | Corrélations multi-sources (séances, justifications, Garmin 30j, nutrition, body tracking, feedback) |
| **Historique** | Liste des séances (scroll dédié) |

Les anciennes URL / derniers sous-onglets sont **redirigés** vers ce hub.

---

### ⌚ Garmin (`garmin`)

**Pont vers Garmin Connect** — sync, stockage local, diffusion dans tout Sport.

**Ce que tu y fais :**

- Sync manuelle / forcée sur une plage de dates
- Activités (course, natation, cardio…)
- Métriques quotidiennes (FC, sommeil, stress, body battery, steps…)
- Suivi de l'état de sync (cache, retry, mode dégradé)

**Où les données repartent ensuite :**

```
Garmin ──► Calendrier (steps, kcal, courses…)
       ──► Recap (coach + digests)
       ──► Endurance (allure, trophées, tours)
       ──► Analytics / Smart Balancing (corrélations)
       ──► Today (métriques du jour)
```

**Techniques :** orchestrateur de sync (range, cache, retry, circuit breaker), IndexedDB `GarminDataDB`, parsing côté serveur dédié.

---

## 🛠️ Installation & déploiement

### Prérequis

- Node.js 18+
- npm ou yarn

### Installation locale

```bash
# Cloner le repository
git clone https://github.com/zingariello1314/workouttracker.git
cd workouttracker

# Installer les dépendances
npm install

# Lancer le serveur de développement (Vite + API locales)
npm run dev
```

L'application est accessible sur **http://localhost:3001/**

### Build production

```bash
npm run build
npm run preview
```

### Stack (aperçu)

| Techno | Rôle |
|--------|------|
| **React 18** | UI, Context, Suspense |
| **Vite** | Dev server + build |
| **Tailwind CSS** | Design system utilitaire |
| **IndexedDB** | Persistance locale multi-bases |
| **Recharts / Canvas** | Graphiques & heatmaps |
| **Garmin server** | Sync Connect + parsing |

---

## 🔒 Sécurité & confidentialité

### Protection des données

- Données d'entraînement et de vie conçues pour rester **sur l'appareil**
- Pas de tracking publicitaire tiers dans le cœur produit
- Contrôle utilisateur via export / import

### Export / Import

- Formats JSON selon les modules
- L'utilisateur reste maître de ses données

---

## 🤝 Contribution & communauté

### Comment contribuer

1. **Fork** le projet
2. **Créer** une branche (`git checkout -b feature/AmazingFeature`)
3. **Commit** vos changements (`git commit -m 'feat: Add AmazingFeature'`)
4. **Push** vers la branche (`git push origin feature/AmazingFeature`)
5. **Ouvrir** une Pull Request

### Guidelines

- **Code style** : ESLint + Prettier
- **Commits** : format conventionnel (`feat`, `fix`, `docs`, …)
- **Tests** : couvrir les nouvelles fonctionnalités quand c'est pertinent
- **Documentation** : garder le README aligné avec l'UI réelle

### Communauté

- **Discussions** : [GitHub Discussions](https://github.com/zingariello1314/workouttracker/discussions)
- **Issues** : [Signaler un bug](https://github.com/zingariello1314/workouttracker/issues)
- **Feature requests** : [Proposer une fonctionnalité](https://github.com/zingariello1314/workouttracker/issues/new)

---

## 📄 Licence

Ce projet est sous licence **MIT**. Voir le fichier [LICENSE](LICENSE) pour plus de détails.

**Vous êtes libre de** :

- ✅ Utiliser commercialement
- ✅ Modifier
- ✅ Distribuer
- ✅ Utiliser en privé

**Sous conditions** :

- 📝 Inclure licence et copyright

---

## 👨‍💻 Auteur & contact

**Développé avec ❤️ par zingariello1314**

### 📧 Contact

- **GitHub** : [@zingariello1314](https://github.com/zingariello1314)

### 🌐 Réseaux sociaux

- **Instagram** : [@zingariello1314](https://instagram.com/zingariello1314)

---

## 🌟 Soutenez le projet

**Momentum** est un projet open-source développé avec passion. Si vous l'appréciez, vous pouvez le soutenir :

### 💰 Plateformes de donation

<div align="center">

[![Buy Me a Coffee](https://img.shields.io/badge/Buy_Me_A_Coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/zingariello1314)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-F16061?style=for-the-badge&logo=ko-fi&logoColor=white)](https://ko-fi.com/zingariello1314)
[![PayPal](https://img.shields.io/badge/PayPal-00457C?style=for-the-badge&logo=paypal&logoColor=white)](https://paypal.me/wearehere343)
[![GitHub Sponsors](https://img.shields.io/badge/GitHub_Sponsors-EA4AAA?style=for-the-badge&logo=github-sponsors&logoColor=white)](https://github.com/sponsors/zingariello1314)

</div>

**Méthodes de soutien :**

- ☕ **Buy Me a Coffee** : [buymeacoffee.com/zingariello1314](https://buymeacoffee.com/zingariello1314)
- 🎁 **Ko-fi** : [ko-fi.com/zingariello1314](https://ko-fi.com/zingariello1314)
- 💳 **PayPal** : [paypal.me/wearehere343](https://paypal.me/wearehere343)
- 💜 **GitHub Sponsors** : [github.com/sponsors/zingariello1314](https://github.com/sponsors/zingariello1314)

### 🎁 Autres façons de soutenir

- ⭐ **Star** le projet sur GitHub
- 🐛 **Signaler** des bugs ou proposer des améliorations
- 💬 **Partager** le projet
- 📝 **Contribuer** au code ou à la documentation

### 📊 Impact de votre soutien

Votre soutien permet d'améliorer les fonctionnalités, corriger plus vite, documenter, peaufiner l'UI et renforcer confidentialité / perfs.

---

## 🙏 Remerciements

### Technologies & bibliothèques

- **React 18+** — UI moderne (Hooks, Context, Suspense)
- **Vite** — build & HMR rapides
- **Tailwind CSS** — design system utilitaire
- **Recharts** — visualisation
- **IndexedDB** — persistance locale
- **Garmin Connect** — sync wearable

### Communauté

Merci aux contributeurs, aux utilisateurs qui remontent des retours, et à l'écosystème open-source.

---

## 📝 Conclusion

**Momentum** est une plateforme personnelle complète : **12 modules** en barre principale, avec **Sport** comme cœur (15 sous-onglets reliés).

### Points forts récapitulatifs

- ✅ Boucle claire : Programme → Today → Calendrier / Recap → Garmin
- ✅ Anatomie 3D + Banque riche (exos, étirements, pathologies, circuits)
- ✅ Recap coach multi-périodes (sport + corps + nutrition)
- ✅ Endurance & trophées course enrichis Garmin
- ✅ Analytics hub (stats, prédictions, équilibrage, historique)
- ✅ Quêtes, apprentissage, livres, code, finance, assistant
- ✅ Données locales, PWA, stack moderne

### Roadmap (indicatif)

- Synchronisation cloud optionnelle
- Intégrations health supplémentaires
- Continuer d'aligner documentation ↔ UI réelle

### 📈 Statistiques du projet

- ⭐ [Stars](https://github.com/zingariello1314/workouttracker/stargazers)
- 🍴 [Forks](https://github.com/zingariello1314/workouttracker/forks)
- 👥 [Contributeurs](https://github.com/zingariello1314/workouttracker/contributors)

---

<div align="center">

**Fait avec ❤️ et beaucoup de ☕**

[⬆ Retour en haut](#-momentum--plateforme-de-suivi-dentraînement--de-progression)

**Version** : 1.0.0 · **Status** : 🟢 Actif · **Repo** : [zingariello1314/workouttracker](https://github.com/zingariello1314/workouttracker)

[⭐ Star sur GitHub](https://github.com/zingariello1314/workouttracker/stargazers) · [💬 Discussions](https://github.com/zingariello1314/workouttracker/discussions) · [🐛 Issues](https://github.com/zingariello1314/workouttracker/issues)

</div>
