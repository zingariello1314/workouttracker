# DEFERRED-RISKS-REGISTER — risques issus de MA2 (traçabilité)

| ID | Gravité | Preuve | Responsable tech | Phase traitement | Critère de résolution |
|----|---------|--------|------------------|------------------|------------------------|
| **R-MA2-01** Annulation effective inférence | Haute | MA2C cancel_timing ; `inferenceAbortProven:false` | Momentum Assistant / Ollama | MA3-A (pubs visibles) + **MA6** (texte+inférence+voix) | Abort runner démontré **ou** limite documentée + pubs client toujours stoppées |
| **R-MA2-02** Fragment tardif | Haute | before_first_fragment : cancel 154 ms / fragment 300 ms | Client runtime | **MA3-A** | Aucun fragment publié après cancel utilisateur (garde) |
| **R-MA2-03** Démarrage à froid | Moyenne | T01 137 s / load 66,75 s non reproduit à l’identique | Assistant + UX Système | MA3-A états honnêtes ; MA3-B UI | États loading/timeout/cancel/récupération mesurés |
| **R-MA2-04** Confidentialité locale | Haute | TCP loopback ≠ garantie hors-ligne | Sécurité | **Avant MA4** | Porte confidentialité renforcée passée |
| **R-MA2-05** Fidélité outils | Moyenne | T07/T11/T12 ; dénominateurs mélangés | Eval + MA4 | **MA4** | Assertions contextuelles + dénominateurs exacts |
| **R-MA2-06** Fiabilité analytique | Haute | Overclaim volume ; corpus partiels | MA5 + moteurs | **MA5** | Conclusions individuelles non validées tant que non raccordé |
| **R-MA2-07** Éval qualitative | Moyenne | 35/40 partiel ; A04/D05 | Eval | **MA4/MA5** | Grille intellectuelle ≠ mots-clés seuls |
| **R-MA2-08** Config globale Ollama | Moyenne | `~\.ollama\server.json` | Superviseur / install | MA3-A doc + MA6 | Préservation configs préexistantes ; pas de purge arbitraire |
| **R-MA2-09** Thermique GPU | Basse | 87 °C observé | Campagnes perf | Continues | Monitoring ; pas de modif drivers sans autorisation |
| **R-MA2-10** Timeout 30 s | Moyenne | plafond config HTTP | Assistant | MA3-A étude ; fix mesuré ultérieur | Délais distincts connexion/load/premier fragment/inactivité/total |

## Traitement dans MA3-A

- R-MA2-02 : `generationGuard` + client runtime.
- R-MA2-01 : pubs stoppées ; abort runner **toujours non démontré**.
- R-MA2-03/10 : documentés ; états lifecycle ; pas de requêtes illimitées.
- R-MA2-08 : notes config + `ollama_portable` ownership.
- Autres : reportés sans perte de traçabilité.
