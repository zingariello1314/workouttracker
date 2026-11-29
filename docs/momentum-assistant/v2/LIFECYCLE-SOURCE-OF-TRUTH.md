# Cycle de vie — sources de vérité (MA3-A verify)

| Information | Fait autorité | Préférence / miroir | Commentaire |
|-------------|---------------|---------------------|-------------|
| Processus assistant vivant | OS + `runtime.json` / lock + chemin exe | — | Superviseur lit PID + ExecutablePath |
| Ownership | Comparaison exe ↔ python attendu / ollama bin | — | Refus stop si étranger |
| Jeton maître | Fichier `home/token` (ACL user) | — | Jamais dans le frontend |
| Sessions navigateur | Mémoire processus `PairingStore` | `sessionStorage` miroir local | Redémarrage service ⇒ sessions perdues |
| `enabled` / startMode | **Intention UX** : `lifecycle.json` (service) + `lifecyclePreferences.js` (navigateur) | Peuvent diverger | Une préférence ≠ preuve d’exécution |
| Modèle chargé | Ollama `/api/ps` | status provider | Pas de preload au start |
| Conversations | Store mémoire processus, `owner_key` session | — | Non persistantes |

## Situations

| Cas | Comportement actuel |
|-----|---------------------|
| enabled=false mais process vivant | Possible — UI ne démarre/arrête pas encore ; CLI/superviseur fait foi |
| enabled=true mais service down | Préférence seule ; pas d’auto-start depuis le navigateur |
| Port occupé | Start échoue (EXIT_PORT_IN_USE) |
| Crash process | Lock reclaimable ; PID obsolète détectable |
| Multi-onglets | Même sessionStorage origine ; sessions serveur partagées par token |

## MA3-C (à implémenter, non maintenant)

- Démarrage / arrêt / redémarrage depuis Système (via superviseur local authentifié).
- Réconciliation préférences ↔ processus (état dérivé observé).
- Déchargement / preload facultatif.
- start on open / keep after host / Windows — explicitement autorisés, jamais silencieux.
- Ne pas installer de tâche Windows en MA3-A.
