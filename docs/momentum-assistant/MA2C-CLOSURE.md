# MA2-C — Rapport de clôture

Date : 2026-11-29  
Phase : MA2-C (fiabilisation conversationnelle)  
Révision Git : `6443f1e07450f39d6bd9f183fc49dcfa59f80988` (aucun commit de clôture)  
Preuves JSON : `docs/momentum-assistant/MA2C-FINAL-EVIDENCE.json`  
Standard : `docs/momentum-assistant/PHASE-CLOSURE-STANDARD.md`

## A. Identification

| Élément | Valeur |
|---------|--------|
| Périmètre | Intervention corrective MA2-C uniquement |
| Hors périmètre | MA3, `src/`, `backend/`, moteurs analytiques, données personnelles, TRINITY, nouveaux modèles, commit de clôture |
| Protocole | `momentum.assistant.v1` |
| Ollama | 0.40.19 portable sous `%LOCALAPPDATA%\MomentumAssistant\` |
| Modèle | `qwen3.5:4b` (aucun téléchargement supplémentaire) |
| Prompt | `momentum-assistant-v2` (défaut) |
| Preuves MA2-B | Préservées dans `assistant/eval/ma2b-preserved/`, `MA2-FINAL-EVIDENCE.ma2b.json`, `results_tools_native.ma2b.json` |

État Git : HEAD inchangé ; modifications locales MA2-C dans `assistant/` (+ travaux préexistants hors périmètre dans `src/` / docs analyses — non touchés par MA2-C).

## B. Réalisation

### Implémenté

- Isolation : `RecordingProvider`, tests déterministes, expériences A/B/C/D + modèle.
- Annulation : fermeture précoce du transport HTTP Ollama ; chronologies multi-scénarios.
- Processus : `scripts/ollama_portable.py` (PID + chemin exécutable + refus d’arrêt si non propriétaire).
- Prompt v2 versionné ; identité Trinity hors `OllamaProvider`.
- Grille `judge_ma2c.py` ; rejugement réponses MA2-B + réexécution corpus.
- Banc outils recatégorisé + cas étendus → `results_tools_native_ma2c.json`.
- Comparaison configs `qwen3.5:4b` ; note compatibilité vision produit.
- Matrice froid A–E + interprétation T01.

### Non réalisé / hors scope

- Superviseur graphique MA3 ; travaux persistants ; outils métier ; garantie hors-ligne imposée ; API abort Ollama inventée ; preload automatique en production.

## C. Architecture

- Store : conversations isolées par `id` ; `build_messages` scoped.
- Provider : payloads instrumentables ; cancel = `cancel_event` → `resp.close()`.
- Config : `ai.json` (modèle, prompt id, params) ≠ `config.json` (service) ≠ identité produit.
- Ollama portable : propriété par chemin + PID fichier instance.

## D. Vérifications

```
python -m unittest discover -s tests -v
→ 44 tests OK (~16 s) — dont 4 isolation MA2-C
```

Expériences : `python scripts/ma2c_experiment.py` → `assistant/eval/ma2c/summary.json`  
Outils : `python scripts/eval_tools_native_ma2.py` → `results_tools_native_ma2c.json`

Non réalisés dans les limites : désactivation Internet globale ; mesure GPU runner post-cancel au niveau CUDA driver ; abort API Ollama inexistante.

## E. Preuves fonctionnelles

### Isolation

- **Cause de `isolationOk: false` (MA2-B)** : fidélité modèle / prompt v1. Conversation B avait BETA dans le store ; la réponse niait la mémoire et citait IndexedDB/Garmin. **Pas de fuite A→B.**
- **Architectural GO** : payloads synthétiques sans contamination (`isolation_architectural.json` ; tests unitaires).
- **Fidélité MA2-C** : rappels ALPHA/BETA/GAMMA corrects ; D sans code.

### Annulation

- Terminal `cancel` + récupération + nouvelle génération : démontrés.
- **Arrêt réel de l’inférence runner** : **non démontré** (fermeture HTTP ≠ abort documenté Ollama 0.40.19).

### Qualité

Améliorations nettes : 1RM sans faux calcul ; rappel contextuel ; moins d’exposition archi systématique.  
Résiduels : recommandations sportives encore trop affirmatives / longues (nuit, volume).

### Outils

Taux unique 75 % abandonné. Ex. MA2-C : abstention appropriée 5/5 ; schéma valide si appelé 7/7 ; cycle complet ou abstention 12/14. T08 = abstention, pas échec métier. T07 : modèle peut encore produire args invalides — validateur les bloque (0 bloqués sur ce run étendu si le modèle n’a pas renvoyé d’extra).

## F. Performance

| Condition | Ordre de grandeur observé |
|-----------|---------------------------|
| MA2-B T01 (vrai froid outils) | ~67 s `load_duration`, ~137 s cycle |
| MA2-C après restart démon (CUDA déjà chaud) | ~2,9 s total / load ~2,7 s |
| À chaud | premier fragment ~70–200 ms |
| `think=true` (échantillon) | ~29 s, ~7,5k chars thinking |

Les ~194 ms à chaud **ne** sont **pas** la latence générale Trinity.  
Préchargement facultatif justifié, **non activé** automatiquement.

## G. Sécurité et intégrité

- Propriété processus : démontrée (`ownedByMomentumAssistant: true`).
- TCP observé : loopback 11434 ; **pas** de garantie hors-ligne technique.
- `~\.ollama\server.json` : existait ; contenu `disable_ollama_cloud` — peut affecter d’autres installs du même utilisateur ; ne pas supprimer arbitrairement à la désinstall.

## H. Limites et dette

- Abort runner Ollama non garanti → implications MA3/MA6.
- Qualité sportive encore imparfaite → MA4/MA5 pour données et éditorial.
- Juge auto reste heuristique ; grille v2 plus prudente (beaucoup de « partiel »).

## I. Matrice de validation

| Critère | Statut | Preuve | Limite |
|---------|--------|--------|--------|
| Tests MA1/MA2 verts | Démontré | 44 OK | — |
| Isolation architecturale | Démontré | payloads + tests | — |
| Fidélité rappel modèle | Démontré (MA2-C) | isolation_model | Variable |
| Cancel service | Démontré | cancel_timing | — |
| Abort inférence Ollama | Non démontré | — | Critique pour garanties strictes |
| Froid caractérisé | Partiellement | cold_start + T01 MA2-B | 67 s non reproduit à l’identique (CUDA chaud) |
| Prompt v2 | Démontré | quality_compare | Défauts résiduels |
| Outils méthodo | Démontré | categoryRates | Synthétique seulement |
| Hors-ligne garanti | Non démontré | process_network | Observation ≠ garantie |

## J. Restitution ChatGPT

Lire en priorité :

1. Ce fichier  
2. `MA2C-FINAL-EVIDENCE.json` (autonome : corpus complets, outils, cancel, isolation, configs)  
3. Extraits ciblés listés dans `answers15.15_extra_proofs_for_chatgpt`

Arbitrages : GO conditionnel MA2 global acceptable pour préparer MA3 **infra**, pas pour déclarer l’analytique ou l’abort runner validés.

## K. Verdict — portes

| Porte | Verdict |
|-------|---------|
| **C1 Infrastructure** | **GO** |
| **C2 Exploitation locale** | **GO conditionnel** (abort runner + hors-ligne non garantis) |
| **C3 Qualité modèle** | Chat local utilisable avec limites ; **analytique production non validée** ; outils synthétiques OK méthodo |
| **C4 Transition MA3** | **GO** (contrats extensibles ; note compatibilité) |
| **MA2 global** | **GO conditionnel** |

### Recommandation MA3

Autoriser MA3 **uniquement** pour l’infrastructure d’accueil (association navigateur/service, superviseur d’instance portable, préparation travaux) — **sans** commencer l’analytique métier ni les sept UI complètes. Reporter abort runner strict et confidentialité renforcée à MA6 si besoin.

### Config recommandée (initiale)

- Conversationnel : `temperature=0.7`, `top_p=0.9`, `think=false`, `num_ctx=4096`, `keep_alive=5m`, prompt v2.  
- Outils expérimentaux : `temperature=0.2`.  
- `think=true` : labo analytique seulement (latence élevée).

### Chemins à transmettre

- `c:\Users\zinga\Desktop\momentum\docs\momentum-assistant\MA2C-CLOSURE.md`
- `c:\Users\zinga\Desktop\momentum\docs\momentum-assistant\MA2C-FINAL-EVIDENCE.json`

## Réponses explicites (15)

1. Cause défaut contexte : fidélité modèle + prompt v1, pas fuite store.  
2. Isolation architecturale : **oui, démontrée**.  
3. Annulation arrête l’inférence : **non démontré**.  
4. Latence à froid : ~67 s load (T01 MA2-B) ; ~3 s si démon/CUDA déjà chaud ; ~70–200 ms à chaud.  
5. Progression intentions : **partielle** (oui sur codes/1RM/corrections).  
6. Sport trop affirmatif : **encore parfois**.  
7. Fiabilité outils : voir numérateurs/dénominateurs catégoriels (abstention 5/5, etc.).  
8. Config : ci-dessus.  
9. Défauts modèle : overclaim, longueur, think lent.  
10. Défauts infra : abort, timeout HTTP 30 s max config, server.json global.  
11. Défauts eval : mots-clés MA2-B ; 75 % outils ambigu.  
12. Interdit prod : données perso, outils métier, analytique « certaine », abort « garanti ».  
13. Report : MA3 infra UI/association ; MA4 outils+données ; MA5 mémoire/éditorial ; MA6 confidentialité/cycle de vie.  
14. Compatible travaux persistants / réponses enrichies : **oui en extension**.  
15. Preuves supplémentaires : fichiers listés dans le JSON `answers15`.
