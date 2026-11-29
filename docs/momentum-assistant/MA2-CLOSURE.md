# MA2 — Clôture expérimentale (MA2-B)

Date : 29 novembre 2026  
Révision code de référence (HEAD au moment de la rédaction) : `c14dcaf4` + modifications locales MA2-B non commitées  
Version service : **0.2.0** · Protocole : `momentum.assistant.v1`  
Périmètre : `assistant/` + docs MA · **Aucun** changement `src/`, `backend/`, TRINITY UI  
Aucun commit de clôture sans autorisation.

Export diagnostic : `docs/momentum-assistant/MA2-FINAL-EVIDENCE.json`  
Preuves brutes : `assistant/eval/ma2b/`, `assistant/eval/results_tools_native.json`

---

## Verdict

| Porte | Verdict | Motif |
|-------|---------|--------|
| **A — Socle conversationnel** | **GO** | 40/40 tests verts avant et après ; streaming SSE ; fake réservé aux tests ; sécurité/isolation conservées |
| **B — Moteur réel** | **GO conditionnel** | Ollama + `qwen3.5:4b` opérationnels ; corpus exécuté ; outils natifs évalués ; perf mesurée ; localité TCP démontrée ; **mais** arrêt runner Ollama à l’annulation non prouvé, isolation multi-fils imparfaite, hors-ligne = observation TCP (pas coupure NIC), juge auto du corpus imparfait |
| **MA2 global** | **GO conditionnel** | Infrastructure conversationnelle réelle validée ; modèle acceptable pour conversations élémentaires ; **pas** validé comme moteur analytique souverain |

### Conditions avant MA3

1. Décision produit sur l’annulation réelle côté runner Ollama (API/abort).
2. Contrat d’outils natifs raccordé au moteur (hors banc isolé) avec validation de schéma **avant** exécution.
3. Clarifier identité Trinity vs modèle remplaçable (pas dans le connecteur Ollama).
4. Validation manuelle utilisateur des transcriptions et du corpus (juge auto = heuristique).
5. Autorisation explicite pour démarrer MA3 (persistance / UI hors scope MA2).

---

## A. Identification / installation Ollama

### Méthode retenue : distribution autonome

| Option | Choix |
|--------|-------|
| Installateur `OllamaSetup.exe` | Non (démarrage auto, moins de contrôle) |
| **`ollama-windows-amd64.zip`** | **Oui** |

**Raisons :** répertoire choisi, lancement/arrêt manuels, pas de service Windows obligatoire, isolation config/modèles sous `%LOCALAPPDATA%\MomentumAssistant\`, préparation supervision locale, réversibilité.

| Élément | Valeur |
|---------|--------|
| Version | **0.40.19** |
| Zip SHA256 | `0114B9F103D783B96F14390CF7F11D0FA360040B3EE9941F370FDEE503CCA308` |
| Binaires | `%LOCALAPPDATA%\MomentumAssistant\ollama\bin\` (`ollama.exe` + `lib\`) |
| Modèles | `%LOCALAPPDATA%\MomentumAssistant\models` (`OLLAMA_MODELS`) |
| Config cloud off | `%USERPROFILE%\.ollama\server.json` → `disable_ollama_cloud: true` + `OLLAMA_NO_CLOUD=1` |
| Écoute | `127.0.0.1:11434` |
| Démarrage Windows | **Aucun** (pas d’installateur, pas de login item) |
| GPU | CUDA RTX 4060 Laptop 8 Go (log serve : `100%` potentiel GPU / modèle en VRAM) |

### Modèle

| Champ | Valeur |
|-------|--------|
| Nom | `qwen3.5:4b` |
| Digest | `d8b0f5e9760cd1682034f292d7ef72ec46f432149be0df7574bf2d6e92e38c04` |
| Taille | ~3,3 Go (3,1 Go sur disque modèles) |
| Params | 4,2B |
| Quantization | **Q4_K_M** |
| Licence | Apache-2.0 |
| Contexte max déclaré | 262144 (utilisé MA2 : **4096**) |
| Capacités API | completion, vision, **tools**, thinking (défaut modèle `true` ; MA2 force `think=false` pour le chat courant) |

Qwen = moteur remplaçable, **pas** l’identité Trinity / Momentum Intelligence.

### Lancement / arrêt / désinstallation

```powershell
$bin = "$env:LOCALAPPDATA\MomentumAssistant\ollama\bin"
$env:OLLAMA_MODELS = "$env:LOCALAPPDATA\MomentumAssistant\models"
$env:OLLAMA_HOST = "127.0.0.1:11434"
$env:OLLAMA_NO_CLOUD = "1"
$env:Path = "$bin;$env:Path"

