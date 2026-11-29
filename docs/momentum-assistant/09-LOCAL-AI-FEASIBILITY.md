# 09 — Faisabilité locale

Machine de référence : Windows 11, ASUS TUF Gaming A17 FA707NV, Ryzen 7 7735HS, RTX 4060 Laptop 8 Go de VRAM, 32 Go de RAM.

Aucune installation de modèle, aucun `ollama pull`, aucun chargement CUDA n’a été fait. Ce qui suit sépare le mesuré, le lu, et l’estimé.

## Mesuré pendant MA0

Rien sur la latence, la VRAM ou la qualité des réponses. Le clone pèse environ 1,9 Mio : il ne contient pas les poids.

## Lu dans Jarvis (révision `15f3f87`)

`docs/local.md` et le README affirment, pour **leur** base de code et **leurs** essais, non reproduits ici :

- faster-whisper `medium` : environ 2 à 3 Go de VRAM ; repli CPU int8 dans `charger_whisper` ;
- `qwen3.5:4b` quantifié : environ 3 Go ; `qwen3.5:9b` environ 6 Go, jugé juste sur une carte 6 Go ;
- une carte 6 Go ferait tourner medium + 4b « confortablement » selon ce document ;
- Piper est léger et en temps réel CPU ; c’est leur défaut français. Kokoro n’a qu’une voix FR, de qualité qu’ils jugent moyenne, et n’est pas dans `pyproject.toml` ;
- avec trop d’outils, `qwen3.5:4b` devenait lent (ils citent plus de 30 s) et textualisait les tool-calls. Ils désactivent `think` (`ollama.think: false`) ;
- le STT cloud est refusé quand `mode` ou `stt.moteur` vaut `local` (`core/transcription.py`).

Ces chiffres sont des estimations d’auteur. Ils ne sont pas une mesure sur le portable cible. Ils suffisent à dire que **8 Go ne sont pas un refus**, et qu’ils ne sont pas non plus une marge large si WebGL, Whisper medium et un 9b sont résidents ensemble.

## Estimation pour cette machine

| Combinaison | Jugement | Nature |
|---|---|---|
| Ollama 4b Q4 seul | Tient largement en VRAM, RAM 32 Go confortable | Estimation à partir de la doc Jarvis |
| Whisper `small` ou `distil` CPU int8 + LLM 4b GPU | Combinaison prudente par défaut | Hypothèse, non testée |
| Whisper `medium` GPU + LLM 4b GPU + fonds WebGL | Risque de contention. À mesurer avant d’en faire le défaut | Risque |
| LLM 9b + Whisper medium GPU | Probable saturation des 8 Go | Estimation |
| Wake word ONNX seul | Négligeable à côté d’un LLM. Ne justifie pas de laisser le LLM chargé | Lu (le modèle est un ONNX séparé) |
| Piper CPU | Compatible avec un LLM GPU | Lu dans `docs/local.md`, non mesuré ici |

La qualité prime sur le fait de « rentrer en mémoire ». Le critère de choix du modèle, en MA2, est : tool-calls JSON valides sur un jeu de questions françaises, pas le temps de chargement seul. Jarvis a déjà montré qu’un modèle qui tient en mémoire peut rater les outils.

Français : la doc Jarvis vise le français (Whisper `language="fr"`, Piper `fr_FR-*`, ElevenLabs `language_code: fr`). La qualité sur des questions de musculation (noms d’exercices, négations, relances) n’a pas été essayée.

## Mot d’activation « Hey Momentum »

Constat de code : `WakeModel` reçoit uniquement

`openwakeword/resources/models/hey_jarvis_v0.1.onnx`.

Il n’y a pas de modèle Momentum, ni de script d’entraînement dans le dépôt. `calibrer_wake.py` mesure le score de « Hey Jarvis ». openWakeWord sait charger un autre `.onnx` (`wakeword_model_paths`) : la mécanique d’inférence est générique, le mot ne l’est pas.

Pour « Hey Momentum », il faudra soit entraîner un modèle (procédure openWakeWord, hors de ce dépôt, corpus à constituer), soit renoncer au mot et garder l’activation manuelle (bouton, raccourci du type `ctrl+alt+m` que Jarvis utilise pour le mute). Le navigateur ne peut pas promettre une écoute permanente onglet fermé. Recommandation : MA6 livre le bouton et le TTS ; le mot personnalisé est un incrément optionnel avec un critère de faux positifs mesuré, pas un prérequis.

Le wake word ne charge pas le LLM. Le garder armé en veille est acceptable **si** la mesure CPU le confirme. Le défaut proposé : micro fermé.

## Coûts

| Poste | Coût |
|---|---|
| Mode local | 0 € d’API. Disque : plusieurs gigaoctets par modèle, non téléchargés |
| Mode hybride ou qualité | Facturation du fournisseur choisi par l’utilisateur. Pas de clé dans le dépôt. Le budget Jarvis (`core/budget.py`) est un principe à reconstruire, pas un barème |
| Hermes / Docker | Non retenu. Coût d’exploitation inutile à ce stade |
| Licences de voix et de modèles | À trancher au téléchargement. MIT du code Jarvis ≠ licence des poids |

## Installations non entreprises

Documentées pour plus tard, refusées pendant MA0 :

- `uv sync` de Jarvis (CUDA, Playwright, Twilio, Discord, Google, OBS, clavier) ;
- `ollama pull` ;
- téléchargement Whisper / Piper / openWakeWord ;
- `playwright install` ;
- inscription de démarrage (`autostart_install.ps1`).

Le virtualenv `backend/.venv` (Python 3.13.9) reste celui de Momentum. L’assistant aura le sien le jour de MA1.
