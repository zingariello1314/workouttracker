# 03 — Matrice de transférabilité

Légende : **A** réutiliser tel quel, **B** adapter, **C** reprendre le principe, **D** reconstruire, **E** exclure.

Aucune lettre A n’est attribuée. Aucun module Jarvis ne s’importe dans Momentum sans emporter `core.config`, le registre global ou `tools/`. Les lettres s’appuient sur le code lu à la révision `15f3f87`, pas sur le README seul.

| Composant | Fichiers source | Dépendances | Couplage | Réutilisation | Adaptations | Risques | Priorité |
|---|---|---|---|---|---|---|---|
| Boucle vocale | `jarvis14.py` | sounddevice, openwakeword, faster-whisper, SciPy tardif, HUD, outils | Très fort. 1 619 lignes, point d’entrée | **D** | Machine d’états Momentum, modèles paresseux, pas de chargement au boot | Copier le fichier importe le produit Jarvis | Plus tard (MA6) |
| Wake word « Hey Jarvis » | `jarvis14.py` L1332, `satellite_pi/calibrer_wake.py` | `openwakeword`, ONNX `hey_jarvis_v0.1.onnx` | Moyen | **E** comme modèle, **C** comme technique | « Hey Momentum » n’est pas dans le paquet. Entraînement séparé ou bouton | Faux positifs, micro permanent, VRAM/CPU | MA6, facultatif |
| Transcription | `core/transcription.py`, `charger_whisper` | faster-whisper, NumPy, option OpenAI | Moyen (`config`, `routage`, `budget`) | **B** | API de chargement paresseux, GPU/CPU choisi, interdiction cloud testée | CUDA + WebGL, repli cloud contraire au mode local | MA6 |
| Synthèse Piper / SAPI | `core/tts.py` | piper-tts, voix `.onnx` non versionnées, SAPI via la boucle | Moyen | **B** pour Piper et SAPI | Retirer ElevenLabs du chemin par défaut. Voix FR à choisir et à licencier | Voix absentes du git. Kokoro non dépendancé | MA6 |
| ElevenLabs | `core/tts.py` | clé, réseau | Faible | **E** par défaut, connecteur possible plus tard | Hors du mode local | Coût, audio qui quitte la machine | Aucune |
| Registre `@outil` | `core/registre.py` | import de tout `tools/` | Fort | **C** | Schéma entrée/sortie, niveau N0–N4, lecture/simulation/écriture, timeout, fraîcheur, journal | Une seule confirmation en mémoire. N3 = liste de noms | MA4 |
| Filtre outils locaux | `_NON_LOCAUX`, `schemas_api` | registre | Moyen | **C** | Allowlist par mode, pas une denylist de noms Jarvis | Oublier un outil réseau en mode local | MA2–MA4 |
| Anti-injection | `baliser_externe`, `LECTURES_SURES`, `confirmation_requise` | registre | Moyen | **C**, extraits **B** si le fichier est recopié avec attribution | Baliser toute donnée Momentum collée dans le prompt (notes, noms d’exercices importés) | Un outil oublié dans la liste sûre s’exécute | MA4 |
| Providers LLM | `core/llm.py`, `core/cloud.py` | openai, anthropic, requests vers Ollama | Fort (forme Anthropic interne) | **C** | Interface propre. Ollama d’abord. Pas de modèle en dur dans l’UI | `think` qwen, tool-calls en texte, timeout 120 s | MA2 |
| Trois modes | `core/routage.py` | budget, CLI hermes | Fort vers Hermes | **C** | Local / hybride / qualité sans crons Hermes. Bascule cloud interdite si l’utilisateur a verrouillé le local | La bascule auto de Jarvis enverrait des données si on la copie mal | MA2 |
| Routage par phrases | `core/routage_intentions.py` | alexa, gestes, astra, média | Très fort | **E** | Raccourcis Momentum seulement, plus tard, côté passerelle | Exécuter une action sans modèle mais aussi sans permission | Aucune en MA1–MA5 |
| Mémoire JSON | `core/memoire.py`, `tools/memoire.py` | fichier `memory.json` | Moyen | **C** | Six natures, consentement, pas de `remember` automatique | Mémoriser une déduction comme une préférence | MA8 |
| Confidentialité vocale | `core/confidentialite.py` | regex | Faible | **B** | Attribution MIT. Insuffisant seul | Masque les motifs évidents, pas les données sportives sensibles | Quand la voix ou Hermes existera |
| Config atomique | `core/config.py` | PyYAML | Faible | **B** | Fichier d’assistant séparé, jamais `config.yaml` de Jarvis, jamais les secrets Momentum | Écraser un YAML illisible : Jarvis refuse déjà, à conserver | MA1 |
| Budget | `core/budget.py` | fichier local | Moyen | **C** | Compteurs par fournisseur, plafond, aucun envoi si plafond et mode non cloud | Prix périmés | MA2 |
| HTTP loopback | `core/http_local.py` | stdlib | Faible | **B** | Jeton, Origin, pas de `X-Forwarded-*`. Attribution si copie | DNS rebinding si on écoute plus large | MA1 |
| Serveur web Jarvis | `core/serveur.py` | FastAPI + ponts iPhone/Twilio | Très fort | **E** | — | Surface d’attaque inutile | Aucune |
| MCP | `jarvis/mcp_server.py`, `docs/mcp.md` | paquet `mcp` | Moyen | **C**, pas maintenant | Registre interne d’abord. MCP seulement si un client externe devient un vrai besoin | Un agent externe qui verrait les outils sport | Après MA4, décision séparée |
| Hermes | `tools/deleguer_a_hermes.py`, `docs/hermes.md` | Docker/VM, CLI, clé | Très fort | **C** pour « celui qui pense n’exécute pas » | Pas de Docker en MA1–MA9 | Complexité, timeout 900 s, second produit à exploiter | MA10, étude seulement |
| Permissions N1–N3 | `core/registre.py` | config `securite.toujours` | Moyen | **C** | N0 interdit, N4 distinct, simulation ≠ écriture, vérification dans l’exécuteur | « Toujours » trop large | MA4 |
| Journal / doctor | `core/journal.py`, `scripts/doctor.py` | psutil, nvidia | Moyen | **C** | Diagnostic Momentum : processus, port, dernier état, aucun secret | `doctor.py` conseille des modèles Jarvis | MA1 |
| Cycle de vie | `main()` | tout | Très fort | **D** | États du cahier des charges, arrêt propre, verrou de processus | Orphelins CUDA, deux micros | MA1 |
| Découverte auto des outils | `pkgutil` dans `charger_outils` | tous les `tools/*.py` | Fort | **C** | Paquet `assistant/tools` allowlist, échec d’import isolé | Importer `tools/` Jarvis | MA4 |
| Domotique, OBS, mails, téléphone, gestes, satellites, finances, Instagram, Signal Matin, overlay, HUD, Alexa, Spotify, réservations | `tools/*`, `gestes/`, `satellite_pi/`, `core/signal_matin/` | nombreuses, souvent directes dans `pyproject.toml` | Fort | **E** | Ne pas les installer | `uv sync` les installe quand même | Aucune |

