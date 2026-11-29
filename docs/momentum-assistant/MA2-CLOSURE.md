# MA2 — Clôture (intermédiaire)

Date : 29 novembre 2026.  
Périmètre : `assistant/` + ce document. **Aucune** modification de `src/`, `backend/`, démarrage Momentum.

## Verdict

| Porte | Verdict | Motif |
|-------|---------|--------|
| **A — Socle conversationnel** | **GO** | 40 tests verts (31 MA1 + 9 MA2), streaming SSE réel, conversations, annulation, fake provider, isolation, sécurité conservée |
| **B — Moteur réel** | **NO-GO** | **Ollama absent** sur la machine de référence (non trouvé dans PATH ni ports `11434`) |
| **MA2 global** | **GO conditionnel** | Socle livré ; validation modèle local bloquée jusqu'à installation Ollama + pull `qwen3.5:4b` **autorisés par l'utilisateur** |

Aucun commit de clôture.

---

## 1. Non-régression MA1

```text
Ran 40 tests in ~17s
OK
```

Dont les **31** tests MA1 d'origine, toujours verts.

---

## 2. Environnement Ollama (constat)

| Contrôle | Résultat |
|----------|----------|
| `ollama` dans PATH | **absent** |
| `http://127.0.0.1:11434/api/tags` | connexion refusée |
| GPU | RTX 4060 Laptop, 8188 MiB (≈2130 MiB utilisés au moment du probe) |
| Disque C: | ~161 Go libres |
| Installation auto | **non effectuée** (autorisation requise) |

### Demande d'autorisation (Porte B)

Pour débloquer la Porte B, il faut :

1. Installer Ollama Windows depuis https://ollama.com/download (installeur système, service éventuel au démarrage).
2. Télécharger **un** modèle : `ollama pull qwen3.5:4b` (plusieurs Go).

Aucune de ces actions n'a été lancée. En attente d'accord explicite.

---

## 3. Livrables code

```text
assistant/momentum_assistant/
  ai_config.py              # ai.json séparé (ne casse pas config.json MA1)
  prompts.py                # system prompt v1
  cli_chat.py               # CLI via service HTTP
  providers/
    base.py                 # interface LLMProvider
    errors.py               # erreurs typées
    fake.py                 # tests
    ollama_http.py          # HTTP stdlib, loopback only
  conversation/
    store.py                # mémoire processus
    context.py              # bornage
    engine.py               # 1 génération active, SSE events
  server.py                 # routes /v1/conversations*, /v1/provider
  service.py                # wire engine, pas de preload au start
eval/corpus_ma2_v1.json     # 40 cas A–F
scripts/run_eval_ma2.py
```

Version paquet : **0.2.0**. Dépendances runtime : **[]**.

---

## 4. Architecture provider

```text
CLI chat / futur UI
    → HTTP 127.0.0.1 + jeton
    → ConversationEngine
    → LLMProvider
         ├─ FakeProvider (tests)
         └─ OllamaProvider (local)
```

- Modèle configurable (`ai.json` / `MA_PROVIDER`).
- URL Ollama hors loopback → refus.
- `allowModelPull` forcé à `false`.
- Pas de cloud, pas de clé API.

---

## 5. Streaming & annulation

- Transport : **SSE** (`text/event-stream`) sur `POST .../messages`.
- Événements : `state`, `text.delta`, `text.done`, `cancel`, `error`.
- Une génération à la fois (`ServiceBusy` sinon).
- Annulation : `Event` + fermeture flux ; côté Ollama à valider expérimentalement dès qu'Ollama est présent.
- Conversations **éphémères** (mémoire processus) — redémarrage = perte, documenté.

---

## 6. Identité

Prompt `momentum-assistant-v1` : français, pas d'invention de données Momentum, refus explicite d'accès sportif.

---

## 7. Corpus

40 cas dans `eval/corpus_ma2_v1.json`. Run factice : `eval/results_fake.json` (0 erreur de flux).  
Run Ollama : `python scripts/run_eval_ma2.py --ollama` (après install).

Banc outils fictifs : schémas dans le corpus ; exécution native tools Ollama reportée à la Porte B.

---

## 8. Limites restantes

1. Ollama / `qwen3.5:4b` non installés → pas de conversation réelle.
2. Mesures VRAM/tok/s non produites.
3. Vérif hors-ligne réseau Ollama non faite.
4. `keep_alive` / unload non mesurés sur matériel réel.
5. Tool-calling natif non évalué sur modèle réel.
6. Export diagnostic MA2 unifié partiel (étendu dans `/v1/diagnostics` via bloc `ma2`).

---

## 9. Retour arrière

- Supprimer/ignorer modules `providers/`, `conversation/`, `ai_config.py`.
- Revenir à `__version__ = 0.1.0`.
- Les routes MA2 absentes n'affectent pas les clients MA1 health/status/stop.

---

## 10. Prérequis MA3 (non démarrée)

- Porte B GO souhaitable.
- Baseline perf Momentum isolée.
- Stratégie auth navigateur ↔ service.
- **Aucune intégration React pendant MA2** (respectée).

---

## Commandes PowerShell (après autorisation Ollama)

```powershell
# 1. Installer Ollama (manuel), puis :
ollama --version
ollama pull qwen3.5:4b

cd assistant
$env:MA_HOME = "$env:TEMP\ma-demo"
# laisser provider ollama (défaut ai.json)
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME start

# autre terminal
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME provider
.\.venv\Scripts\python.exe -m momentum_assistant --home $env:MA_HOME chat
.\.venv\Scripts\python.exe scripts\run_eval_ma2.py --ollama
```
