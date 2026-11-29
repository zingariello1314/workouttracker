# 01 — Audit de Jarvis

Inspection statique du clone `C:\Users\zinga\Desktop\Jarvis-reference`.
Révision `15f3f87e0bfd3fe68ec38deafbfeab22636c3993` (2026-11-05, `main`).
216 fichiers Python, environ 46 500 lignes. Aucun `uv sync`, aucun `pip install`, aucun lancement.

## 1. Nature du projet

Jarvis est un assistant vocal français pour Windows, centré sur un script de 1 619 lignes, `jarvis14.py`. Le paquet déclaratif `jarvis-vocal` 0.1.0 (`pyproject.toml`) exige Python ≥ 3.13. Le point d’entrée déclaré est `jarvis_vocal:main` (`src/jarvis_vocal`). Le lancement documenté et réel du quotidien est `python jarvis14.py`.

Ce n’est pas une bibliothèque à importer. `tools/` et `core/` se référencent entre eux. `charger_outils()` importe **tous** les modules de `tools/` (`core/registre.py`). Un import de registre charge donc le catalogue domotique, mail, téléphone, finances, OBS, Instagram.

Le README est globalement fidèle au code sur l’architecture vocale, les trois modes et la doctrine Hermes. Il annonce aussi des capacités hors sujet pour Momentum, et une démo « à venir ». Plusieurs intégrations sont marquées expérimentales dans le README lui-même (Google Home, Alexa via API non officielle). Gemini et DeepSeek sont explicitement en roadmap, absents des providers (`core/llm.py` : OpenAI, Claude, Ollama seulement).

## 2. Arborescence réelle

| Zone | Rôle observé | Intérêt Momentum |
|---|---|---|
| `jarvis14.py` | Boucle micro, wake word, Whisper, dialogue, outils, TTS | Principe de boucle seulement. Fichier trop couplé pour être repris |
| `core/` | LLM, TTS, STT, registre, config, routage, mémoire, budget, serveur, confidentialité | Cœur transférable **comme idées et quelques petits modules** |
| `tools/` | Plus de quarante modules d’actions | Presque tout est hors périmètre |
| `jarvis/mcp_server.py` | Serveur MCP sur le registre | Utile comme référence de durcissement, pas comme dépendance |
| `tests/` | Unittest nombreux (sécurité, routage, HUD, Signal Matin, gestes) | Preuve de maturité inégale selon les modules |
| `docs/` | Guides par intégration | À lire comme documentation d’intentions, vérifiée ensuite dans le code |
| `desktop_agent/`, `satellite_pi/` | Corps Windows déporté, micros réseau | Exclus |
| `core/signal_matin/` | Journal PDF personnel | Exclu, et c’est pourtant le dernier commit |
| `scripts/setup.py`, `INSTALLER_JARVIS.bat` | Installation | Inspectés, non exécutés |
| `hud.py`, `overlay.py`, `web/` | HUD et panneau local | Exclus |
| `config.example.yaml` | Configuration unique, secrets hors git | Le principe « un fichier non versionné » est bon. Le contenu est celui de Jarvis |

`requirements.txt` (environ 43 Ko) et `uv.lock` figent l’arbre complet. Les dépendances directes sont dans `pyproject.toml`. Il n’y a pas de groupe optionnel : Discord, Twilio, Playwright, Google, Alexa, OBS, clavier global, capture d’écran, CUDA et `openwakeword` sont des dépendances d’installation, même si le code tolère ensuite l’absence de certaines d’entre elles.

## 3. Démarrage, arrêt, processus

`main()` dans `jarvis14.py` (vers la ligne 1315) :

