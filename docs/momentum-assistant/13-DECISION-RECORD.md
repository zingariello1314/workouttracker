# 13 — Décisions, inconnues, verdict

Date : 28 novembre 2026.
Jarvis audité : `15f3f87e0bfd3fe68ec38deafbfeab22636c3993` dans `C:\Users\zinga\Desktop\Jarvis-reference`.
Momentum : HEAD `8e6207ba`, modifications préexistantes non touchées. Seul ajout : `docs/momentum-assistant/`.

## Décisions

| Id | Décision | Motif |
|---|---|---|
| D1 | Service Python séparé, pas une fusion dans `zlib_server.py` ni dans le bundle | Une panne d’assistant ne doit pas être une panne Momentum. FastAPI n’a pas IndexedDB |
| D2 | Réutilisation sélective (option 3). Pas de sous-module, pas de fork produit | Le code utile est petit et couplé à `core.config` / `tools/`. Le catalogue est hors sujet |
| D3 | Jarvis intégral, fork allégé, et « tout réécrire par principe » écartés | Voir [04-ARCHITECTURE-OPTIONS.md](04-ARCHITECTURE-OPTIONS.md) |
| D4 | Le navigateur reste l’unique lecteur et scripteur des bases | `WorkoutTrackerDB`, `WorkoutTrackerContextDB`, `GarminDataDB`, `QuietQuestDB` |
| D5 | Registre d’outils interne. MCP reporté | Le MCP Jarvis est un bon durcissement pour des clients externes que Momentum n’a pas |
| D6 | Doctrine « le modèle ne détient pas les droits », sans Hermes ni Docker | La doctrine est dans `confirmation_requise`. L’infra Hermes est un second produit |
| D7 | N0–N4 explicites, vérification dans l’exécuteur | N1/N2/N3 Jarvis ne distinguent pas simulation et écriture, et N3 est une liste de noms |
| D8 | Modèles paresseux. Défaut : assistant éteint, micro fermé, mode local sans client cloud | `main()` de Jarvis charge Whisper et le wake word tout de suite. Contre-exemple |
| D9 | « Hey Momentum » n’est pas un livrable de la première voix | Seul `hey_jarvis_v0.1.onnx` est référencé |
| D10 | Aucune dépendance de production ajoutée en MA0. Virtualenv assistant ≠ `backend/.venv` | `pyproject.toml` Jarvis installe Twilio, Discord, Playwright, CUDA, OBS |
| D11 | Traçabilité MIT avant toute copie de fichier | `LICENSE` : copyright 2026 sosoj92, notice obligatoire |
| D12 | Les trois couches (Assistant / Intelligence / Core) guident, elles ne déclenchent pas un déménagement du code | Les moteurs restent dans `src/utils/sport/` |

## Alternatives écartées

- Embarquer Jarvis et ajouter un outil Momentum.
- Faire lire IndexedDB par Python via le profil Chrome.
- Dupliquer l’historique dans une base d’assistant.
- Exposer les moteurs via le serveur MCP de Jarvis.
- Installer Hermes pour « les questions difficiles » dès la première version.
- Utiliser le chemin `api/v1/intentions/mutation` comme bus de séance : le code le décrit comme un stub d’idempotence.
- Promettre le démarrage avec Windows ou le wake word depuis l’onglet seul.

## Inconnues

1. Licences exactes des dépendances transitives de `uv.lock`, et des voix Piper / modèles Ollama. Non inventoriées sans installation.
2. Qualité réelle des tool-calls en français sur cette RTX 4060, pour un petit modèle.
3. VRAM simultanée Whisper + Ollama + fonds WebGL. Non mesurée.
4. Faisabilité et taux de faux positifs d’un modèle « Hey Momentum ».
5. Liste finale des façades : quelles fonctions de `src/utils/sport/` sont stables assez pour être appelées sans emporter l’UI. Repéré, pas contracté.
6. Comportement de `navigator.locks` et du micro dans le navigateur réellement utilisé, à vérifier en MA3/MA6.
7. Baseline chiffrée de Momentum. Les outils existent (`perf:baseline`, `test:perf`). Les chiffres n’ont pas été produits.
8. `scipy` est importé par `jarvis14.py` sans être une dépendance directe. Sans incidence tant qu’on ne copie pas ce fichier. Signal que le dépôt a des bords flous.

## Tests effectivement exécutés

