# Matrice de maturité MA3 FIG

| Domaine | Avant FIG | Après FIG | Preuve |
|---------|-----------|-----------|--------|
| Workspace chargeable | Bloqué (Suspense) | GO | FIG-0 |
| Verrouillage serveur | API partiel | GO API ; E2E Chromium manquant | FIG-1 |
| Continuité Qwen | FakeProvider | GO (infra+sémantique) | FIG-2 |
| Ops Workspace | Présence code | GO conditionnel (API create/list) | FIG-3 |
| Résilience | Faux positifs R5 | GO conditionnel (idempotence OK ; crash OS / 2 onglets manquants) | FIG-4 |
| Sport cohabitation | Reporté | NO-GO (non exécuté) | FIG-5 |
| Authz/stockage | R3/R8 | GO (titres en clair documentés) | FIG-6 |
| Reproductibilité | Manifeste ambigu | Script verify | FIG-7 |