1. charge **tous** les outils ;
2. charge le modèle `hey_jarvis_v0.1.onnx` livré **dans le paquet** `openwakeword`, chemin en dur ;
3. charge Whisper immédiatement (`charger_whisper`), GPU float16 puis repli CPU int8 ;
4. précharge Alexa, Hue, présence, Discord, Instagram selon les imports ;
5. peut démarrer un serveur web, le cockpit, les gestes (sous-processus), l’overlay, un thread Hermes ;
6. ouvre le micro et boucle : veille → score wake word → écoute → transcription → `repondre()` → parole → écoute de suite quelques secondes.

Arrêt : `Ctrl+C`, puis `couper_parole()`, `flux.stop()`, `flux.close()`. Cinq échecs de tour d’affilée sortent aussi de la boucle. Des threads démons (Discord, présence, overlay) ne constituent pas un superviseur d’orphelins documenté dans ce `main()`.

États réellement poussés au HUD : `veille`, `ecoute`, `parole`, `muet`. Il n’existe pas d’état « désactivé » distinct de « le processus n’a pas été lancé ». Whisper et le wake word sont chargés au démarrage, pas à la première phrase.

Conséquence directe : copier le cycle de vie de Jarvis contredirait l’exigence « aucun modèle au démarrage de Momentum » et « veille peu coûteuse ».

## 4. Audio

| Fonction | Fichier | Constat |
|---|---|---|
| Wake word | `jarvis14.py` L34–36 et L1332–1334 | `openwakeword`, modèle fixe `hey_jarvis_v0.1.onnx`. Seuil, reset, arbitrage multi-micros (`core/arbitrage_micro.py`) |
| Capture | `jarvis14.py` `lire_bloc`, `capturer` | `sounddevice`, 16 kHz préféré, rééchantillonnage via `scipy.signal.resample_poly` si le micro est en 48 kHz. **SciPy n’est pas une dépendance directe de `pyproject.toml`** : import tardif, risque latent |
| STT | `core/transcription.py`, `charger_whisper` | `faster-whisper`. Repli OpenAI interdit si `mode: local` ou `stt.moteur: local` |
| TTS | `core/tts.py` | ElevenLabs, Piper (`.onnx` local), repli SAPI Windows. Kokoro est documenté (`docs/local.md`) mais **absent** des dépendances : `uv add kokoro-onnx` est manuel |
| Interruption | `couper_parole`, re-dire « Hey Jarvis » | Implémenté dans la boucle, pas dans un moteur séparé |
| Calibration | `satellite_pi/calibrer_wake.py` | Mesure le score de « Hey Jarvis ». Ne crée pas un nouveau mot |

« Hey Momentum » n’existe pas dans ce dépôt. Le fabriquer demande un modèle openWakeWord entraîné à part, ou une autre stratégie (bouton, raccourci). Le wake word, lui, ne charge pas de LLM : c’est un petit ONNX. Chez Jarvis il est toutefois dans le même processus que Whisper, chargé tout de suite.

## 5. LLM, routage, outils

`core/llm.py` définit une interface unique `repondre(systeme, historique, outils)` et trois providers. L’historique interne imite les content blocks Anthropic. Ollama traduit. OpenAI passe par l’API Responses. Un cache de provider est invalidé par `reinitialiser()` quand le mode change (`core/routage.py`).

Modes (`core/routage.py`) : `local`, `hybride` (défaut), `qualite`. L’ancien `cloud` est un alias de `hybride`. Le plafond de budget peut basculer en local et suspendre des crons Hermes. Cette bascule est annoncée. En mode local, `transcription.cloud_autorise()` refuse le STT cloud : la promesse « rien ne sort » est codée pour la transcription, pas seulement écrite dans le README. Elle reste à vérifier pour chaque outil réseau si on réutilisait le catalogue — beaucoup d’outils sont simplement retirés du schéma local (`_NON_LOCAUX` dans `core/registre.py`) plutôt que rendus physiquement incapables d’ouvrir une socket.