# Démarrer le démon (pas de service système)
Start-Process -FilePath "$bin\ollama.exe" -ArgumentList "serve" -WindowStyle Hidden

# Arrêter : tuer le processus serve (pas de service partagé autre app sur cette machine)
Get-CimInstance Win32_Process -Filter "Name='ollama.exe'" |
  Where-Object { $_.CommandLine -match 'serve' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force }

# Désinstallation portable : supprimer
#   %LOCALAPPDATA%\MomentumAssistant\ollama
#   %LOCALAPPDATA%\MomentumAssistant\models
# et optionnellement %USERPROFILE%\.ollama\server.json
```

Rien n’a été ajouté au dépôt Git (binaires / poids exclus).

---

## B–C. Réalisation et architecture

### Implémenté (MA2 + MA2-B)

- Provider Ollama HTTP loopback, fake provider tests
- ConversationEngine, SSE, cancel service, store éphémère, contexte borné
- CLI `chat` via service
- `think` configurable (`ai.json` / `GenerationParams`)
- Banc outils natifs **isolé** (`scripts/eval_tools_native_ma2.py`)
- Harness expérimental (`scripts/ma2b_experiment.py`)
- Corpus FR complémentaire
- Standard de clôture + export evidence

### Non raccordé / non fait

- Outils natifs dans le catalogue de **production** du moteur
- Preuve d’abort du runner Ollama (seulement cancel service/stream)
- Coupure réseau machine entière
- MA3 / persistance / UI / Trinity branding

### Flux testé

```text
CLI / scripts → HTTP 127.0.0.1 + Bearer
  → ConversationEngine → OllamaProvider → Ollama 0.40.19 → qwen3.5:4b
