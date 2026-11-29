# 10 — Roadmap

Chaque phase se termine par un verdict GO / NO-GO. Compiler ou afficher un écran ne suffit pas. Aucune phase n’est commencée par le présent dossier.

Retour arrière commun : le processus est optionnel. Supprimer son dossier et son virtualenv, retirer l’import dynamique s’il a été ajouté, ne touche pas à IndexedDB. Toute phase qui écrit (MA7+) a en plus un test de restauration avant d’être déclarée ouverte.

## MA0 — Audit

Périmètre : ce dossier. Prérequis : aucun. Livrable : les documents présents. Critère : [13-DECISION-RECORD.md](13-DECISION-RECORD.md). Statut : terminé. Verdict : GO conditionnel MA1, puis validation utilisateur.

## MA1 — Socle indépendant

**Statut : GO** — preuves dans [MA1-CLOSURE.md](MA1-CLOSURE.md).

Périmètre : processus Python dans `assistant/`, config, verrou, santé HTTP loopback, arrêt, journal redacté, code d’erreur stable. Pas de React, pas de modèle, pas d’outil, pas de modification de `npm run dev`.

Prérequis : validation explicite de MA0 ; virtualenv **neuf**, pas `backend/.venv` ; aucune dépendance Jarvis en bloc.

Livrables : service qui démarre et s’arrête ; `GET /v1/health` sur `127.0.0.1` avec jeton ; second démarrage refusé ; crash volontaire qui ne laisse pas le port bloqué sans message.

Tests : 31 tests verts (config, sécurité, cycle de vie, intégration réelle, isolation). Mesures dans `assistant/.ma1-measurements.json`. Baseline UI Momentum reportée à avant MA3.

Retour : effacer `assistant/` et le virtualenv.

## MA2 — Conversation texte, sans données métier

Prérequis : MA1 GO. Connecteur Ollama **ou** un connecteur factice pour les tests. Pas d’accès IndexedDB.

Livrables : fil, annulation, flux de tokens, erreur si Ollama est absent, mode local qui n’a pas de classe client cloud chargée.

Tests : schéma d’outil vide ; annulation ; refus d’un test qui tente une URL cloud en mode local ; questions françaises simples, y compris un jeu figé de tool-calls le jour où un outil factice existe.

GO : une conversation survit au redémarrage du fil mais pas à l’effacement ; l’annulation stoppe la génération. NO-GO : le mode local peut ouvrir une socket fournisseur.

## MA3 — Réglages et cycle de vie visible

Prérequis : MA2 GO ; campagne de performance situation 1 enregistrée **avant** le premier import React.

Livrables : section dans `SettingsTab`, import dynamique, interrupteur par défaut off, états observables, démarrage manuel. Les promesses « avec Windows » et « après fermeture » sont des contrôles séparés, désactivés, et le texte dit qu’ils exigent un processus hors du navigateur.

Tests : interrupteur off ⇒ aucun WebSocket ; deux onglets ; service mort ⇒ bannière, Momentum utilisable ; non-régression situation 2.

GO : écart dans le bruit de mesure défini en [08](08-PERFORMANCE-STRATEGY.md). NO-GO : régression au-delà de la règle, ou micro ouvert alors que la voix est off.

## MA4 — Passerelle lecture seule

Prérequis : MA3 GO. Façades nommées au-dessus des gateways, sans changer les calculs.

Livrables : registre, schémas, N1 seulement, fraîcheur, premiers outils sport (journée, historique borné, volume, répartition, programme, résumé Garmin). Le pont est dans le navigateur.

Tests : même question ⇒ mêmes chiffres que l’UI sur une fixture ; champ manquant ≠ 0 ; GTG non mélangé au volume ; timeout ; outil inconnu refusé. Non-corruption : aucune clé IndexedDB modifiée après une session de questions (comptage avant/après).

