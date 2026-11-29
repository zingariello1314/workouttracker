# 04 — Options d’architecture

Préférence initiale du cahier des charges : réutilisation sélective dans un service indépendant. L’audit la confirme. Les autres options restent décrites pour que l’exclusion soit explicite.

## 1. Jarvis entier comme service, plus un connecteur Momentum

Jarvis tourne tel quel. Un outil nouveau lirait Momentum.

| Critère | Appréciation |
|---|---|
| Complexité initiale | Faible en apparence, élevée dès l’installation |
| Complexité longue | Très élevée : deux produits, upgrades Jarvis imprévisibles |
| Couplage | Fort. `charger_outils` charge tout le catalogue |
| Régression Momentum | Faible si le processus est vraiment à côté, forte sur GPU/RAM |
| Sécurité | Mauvaise par défaut : surface mail, téléphone, souris, shell d’apps, MCP |
| Confidentialité | Le mode local Jarvis est réel pour le STT, pas une garantie sur chaque outil |
| Dépendances | `uv sync` complet, Playwright, CUDA, Python 3.13 dédié quand même |
| Mise à jour | `git pull` Jarvis peut casser le connecteur |

Écartée. Le connecteur n’enlève pas les outils dangereux ; il faudrait un fork de durcissement, ce qui est l’option 2.

## 2. Fork allégé

Partir de Jarvis, supprimer `tools/` indésirables, satellites, Signal Matin.

| Critère | Appréciation |
|---|---|
| Complexité initiale | Élevée. Le graphe d’imports n’est pas modulaire |
| Maintenabilité | Divergence immédiate. Reprendre les correctifs de sécurité Jarvis devient un métier |
| Couplage | `jarvis14.py` et `routage_intentions.py` connaissent Alexa, Astra, la vision écran |
| Intérêt | Hériter des tests de boucle vocale |

Écartée comme base du produit. Un fork figé à `15f3f87` pour **relire** un correctif reste légitime. Ce n’est pas le dépôt de Momentum Assistant. Le clone actuel joue déjà ce rôle de référence et ne doit pas devenir un sous-module.

## 3. Réutilisation sélective dans un service neuf

Processus Python séparé, virtualenv séparé, code écrit pour Momentum. On reprend des principes et, au cas par cas, de petits fichiers (HTTP local, filtre de confidentialité, chargement Whisper) avec attribution MIT et révision d’origine.

| Critère | Appréciation |
|---|---|
| Complexité initiale | Modérée. MA1 est petit |
| Complexité longue | Maîtrisée si le registre et les permissions restent le goulot |
| Couplage à Momentum | Faible : contrat HTTP/WebSocket, aucun import Python de `src/` |
| Régression | Nulle tant que le bundle React n’importe rien et qu’aucun processus ne démarre |
| Sécurité | Surface choisie |
| Local | Ollama et Whisper ajoutés quand la phase l’exige |
| Mise à jour Jarvis | Manuelle, par lecture de diff, pas par merge |

**Retenue.** Elle correspond au code réel : le réutilisable est localisé et petit ; le risque est dans le monolithe et le catalogue.

## 4. Reconstruction inspirée, sans copie

Tout réécrire, y compris STT, TTS, registre et garde-fous.

| Critère | Appréciation |
|---|---|
| Complexité initiale | Plus haute que l’option 3 sans gain de découplage |
| Risque | Réinventer mal l’anti-injection et le refus de cloud en mode local, déjà résolus chez Jarvis |
| Intérêt | Zéro question de licence |

Écartée comme dogme. Acceptable **à l’intérieur** de l’option 3 pour la boucle, les outils sport et la mémoire : ces parties sont D dans la matrice, pas B.

## 5. Hybride

Service neuf (option 3) et, plus tard, un composant vendored précis (transcription, HTTP local) plutôt qu’un fork vivant.

C’est en pratique l’option 3 bien tenue. La nommer à part évite de rouvrir le débat « on importe Jarvis » à chaque phase. Règle : une dépendance ou un fichier copié entre par une décision, avec révision `15f3f87` ou ultérieure relue, jamais par un sous-module de production.

## Synthèse

| Option | Décision |
|---|---|
| 1. Jarvis intégral | Écartée. Surface et dépendances disproportionnées |
| 2. Fork allégé | Écartée comme produit. Le clone reste une référence en lecture |
| 3. Service sélectif | Retenue |
| 4. Tout réécrire | Écartée comme principe. Appliquée aux outils et à la boucle |
| 5. Hybride | Confondue avec 3, sous contrôle de traçabilité |

Condition de validité : le service peut être tué sans effet sur Momentum, et Momentum démarre sans tenter de le joindre tant que l’utilisateur ne l’a pas activé.