## Dépendances à ne pas prendre

Même un « petit extrait » de `jarvis14.py` ou de `core/llm.py` ne justifie pas `uv sync` dans l’environnement Momentum. Les paquets utiles, le jour où ils le deviennent, s’ajoutent **un par un** dans un virtualenv d’assistant : `pyyaml` en MA1 ; `httpx` ou la stdlib ; plus tard `ollama` ou des appels HTTP bruts ; `faster-whisper` et `openwakeword` seulement en MA6, après mesure.

`nvidia-cublas-cu12` et `nvidia-cudnn-cu12` sont des dépendances directes de Jarvis sur Windows x64. Les installer tôt occupe des gigaoctets et peut entrer en conflit avec d’autres CUDA de la machine. Ils restent hors MA1.

## Ce qui est démontré et ce qui ne l’est pas

Démontré par lecture : structure, points d’entrée, couplage du registre, modèle de wake word en dur, chargement immédiat de Whisper, garde-fou STT du mode local, absence de Kokoro dans `pyproject.toml`, MIT du projet, absence d’IndexedDB côté FastAPI Momentum.

Non démontré, parce qu’aucun processus n’a été lancé : qualité française des tool-calls sur la RTX 4060, latence réelle, consommation VRAM simultanée Whisper + Ollama + WebGL, score de « Hey Momentum », licences exactes des roues du lockfile.