GO : parité avec l’UI sur le jeu de fixtures. NO-GO : un chiffre divergent, une écriture, ou un accès Python direct à IndexedDB.

## MA5 — Lecture analytique conversationnelle

Prérequis : MA4 GO. Outils qui renvoient les sorties de `userTrainingState`, du récap programme, des règles `sportingKnowledgeRules`.

Livrables : relances dans le fil ; séparation fait / corrélation / hypothèse dans le contrat de réponse (pas seulement dans le prompt) ; refus de conclure hors couverture.

Tests : jeu de questions du cahier des charges sur fixtures, correction humaine du classement fait/hypothèse ; une implication `prohibited` ne peut pas être affirmée comme un résultat.

GO : les chiffres cités sont traçables jusqu’à un champ d’outil. NO-GO : le modèle invente un nombre absent du document d’outil sans que le système le marque.

## MA6 — Voix

Prérequis : MA2 au minimum, de préférence MA5 pour que la voix ne soit pas une démo vide. Mesure VRAM.

Livrables : bouton micro, STT local, TTS local, interruption, coupure audio totale. Wake word seulement si un modèle « Hey Momentum » existe et passe un seuil de faux positifs. Sinon le bouton reste la livraison, et le mot est reporté sans bloquer.

Tests : mode local sans socket cloud pendant la transcription ; interruption ; micro off ⇒ aucun flux `sounddevice`.

GO : premier son et premier token mesurés, pas nécessairement sous 1,5 s (objectif UX de Jarvis, pas un seuil Momentum tant que la baseline manque). NO-GO : la voix dégrade la saisie de séries au-delà de la règle de [08](08-PERFORMANCE-STRATEGY.md).

## MA7 — Actions

Prérequis : MA4 GO, tests de non-corruption verts, confirmation UI.

Livrables : navigation N1 déjà là ; N2 brouillons ; N3 via les fonctions existantes ; journal ; N4 seulement là où une restauration existe.

Tests : pas de double séance ; timeout ⇒ pas de message de succès ; XP inchangé hors du chemin XP officiel ; restauration d’une fixture.

GO : suite de tests d’écriture sur copie de base, puis refus de lancer ces tests sur la base réelle du développeur sans export préalable. NO-GO : un seul `UNKNOWN` annoncé comme succès.

## MA8 — Mémoire personnelle

Prérequis : MA5. Fichiers séparés des bases sport.

Livrables : préférences déclarées, fils, oubli, correction, distinction déduction / déclaration.

Tests : une tendance renvoyée par un outil ne crée pas une préférence ; l’effacement ne modifie pas `WorkoutTrackerDB`.

## MA9 — Proactivité

Prérequis : MA5 et MA8, interrupteur off par défaut. Signaux existants seulement.

Livrables : file priorisée, déduplication, délai, fréquence. Pas de seuils universels codés en dur si un signal Momentum existe déjà.

Tests : pas de notification si l’interrupteur est off ; pas de second avis identique dans la fenêtre de silence.

## MA10 — Raisonnement long

Prérequis : MA5 mesuré. Étude écrite : second passage de modèle versus Hermes. Hermes non installé tant que l’étude ne montre pas un manque que le second passage ne couvre pas.

## MA11 — Consolidation

Sécurité (jeton, origin, injection), performance des huit situations, restauration, jeu de questions versionné, documentation d’exploitation. GO seulement si MA4, MA7 (si livré) et la non-régression sont verts ensemble.

## Contenu exact de MA1, si elle est un jour ouverte

Un processus que l’on lance à la main, qui écoute uniquement en local, qui s’arrête, qui refuse un double lancement, qui journalise sans secret, et qui n’a aucune connaissance de Momentum. Rien d’autre.

Conditions de lancement : validation explicite après lecture de ce dossier ; accord sur l’option 3 ; engagement de ne pas modifier `src/` ni `backend/` pendant MA1 ; virtualenv séparé.
