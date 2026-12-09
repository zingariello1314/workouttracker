# Note de préparation MA4 (non autorisé ici)

## Contrats déjà prêts

- `generation_id` / `request_id` / `conversation_id` / `work_id` pour rattacher futurs résultats d’outils
- Table `artifacts` (kind, contract_version, payload_enc) sans peuplement analytique
- Isolation owner durable

## Conditions obligatoires avant MA4

1. **R-MA2-04** — preuve proportionnée d’isolement réseau / absence de fuite conversationnelle
2. Verrouillage Momentum : invalidation session assistant + purge caches privés démontrée
3. Politique d’accès outils métier : jamais de confiance navigateur sur owner
4. Journalisation des appels outils liée à `generation_id` sans stocker de secrets
5. Ne pas ouvrir les bases sportives depuis le service assistant sans contrat d’autorisation explicite

## Non implémenté volontairement

Outils métier, analyses de production, mémoire personnelle, proactivité, cloud, embeddings.
