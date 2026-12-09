# Registre des risques — MA3 bis (actualisé)

| ID | Risque | Sévérité | État |
|----|--------|----------|------|
| R-MA3BIS-01 | Arrêt Ollama annoncé sans mort du process propriétaire | Critique | **Corrigé** (verify + ownership classes) |
| R-MA3BIS-02 | owner_key = hash session → perte travaux au re-pair | Critique | **Corrigé** (durableOwnerId) |
| R-MA3BIS-03 | Contenu conversationnel en clair sur disque | Haute | **Atténué** (DPAPI) ; limite même user Windows |
| R-MA3BIS-04 | FTS clair annule chiffrement | Haute | **Évité** (recherche déchiffrée bornée) |
| R-MA3BIS-05 | Double source de vérité drafts vs SQLite | Haute | **Atténué** (merge + reconciliation shell) |
| R-MA3BIS-06 | Verrouillage Momentum laisse session assistant utilisable | Haute | **Ouvert** — avant MA4 |
| R-MA3BIS-07 | R-MA2-04 isolation réseau | Haute | **Ouvert** — porte MA4 |
| R-MA3BIS-08 | Qwen refuse rappel conversationnel anodin | Moyenne | **Atténué** (prompt) ; qualité modèle ≠ stockage |
| R-MA3BIS-09 | Checkpoint crash perte <280 car. | Basse | Accepté / documenté |
| R-MA3BIS-10 | Cohabitation Sport non rejouée Chromium | Moyenne | Reporté non bloquant |
