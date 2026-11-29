# 12 — Registre des risques

Gravité : haute, moyenne, basse. Les risques « acceptés pour MA1 » le sont parce que MA1 ne touche pas aux données ni au bundle.

| Id | Risque | Gravité | Parade | État |
|---|---|---|---|---|
| R1 | `uv sync` Jarvis dans l’environnement Momentum (CUDA, Playwright, Twilio, clavier global) | Haute | Virtualenv dédié, dépendances une par une. Interdit en MA0 et MA1 | Ouvert, consigne écrite |
| R2 | Python lit IndexedDB ou copie `workouts` | Haute | Pont navigateur seulement. Test d’absence d’import sqlite/idb côté assistant en MA4 | Ouvert |
| R3 | Deux vérités analytiques | Haute | Outils = projection des moteurs. Test de parité | Ouvert |
| R4 | Écriture annoncée alors que `classifySaveOutcome` est `UNKNOWN` | Haute | Interdit avant MA7. Test dédié | Ouvert |
| R5 | Bundle React charge l’assistant même éteint | Haute | Import dynamique, test situation 2 | Ouvert |
| R6 | Contention GPU avec WebGL et workers de récap | Haute | Modèles paresseux, Whisper CPU par défaut tant que la mesure n’a pas dit le contraire | Ouvert, non mesuré |
| R7 | Wake word « Hey Momentum » promis alors qu’aucun modèle n’existe | Moyenne | Bouton en MA6. Mot = incrément séparé | Ouvert |
| R8 | Mode local qui fuit vers une API | Haute | Connecteur cloud non instancié. Test réseau | Ouvert |
| R9 | Injection via une note ou un nom d’exercice | Haute | Balisage + exécuteur. N3 jamais sur contenu externe seul | Ouvert |
| R10 | Licences transitives et voix non inventoriées | Moyenne | Pas de copie de code avant inventaire. MA1 peut être du code original | Ouvert |
| R11 | SciPy manquant dans Jarvis si on copiait le rééchantillonnage | Basse | Ne pas copier `jarvis14.py` | Accepté par l’exclusion |
| R12 | Hermes / Docker introduits trop tôt | Moyenne | Report MA10, étude avant installation | Accepté |
| R13 | Un onglet parmi plusieurs écrit | Moyenne | `navigator.locks`, un pont d’action | Ouvert |
| R14 | Démarrage Windows ou micro permanent promis depuis la page | Moyenne | Texte d’UI honnête, fonctions hors navigateur distinctes | Ouvert |
| R15 | Arbre Momentum déjà sale (P7, `auth_server.db`) mêlé au chantier assistant | Moyenne | MA1 ne touche pas `src/` ni `backend/`. Pas de commit groupé | Ouvert |
| R16 | `remember` automatique style Jarvis transforme une déduction en préférence | Haute | Mémoire MA8, origine `user` obligatoire | Ouvert |
| R17 | Registre Jarvis N3 = liste de noms, oubli possible si on le copiait | Moyenne | Niveau explicite sur chaque outil Momentum | Accepté par la reconstruction |
| R18 | Faux positifs ou micro qui reste ouvert | Moyenne | Défaut : micro fermé | Ouvert |
| R19 | Boucle de redémarrage du service | Moyenne | Plafond, pas de respawn infini | À coder en MA1 |
| R20 | Audit des dépendances Jarvis incomplet sans installation | Moyenne | Assumé. Inventaire avant toute copie | Ouvert |

Aucun de ces risques ne bloque un MA1 strictement limité au processus vide. R5, R6 et la campagne de [08](08-PERFORMANCE-STRATEGY.md) bloquent MA3. R2, R3, R4 bloquent MA4 et MA7.