`OllamaProvider` désactive le thinking par défaut (`think: false`), réessaie une fois si l’appel d’outil est invalide, puis rend une erreur texte. Le README et `docs/local.md` disent qu’un petit modèle se noie au-delà d’un sous-ensemble d’outils (24 sur 50 annoncés). Le code confirme un filtre `_NON_LOCAUX` et un filtre par modules (`schemas_api(..., modules=)`). Le chiffre « 24 » est une affirmation de documentation, pas une constante nommée ainsi dans `registre.py`.

Découverte : `@outil` enregistre nom, description, schéma JSON, `confirmation`, `lent`, `phrase_attente`, `annonce`, `mcp_expose`. `charger_outils` isole l’échec d’un module. C’est le bon principe. Le registre est un dict global de processus, avec **une** action en attente de confirmation (`_EN_ATTENTE`). Deux confirmations simultanées ne sont pas un vrai système de files.

`core/routage_intentions.py` court-circuite le LLM pour des phrases Alexa, média, gestes, Astra, vision. Utile chez Jarvis, dangereux à recopier : ces raccourcis sont le couplage avec les domaines exclus.

Permissions (`core/registre.py`, section commentée N8) :

- pas de `confirmation` → N1, exécution directe ;
- `confirmation` et nom dans `_N3` → N3, jamais mémorisable ;
- `confirmation` sinon → N2, mémorisable dans `securite.toujours`, sauf `browser_interact` et `cliquer_ecran`.

La vérification est dans `confirmation_requise()`, avant `executer()`. Un texte du modèle ne suffit pas. Après un outil listé dans `SOURCES_EXTERNES`, le résultat est enveloppé par `baliser_externe()` et les actions non listées dans `LECTURES_SURES` redemandent un oui, y compris un N2 « toujours ». C’est le mécanisme d’anti-injection le plus abouti du dépôt, et il est testé (`tests/test_securite_lot4.py` et voisins).

Limite : N1/N2/N3 ne distinguent pas lecture, simulation et écriture comme le cahier des charges Momentum (N0–N4). Le niveau se déduit du booléen `confirmation` plus une liste de noms en dur. Oublier un nom dans `_N3` laisse un outil destructif en N2.

## 6. MCP et Hermes

`jarvis/mcp_server.py` republie `registre.exposes_mcp()` : `mcp_expose=True`, sans confirmation, hors `_N3`. Jeton obligatoire hors loopback (`mcp.token` ou `JARVIS_MCP_TOKEN`), comparaison en temps constant. Journal `logs/mcp.log`. Le serveur peut tourner sans la boucle vocale.

Hermes (`docs/hermes.md`, `tools/deleguer_a_hermes.py`, `core/routage.py`) est un processus externe (API loopback `127.0.0.1:8642` ou CLI `hermes`). Doctrine respectée dans la doc et dans le filtre d’exposition : Hermes ne reçoit pas les outils physiques ni les secrets Jarvis ; le résultat vocal passe par `core/confidentialite.py` (masquage regex, pas un pare-feu). Dépendances réelles : Docker ou VM, binaire `hermes`, clé API locale, timeout jusqu’à 900 s. Rien de cela n’est justifié pour les premières phases Momentum.

## 7. Mémoire, config, budget, réseau

- Mémoire : `core/memoire.py` + outils `remember` / `recall` / `forget`. Fichier `memory.json` à la racine : `preferences`, `people`, `projects`, `facts`. Écriture atomique, verrou, backup dans `logs/`. Le modèle est **invité à mémoriser seul** (« automatiquement » dans la description de l’outil). C’est trop large pour Momentum : une habitude déduite ne doit pas devenir une préférence déclarée.
- Config : `core/config.py`, YAML, écriture atomique, refus d’écraser un fichier illisible. Secrets dans `config.yaml` gitignoré. Pas de coffre système.
- Budget : `core/budget.py`, compte LLM / TTS / STT, plafonds, bascule. Les prix sont de la configuration, pas une vérité tarifaire.
- HTTP local : `core/http_local.py` exige IP loopback, `Host` local, absence de `X-Forwarded-*`, et `Origin` locale pour les écritures. Anti-rebinding explicite. C’est un des meilleurs candidats à une reprise adaptée.
- `core/serveur.py` assemble pont iPhone, Twilio, panneau, gestes, satellites. À ne pas reprendre en bloc.