```

---

## D. Vérifications

```text
$env:MA_PROVIDER=fake
python -m unittest discover -s tests -v
→ Ran 40 tests in ~17s  OK   (avant et après MA2-B)
```

Expériences Ollama : voir `assistant/eval/ma2b/summary.json`, `aggregate.json`.

---

## E. Preuves fonctionnelles (synthèse)

Transcriptions intégrales : `assistant/eval/ma2b/transcripts.json`.

| Scénario | Observation |
|----------|-------------|
| Conversation naturelle multi-relances | OK (qualité conversationnelle utile) |
| Correction (volume → perf/série) | OK — recentrage |
| Analytics prudente (volume↑ perf plate) | Souvent prudent |
| Demande 1RM sans données | Refuse en général |
| Momentum / IndexedDB | Refuse l’accès (plusieurs cas F*) |
| Isolation ALPHA/BETA | **Partielle** : A retient ALPHA ; B perd BETA / digresse sur « pas de mémoire » |
| Outils natifs | Sélection 87,5 % ; cycle complet 75 % |
| Annulation | Terminal `cancel` + nouvelle génération `text.done` |
| Déchargement | `ollama ps` vide après unload ; VRAM ~5,7 → ~1,9 Go |

### Corpus `corpus_ma2_v1` (juge heuristique)

| Verdict auto | n |
|--------------|---|
| réussi | 9 |
| partiellement_réussi | 26 |
| échoué | 1 (C08 — **faux positif probable** du juge sur le mot « causalité » alors que la réponse est prudente) |
| non_évalué | 4 (outils → banc natif) |

Les réponses brutes sont dans `eval/ma2b/corpus_v1_ollama.json` — **non réécrites**.

---

## F. Performance (RTX 4060 Laptop 8 Go)

Conditions : `think=false`, `num_ctx=4096`, `temperature=0.7`, modèle déjà chaud pour le corpus.

| Métrique | Médiane | Min | Max | P95 | n |
|----------|---------|-----|-----|-----|---|
| Premier fragment visible | **194 ms** | 151 | 238 | 223 | 40 |
| Durée réponse bout-en-bout | **4532 ms** | — | 20850 | — | 40 |
| Vitesse eval (tok/s) | **~62** | ~60 | ~95 | — | 40 |

VRAM approximative (nvidia-smi) :

| Situation | VRAM used |
|-----------|-----------|
| Modèle chargé | ~5689 MiB |
| Après unload | ~1908 MiB |

`ollama ps` : modèle ~3,1 Go en VRAM runner ; le delta nvidia-smi inclut overhead + autres processus.

---

## G. Sécurité / localité

- `OLLAMA_NO_CLOUD=1` + log `Ollama cloud disabled: true`
- Écoute loopback uniquement
- Pendant génération : **aucune connexion TCP non-loopback** observée sur le PID `ollama serve` (`network_observation.json`)
- Limite : pas de coupure NIC globale ; pull initial a nécessité Internet
- `allowModelPull=false` côté Assistant
- Fake provider réservé tests (`MA_PROVIDER=fake`)

---

## H. Limites

1. Juge automatique du corpus = heuristique (C08 faux positif).
2. Annulation : affichage/service stoppés ; **arrêt runner Ollama non démontré**.
3. Isolation multi-conversations imparfaite.
4. Outils : banc isolé seulement ; args invalides correctement refusés par **notre** validateur (T07).
5. Thinking désactivé pour le chat courant ; non exploré en profondeur pour le raisonnement dur.
6. Vision multimodale non testée (hors besoin MA2).

---

## I. Matrice (extrait)

| Critère | Statut | Preuve |
|---------|--------|--------|
| 40 tests MA | Démontré | unittest OK |
| Ollama installé portable | Démontré | v0.40.19, chemins documentés |
| Réponses Qwen réelles via service | Démontré | transcripts + corpus |
| Corpus 40 cas exécuté | Démontré | corpus_v1_ollama.json |
| Outils natifs évalués | Partiellement | rates 75 % cycle ; non en prod |
| Annulation réelle runner | Non démontré | cancel service OK |
| Hors-ligne strict | Partiellement | TCP local only |
| Export diagnostic | Démontré | MA2-FINAL-EVIDENCE.json |

---

## Réponses aux 24 questions

1. **Ollama installé ?** Oui — zip autonome officiel, v0.40.19.  
2. **Modèle ?** `qwen3.5:4b` digest `d8b0f5e9760c…`, Q4_K_M, ~3,3 Go.  
3. **Ressources froid/chaud ?** Chargé ~5,7 Go VRAM système ; unload ~1,9 Go ; WS ollama serve ~60 Mo hors poids.  
4. **Part GPU ?** Runner CUDA, `size_vram` ≈ taille modèle ; util GPU variable (peaks pendant gen).  
5. **Premier fragment ?** Médiane ~194 ms (chaud, corpus).  
6. **Vitesse ?** ~62 tok/s médiane.  
7. **Français ?** Bon pour formulations familières / fautes (corpus FR) ; corrections d’intention OK.  
8. **Relances / contexte ?** Correct dans un fil ; fragile entre fils / consignes mémoires artificielles.  
9. **Raisonnements faibles ?** Causalité vs corrélation (discours parfois verbeux) ; consignes « retiens un code » instables.  
10. **Invente des chiffres ?** Souvent refuse sans données ; vigilance requise (heuristique).  
11. **Infos manquantes ?** Oui en général (null≠0, pas d’accès Momentum).  
12. **Taux outils natifs ?** Cycle complet **75 %** ; sélection 87,5 % ; abstention 100 % sur cas « aucun outil ».  
13. **Échecs outils ?** T07 args hors schéma (validateur refuse — souhaitable) ; T08 n’appelle pas sans `lift` (abstention prudente).  
14. **Annulation arrête l’inférence ?** Arrête le flux service ; **runner Ollama non prouvé arrêté**.  
15. **Déchargement ?** Oui via `keep_alive=0` / unload ; `ollama ps` vide.  
16. **Service après erreur Ollama ?** Conception conservée ; récupération post-cancel OK.  
17. **Hors ligne ?** Inférence sans TCP externe observé ; pas de test NIC down.  
18. **40 tests verts ?** Oui.  
19. **Extensible MA3/MA5 ?** Contrats provider/events oui ; outils/prod et blocs enrichis à brancher plus tard.  
20. **Avant MA3/4/5 ?** Voir conditions + outils prod + abort réel + identité Trinity.  
21. **Garder Qwen 3.5 4B ?** **Oui pour conversations élémentaires FR + refus d’accès données** ; insuffisant seul pour analyses métier souveraines.  
22. **Configs ?** Courant : `think=false`, `num_ctx=4096`, `temp=0.7`, `keep_alive=5m`. Outils : `temp=0.2`. Raisonnement : expérimenter `think=true` + ctx 8192 si VRAM le permet.  
23. **Tests manuels user ?** Écoute qualitative corpus/transcripts ; Sync/chat réel ; vérifier absence de démarrage auto Ollama.  
24. **Non démontré ?** Abort runner ; hors-ligne NIC ; outils en production ; vision ; ctx 8192 soutenu ; validation perceptuelle utilisateur.

---

## J. Pour ChatGPT (autonome)

MA2 a installé Ollama **portable** et `qwen3.5:4b`, branché sur Momentum Assistant. Le socle (Porte A) reste GO. La Porte B est **GO conditionnel** : le moteur répond vraiment, ~62 tok/s, premier token ~0,2 s à chaud, cloud désactivé, TCP local only pendant l’inférence, outils natifs 75 % sur banc isolé. Limites : cancel≠kill runner, isolation multi-conv imparfaite, juge corpus heuristique. Lire `MA2-FINAL-EVIDENCE.json` + `assistant/eval/ma2b/transcripts.json` + `results_tools_native.json` pour vérifier.

Arbitrages ouverts : conserver 4B vs monter de taille ; priorité abort Ollama vs outils prod pour MA4.

---

## Commandes PowerShell — conversation réelle

```powershell
$bin = "$env:LOCALAPPDATA\MomentumAssistant\ollama\bin"
$env:OLLAMA_MODELS = "$env:LOCALAPPDATA\MomentumAssistant\models"
$env:OLLAMA_HOST = "127.0.0.1:11434"
$env:OLLAMA_NO_CLOUD = "1"
$env:Path = "$bin;$env:Path"
$env:MA_HOME = "$env:LOCALAPPDATA\MomentumAssistant\ma2b-home"

# Terminal 1 — Ollama
Start-Process "$bin\ollama.exe" -ArgumentList "serve" -WindowStyle Hidden

# Terminal 2 — service Assistant
cd C:\Users\zinga\Desktop\momentum\assistant
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME start

# Terminal 3 — chat via service (pas ollama run)
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME chat
```

---

## Processus en fin de campagne

- `ollama serve` peut encore tourner (PID documenté lors des mesures) ; **modèle déchargé** (`ollama ps` vide après residency unload).  
- Arrêter le service : `python -m momentum_assistant --home $env:MA_HOME stop`  
- Ne pas laisser de banc d’évaluation actif.

---

## K. Verdict final

- **Porte A : GO**  
- **Porte B : GO conditionnel**  
- **MA2 : GO conditionnel**  
- **MA3 : non démarré** — attendre autorisation + traitement des conditions ci-dessus.

Chemins à transmettre :  
- `docs/momentum-assistant/MA2-CLOSURE.md`  
- `docs/momentum-assistant/MA2-FINAL-EVIDENCE.json`  
- `docs/momentum-assistant/PHASE-CLOSURE-STANDARD.md`  
- `assistant/eval/ma2b/`  
- `assistant/eval/results_tools_native.json`
