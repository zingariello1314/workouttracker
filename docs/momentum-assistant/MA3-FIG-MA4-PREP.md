# Note de préparation MA4 (FIG-6.4)

## Validé sur outils factices (R3 + FIG-1)

- Identité dérivée côté serveur (`durable_owner_id` session / pont hôte).
- Owner navigateur non accepté comme preuve.
- Opérations explicitement listées ; inconnues refusées.
- Scopes bornés ; arguments validés.
- Isolation propriétaire ; absente ≠ inconnue ≠ interdite.
- Révocation / verrouillage (`app_locked`, `session_revoked`, `PairingStore.lock_owner`).
- Corrélation `generation_id` / `request_id` / `conversation_id` / `work_id`.
- Journalisation sans secrets.

## À raccorder en MA4 (après autorisation explicite)

- Passerelles métier **bornées** vers moteurs souverains (pas d’accès IndexedDB/FS arbitraire).
- Validation authz **avant exécution** et **avant publication** d’un résultat prolongé.
- Fixtures → données personnelles : campagne de validation dédiée (hors FIG).

## À tester avant données personnelles réelles

- Authz + révocation sur un outil factice encore en cours au verrouillage (appel réel).
- Isolation multi-propriétaires Momentum sous DPAPI CurrentUser (même compte Windows).
- Chemins de données et destinations locales uniquement.

## Risques susceptibles d’imposer un NO-GO

- Contournement d’autorisation via arguments modèle / claims navigateur.
- Publication de résultats après révocation.
- Contamination entre propriétaires.
- Accès métier production sans contrat borné.

## Décisions distinctes

| Décision | Statut FIG |
|----------|------------|
| Ouverture technique MA4 (passerelles fixtures) | Recommandation distincte en clôture |
| Accès véritables données personnelles | **Interdit** tant que raccordements non validés |