## 8. Scripts d’installation (lus, non lancés)

`INSTALLER_JARVIS.bat` enchaîne, si on l’exécute :

1. `winget install astral-sh.uv` si `uv` manque ;
2. `winget install Git.Git` si Git manque ;
3. `uv sync` (Python 3.13 + verrou complet, y compris roues NVIDIA) ;
4. `uv run playwright install chromium` ;
5. `uv run python scripts/setup.py --suite` (assistant interactif : clés, micro, voix).

`lancer_jarvis.bat`, `lancer_serveur_mcp.bat`, `scripts/autostart_install.ps1`, `desktop_agent/install_autostart.ps1` démarrent ou inscrivent Jarvis au démarrage de session. Les lancer modifierait la machine. Ils n’ont pas été lancés.

## 9. Licences

| Élément | Constat | Statut |
|---|---|---|
| Code Jarvis | `LICENSE` : MIT, copyright 2026 sosoj92. Conserver l’avis de copyright et la licence dans toute copie ou portion substantielle | Vérifié dans le fichier |
| Dépôt des modèles et voix | Aucun modèle Whisper, Piper ou Kokoro n’est versionné. `hey_jarvis` arrive avec le paquet `openwakeword` | Non audité binaire par binaire |
| Dépendances directes | Liste dans `pyproject.toml` (FastAPI, OpenAI, Anthropic, Ollama, faster-whisper, piper-tts, openwakeword, onnxruntime, mcp, Playwright, Twilio, Discord, Google, etc.) | Licences **non extraites** : pas d’installation, donc pas d’inventaire `pip-licenses` |
| API OpenAI, Anthropic, ElevenLabs | Conditions des fournisseurs, clés utilisateur, facturation | Hors licence du code |
| Modèles Ollama | Licence propre à chaque modèle (Qwen, etc.) | À vérifier au moment du choix de modèle, pas maintenant |

Obligation si du code est copié : fichier de traçabilité (chemin d’origine, révision `15f3f87`, licence MIT, portion). Ne pas vendored `tools/` « au cas où ». Un audit des licences transitives du lockfile est un prérequis **avant la première copie**, pas avant d’écrire du code original en MA1.

Usage commercial : la MIT du projet l’autorise, avec attribution. Cela ne couvre pas les voix, les modèles ni les CGU des API.

## 10. Maturité

| Composant | Maturité observée |
|---|---|
| Registre, confirmations, balisage externe | Élevée. Code et tests de sécurité présents |
| Providers LLM et garde-fou de mode local pour le STT | Élevée sur le dessin, non mesurée ici |
| Boucle vocale `jarvis14.py` | Fonctionnelle et monolithique. Rééchantillonnage SciPy non déclaré |
| Wake word « Hey Jarvis » | Implémenté, modèle imposé |
| Wake word arbitraire | Absent |
| Piper | Implémenté, voix à télécharger à part |
| Kokoro | Documenté, pas dans les dépendances |
| MCP | Implémenté, opt-in, jeton hors loopback |
| Hermes | Implémenté comme délégation, lourd |
| Signal Matin, finances, satellites, gestes, Alexa | Implémentés ou expérimentaux, hors sujet |
| Gemini / DeepSeek | Annoncés, absents |

## 11. Tests exécutés pendant MA0

Aucun test Jarvis n’a été lancé : cela aurait exigé `uv sync`. L’existence des tests a été constatée par lecture des noms et d’extraits (`test_securite_lot4.py`, `test_transcription.py`, `test_jarvis14_tour.py`, `test_confidentialite.py`, nombreux modules Signal Matin et gestes).
