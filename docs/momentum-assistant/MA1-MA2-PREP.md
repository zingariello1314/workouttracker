# Préparation MA2 (non démarrée)

MA2 = conversation textuelle réelle avec un modèle local, sans données Momentum.

## Proposition de premier modèle

| Choix | Raison |
|---|---|
| **Recommandé pour commencer** : `qwen2.5:3b` ou `qwen3.5:4b` via Ollama | Tool-calling raisonnable d’après l’expérience Jarvis documentée ; empreinte compatible RTX 4060 8 Go |
| Alternative plus fiable outils | `qwen2.5:7b` si la VRAM libre après Momentum le permet |
| À éviter en premier | Modèles « think » activés sans contrôle ; modèles > 9b tant que la mesure manque |

Installation **indépendante** (utilisateur / Ollama), jamais dans `assistant/.venv` ni `backend/.venv` :

```text
ollama pull qwen2.5:3b
```

Empreinte indicative (non mesurée ici, sources doc Jarvis / Ollama) : quelques Go disque, ~2–4 Go VRAM en Q4 pour un 3b/4b.

## Connecteur

- Interface interne du type `Provider.complete(messages, *, stream, cancel)` dans un futur `momentum_assistant/providers/`.
- Implémentation Ollama en HTTP local (`127.0.0.1:11434`), timeout borné.
- Un faux provider pour les tests unitaires.
- En mode local, **aucune** classe client cloud importée.

## Streaming et annulation

- Réutiliser l’enveloppe v1 : `text.delta` / `text.done` / `cancel` (déjà réservés).
- Transport : soit chunks HTTP (SSE) ajoutés au serveur stdlib, soit WebSocket si le volume le justifie. Le serveur actuel est conçu pour être remplacé sans casser les routes `/v1/*` existantes.
- Annulation : événement `cancel` + fermeture du flux Ollama.

## Contexte et résidence

- Historique borné en mémoire processus (pas IndexedDB).
- Résidence du modèle : gérée par Ollama ; le service Momentum Assistant ne garde que le client HTTP.
- Déchargement : après N minutes d’inactivité, option `ollama stop <model>` si exposée, sinon documenter la dépendance au comportement Ollama.

## Qualité français — premiers tests prévus

Jeu figé (hors données personnelles) :

1. Salutation et reformulation.
2. Question avec négation (« ne démarre pas de micro »).
3. Demande d’outil fictif avec JSON invalide → retry / message d’erreur.
4. Annulation au milieu d’une réponse longue.
5. Absence d’Ollama → erreur typée, service toujours en `idle`.

## Ce que MA2 ne fera pas

- Aucun outil métier Momentum.
- Aucun micro.
- Aucun import React.
- Aucune installation automatique d’Ollama dans le venv assistant.