- Clone git complet, historique conservé, `HEAD` identifié, `git status` propre dans le clone.
- Lecture statique des scripts d’installation, de `pyproject.toml`, de `LICENSE`, de `main()`, du registre, des providers, de la transcription, du MCP, d’Hermes.
- Inventaire Python : 216 fichiers, environ 46 500 lignes.
- Lecture de l’architecture Momentum via le graphe du dépôt (persistance, backend, workers, navigation, règles sport).

Non exécutés : `uv sync`, `pip`, `ollama`, Whisper, tests unitaires des deux projets, navigateur, mesures CPU/GPU.

## Réponses demandées au chapitre 27

1. Jarvis contient une boucle vocale réelle, un registre d’outils, trois providers, un MCP, une délégation Hermes, et une grande quantité de domaines hors Momentum.
2. Le registre, les permissions et le garde-fou « pas de STT cloud en mode local » sont mûrs. La boucle est un monolithe. Kokoro et les providers Gemini/DeepSeek ne sont pas là. Le wake word est un modèle imposé.
3. Directement réutilisable comme bibliothèque : rien.
4. À adapter, plus tard, avec attribution : garde HTTP local, filtre de confidentialité, chargement Whisper, Piper/SAPI, écriture atomique de config.
5. À reconstruire : cycle de vie, outils sport, mémoire, réglages, pont IndexedDB, boucle de dialogue.
6. À exclure : `tools/` métier Jarvis, satellites, gestes, Signal Matin, overlay, HUD, installation globale.
7. Architecture : [05-TARGET-ARCHITECTURE.md](05-TARGET-ARCHITECTURE.md).
8. Options écartées : [04-ARCHITECTURE-OPTIONS.md](04-ARCHITECTURE-OPTIONS.md).
9. Risques Momentum : bundle, GPU, processus orphelin, promesse navigateur impossible. [12-RISK-REGISTER.md](12-RISK-REGISTER.md).
10. Risques données : seconde base, `UNKNOWN` pris pour un succès, GTG et zéros inventés. [07-DATA-INTEGRITY.md](07-DATA-INTEGRITY.md).
11. Risques performance : [08-PERFORMANCE-STRATEGY.md](08-PERFORMANCE-STRATEGY.md). Non mesurés.
12. Risques sécurité : surface Jarvis, injection, loopback. [06-SECURITY-PERMISSIONS.md](06-SECURITY-PERMISSIONS.md).
13. Matériel : 8 Go permettent un petit modèle local. Le couple Whisper medium GPU + LLM + WebGL n’est pas validé. [09-LOCAL-AI-FEASIBILITY.md](09-LOCAL-AI-FEASIBILITY.md).
14. Dépendances nécessaires à MA1 : Python, PyYAML ou une config encore plus petite, stdlib HTTP. Rien de Jarvis.
15. Dépendances facultatives ultérieures : client Ollama ou HTTP, `faster-whisper`, `piper-tts`, `openwakeword`, roues NVIDIA. Une par une.
16. Coûts : nuls en local hors disque et électricité. API seulement si l’utilisateur choisit un mode cloud. Pas de dépense engagée.
17. Décisions : tableau ci-dessus.
18. Inconnues : liste ci-dessus.
19. Tests : inspection seulement.
20. Roadmap : [10-ROADMAP.md](10-ROADMAP.md).
21. MA1 : processus local, santé, arrêt, verrou, journal, zéro donnée, zéro UI.
22. Lancement de MA1 : validation explicite, option 3 acceptée, aucun changement de `src/` ni `backend/` dans cette phase, virtualenv séparé.

## Modifications apportées à Momentum

Uniquement `docs/momentum-assistant/`. Pas de dépendance, pas de service, pas de commit. Le clone Jarvis est hors du dépôt.

## Verdict

**GO conditionnel pour MA1** (28 nov. 2026, audit).  
**MA1 GO** après implémentation et preuves : [MA1-CLOSURE.md](MA1-CLOSURE.md).

Conditions MA0 respectées en MA1 :

1. Socle sans modèle, sans pont de données, sans écran.
2. Aucune copie de fichier Jarvis ; code original.
3. Baseline Momentum UI non produite (bloquée volontairement hors données personnelles) — toujours obligatoire avant MA3.
4. Choix de modèle et wake word reportés à MA2/MA6.

MA2 n’est pas ouverte.
