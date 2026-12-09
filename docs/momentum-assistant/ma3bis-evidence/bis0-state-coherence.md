# MA3 bis.0 — Cohérence des états Assistant / Ollama

## Observation historique (MA3-C)

Captures « Assistant OK — Ollama indisponible » alors qu’une réponse était visible.

## Analyse

Causes distinctes identifiées :

1. **Mesure host obsolète / PID stale** — `ollama_portable.status()` ne regardait que le PID fichier. Si le fichier était absent ou périmé alors qu’un processus portable vivait (ou l’inverse après un stop qui effaçait le PID sans tuer), `ollama.alive` devenait faux alors que le provider HTTP répondait encore. → **défaut réel**, corrigé.
2. **Confusion réponse historique ≠ disponibilité** — un message déjà affiché dans le fil ne prouve pas que le provider est joignable maintenant. Le libellé UI mélangeait parfois les deux. → distinction documentée dans `mapLifecycleLabel` (provider API + ownedAlive/httpReady).
3. **Timeout de probe** — `OllamaProvider.available()` utilise un connect timeout court (2 s). Sous charge GPU pendant génération, un probe `/api/tags` peut échouer ponctuellement sans que le stream en cours soit mort. → pas un défaut de cycle de vie ; pas de correction structurelle ici.
4. **Changement réel de disponibilité** — arrêt Ollama pendant qu’un historique reste à l’écran : libellé dégradé correct.

## Correctifs appliqués

- Classification d’ownership enrichie (`tracked_owned`, `meta_owned_orphan`, `path_only_untracked`, `foreign`).
- `ownedAlive` / `httpReady` exposés dans le statut host.
- `mapLifecycleLabel` : n’affiche « Ollama indisponible » que si ni ownedAlive, ni provider.available, ni httpReady propriétaire.

## Verdict bis.0.2

Défaut réel de mesure corrigé. Les autres cas sont soit attendus, soit des sondes transitoires non bloquantes.
