# ROADMAP-V2 — Momentum Intelligence

Historique MA0–MA2 : conserver les documents et verdicts d’origine (`docs/momentum-assistant/00-VISION.md`, `10-ROADMAP.md`, clôtures MA1/MA2/MA2-C).  
Cette roadmap V2 **ne réécrit pas** ces anciens verdicts.

| Phase | Objet | Statut au 2026-12-09 |
|-------|-------|----------------------|
| MA0 | Audit et conception | Clôturé |
| MA1 | Socle technique indépendant | Clôturé |
| MA2 | Intelligence conversationnelle locale | Clôture **conditionnelle** |
| **MA3-A** | Fondations d’intégration | Clôture **conditionnelle** + vérif navigateur |
| **MA3-B** | Sept espaces et identité visuelle | Clôture conditionnelle (UI) ; DA fondateur **ouverte** |
| **MA3-C** | Raccordement fonctionnel et consolidation | **Ouverte** (autorisée 2026-12-09) |
| MA3 bis | Travaux et investigations persistantes | Verrouillé |

### Règle MA3-C+

L’avancement technique **n’est plus** conditionné par une validation artistique définitive.  
Voir `FRONTEND-INTEGRATION-RULES-V2.md` (F0–F3) et `ARTISTIC-RESERVES-REGISTER.md`.  
Référence branchée : état réel du dépôt **incluant MI-ART v3.1**, pas MA3-B seule.
| MA4 | Passerelle de données et outils Momentum | Verrouillé |
| MA5 | Intelligence analytique conversationnelle | Verrouillé |
| MA5 bis | Intelligence éditoriale et réponses enrichies | Verrouillé |
| MA6 | Identité vocale et interactions audio | Verrouillé |
| MA7 | Propositions, simulations et actions sécurisées | Verrouillé |
| MA8 | Mémoire et connaissances personnelles | Verrouillé |
| MA9 | Intelligence proactive non intrusive | Verrouillé |
| MA10 | Investigations approfondies et orchestration avancée | Verrouillé |
| MA11 | Consolidation générale | Verrouillé |

## Exigences rattachées aux phases

### MA3 bis — Travaux persistants
Conversation → travail/investigation : messages, références, artefacts, propositions, décisions. Identifiants stables, contextes indépendants, persistance réversible, versions, fraîcheur. Historique conversationnel ≠ mémoire personnelle. Pas de réécriture silencieuse des rapports historiques.

### MA4 — Passerelle métier
Navigateur seul propriétaire IndexedDB. Distinguer zéro / inconnu / non enregistré / non autorisé / indisponible / obsolète / hors couverture / erreur. Préserver unités, périodes, provenance, couverture.

### MA5 — Intelligence analytique
Exploiter moteurs existants. Distinguer faits / corrélations / hypothèses / limites / recommandations. Interdire la promotion libre LLM d’hypothèse → conclusion certaine. Régularité / adhérence / tolérance lorsque présents.

### MA5 bis — Réponses enrichies
Grammaire structurée versionnée (texte, indicateur, graphique, comparaison, tableau, source, hypothèse, limitation, recommandation, simulation, proposition, résultat d’action, choix). Données = moteurs autorisés. Rendu = composants contrôlés. Pas d’exécution de code généré.

### MA6 — Voix
Identité vocale féminine synthétique (inspiration artistique TRINITY/Laylow ; origine exacte à établir). Micro manuel prioritaire, transcription visible/corrigible, interruption, labo vocal. Pas d’écoute permanente ni d’ambiance sonore permanente par défaut.

### MA7 — Propositions et actions
Séparer proposition / aperçu / simulation / validation / exécution. Avant-après, acceptation granulaire, dépendances, idempotence, restauration. Jamais d’application silencieuse d’un ensemble incohérent.

### MA8 — Mémoire
Déclaré / enregistré / observation / habitude inférée / hypothèse / obsolète. Provenance, validité, contradictions. Pas d’invention de relations mémorielles par le LLM.

### MA9 — Proactivité
Détection → qualification → observation → Activité → notification facultative → consultation volontaire → ouverture volontaire. **Jamais** démarrer une conversation sans l’utilisateur.

### MA10 — Mode approfondi
≠ `think=true` seul. Dimensions distinctes : modèle, identité, profondeur, voix, permissions.

### MA11 — Consolidation
Qualité technique, graphique, analytique, éditoriale, vocale, ergonomique, sécuritaire.

## Subdivision MA3

1. **MA3-A** — association navigateur/service, superviseur, cycle de vie, client runtime, garde d’annulation visible, catalogues, événements, baseline.
2. **MA3-B** — direction artistique et interfaces des sept espaces (autorisation séparée).
3. **MA3-C** — raccordement fonctionnel et consolidation.
