# MA3 bis — Rapport de clôture

**Date :** 2026-12-09  
**HEAD référence :** `0411784e8ad84d7dd3e4b45ec0d41906fee742b6`  
**Verdict global :** **GO conditionnel**  
**Commit de clôture :** aucun (interdit)

## A. Identification

- Phase : MA3 bis — infrastructure durable des travaux
- Empreinte d’ouverture : `docs/momentum-assistant/ma3bis-evidence/OPENING-FINGERPRINT.json`
- Travaux parallèles sport/diagnostics : préservés (aucune restauration destructive)
- Hors périmètre respecté : pas de MA4, pas de refonte artistique, pas de commit

## B. Réalisation

### Implémenté

- Classification ownership Ollama + stop vérifié (`ollama_portable.py`, host stop)
- Cohérence libellés Assistant/Ollama (`mapLifecycleLabel`)
- `WorksStore` SQLite + DPAPI + schéma v1
- Identité durable via `durableOwnerId` (host → challenge → session)
- Persistance transactionnelle messages/générations + checkpoints ~280 car.
- APIs `/v1/works*` + export
- Frontend F1 : Workspace (recherche, pin/archive/delete, sync), System privacy, client works
- Réconciliation brouillons (shell, idempotente, sans rejeu de génération)
- Campagnes bis.0 lifecycle/security + ABC persistence + perf synthétique
- Assouplissement ciblé prompt (rappel conversationnel ≠ fuite Momentum)

### Partiel

- Cohabitation Sport Chromium (reportée, non bloquante)
- Reprise sémantique Qwen sur mots-codes (historique OK ; modèle refuse parfois)
- Verrouillage Momentum bout-en-bout Chromium
- Multi-onglets Chromium

### Non réalisé (volontaire)

- MA4 outils métier, analyses, mémoire MA8, artefacts analytiques peuplés, FTS5 clair, cloud

## C. Architecture

Voir `MA3-BIS-ARCHITECTURE.md` et `MA3-BIS-STORAGE-CONTRACTS.md`.

Source de vérité : SQLite assistant. Frontend = cache/brouillons, pas 2e base.

## D. Vérifications (commandes)

```text
python scripts/ma3bis0_lifecycle_ownership.py          # ok true
python scripts/ma3bis0_host_stop_owned.py               # ok true
python scripts/ma3bis0_persistence_security.py          # 17/17
python scripts/ma3bis_persistence_campaign.py           # okBlocking true
python scripts/ma3bis_perf_synthetic.py                 # ok true
```

Sport Chromium : non exécuté cette passe (`bis0-sport-cohabitation.json` status deferred).

## E. Preuves fonctionnelles

Deux travaux synthétiques (`cef19969…`, `59841ffd…`) :

- Messages avec codes ALPHA/BETA avant arrêt
- Présents après redémarrage superviseur, sans contamination croisée
- Follow-up modèle : refus Qwen (documenté) — **fidélité stockage démontrée**

## F. Performance (synthétique)

| Corpus | list50 | search | db |
|--------|--------|--------|-----|
| 10×20 | 0.3 ms | 5.8 ms | 144 KB |
| 100×50 | 0.5 ms | 23 ms | 2.8 MB |
| 500×50 | 0.4 ms | 98 ms | 14 MB |
| 1×500 | 0.3 ms | 4 ms | 340 KB |

Conditions : WorksStore+DPAPI isolé, sans UI/Ollama. Voir `bis-perf-synthetic.json`.

## G. Sécurité

Voir `MA3-BIS-SECURITY-REPORT.md`.

## H. Limites

- DPAPI = isolation inter-utilisateurs Windows, pas inter-processus même user
- Checkpoint crash : ≤~280 caractères
- Pas de garantie abort runner GPU (héritage MA3-C)
- Sport cohabitation à vérifier manuellement

## I. Matrice portes

| Porte | Verdict |
|-------|---------|
| T0 | GO |
| T1 | GO |
| T2 | GO conditionnel |
| T3 | GO |
| T4 | GO conditionnel |
| T5 | GO |
| T6 | GO conditionnel |
| T7 | GO conditionnel |
| T8 | GO |
| T9 | GO |

## J. Questions ChatGPT (réponses courtes + preuves)

1. Défaut lifecycle MA3-C résolu ? **Oui** — host stop owned, ports fermés (`bis0-host-stop-owned.json`).
2. Arrêt uniquement processus possédés ? **Oui** — classes ownership + refus foreign/manual.
3. Où sont les travaux ? `%LOCALAPPDATA%\MomentumAssistant\works\works.db`.
4. Pourquoi SQLite ? ACID, indépendance navigateur, isolation owner, migrations — Architecture.md.
5. Source de vérité ? SQLite works/conversations/messages.
6. Protégés au repos ? DPAPI sur contenus user/assistant.
7. Clés ? Pas de clé fichier en clair ; DPAPI OS.
8. Identité durable ? Momentum user id lié au pair-challenge hôte.
9. Nouvel appairage retrouve travaux ? Oui si même compte (durableOwnerId).
10. Autre compte ? Non — 401 / filtre owner_id.
11. Verrouillage ? Révocation session possible ; masquage UI insuffisant — reste à durcir avant MA4.
12. Messages survivent restart ? Oui — campagne ABC.
13. Contexte moteur ? Historique exact transmis ; qualité Qwen distincte.
14. Budget contexte ? `build_messages` max_messages/max_chars inchangé.
15. Correction utilisateur ? Ordre historique conservé ; prompt recentre sur correction.
16. Annulées identifiées ? status cancelled + uncertain au crash.
17. Perte crash ? ≈ dernier checkpoint <280 car.
18. Doubles envois ? Garde génération existante ; reconciliation sans rejeu.
19–20. Brouillons ? Préservés ; reconcile shell idempotente.
21–22. Recherche ? Titre + contenu déchiffré borné, isolé owner.
23. Suppression ? DELETE SQL réel work cascade.
24–26. Sauvegardes/exports/diagnostics différenciés ; secrets exclus des diagnostics.
27–28. Perf OK synthétique ; historique consultable sans charger Qwen (list/get).
29–31. Frontend réutilisé Workspace/Accueil/System ; `worksSync.js` ajout F1 ; pas de F3 artistique.
32. Sport préservé ? Aucune modification moteurs sportifs MA3 bis.
33–34. Artefacts/version rapports : stubs prêts.
35. Non implémenté : MA4–MA10 listés hors périmètre.
36. Avant MA4 : R-MA2-04, verrouillage session, contrat outils.
37. Manuel user : Sport cohabitation ; verrouillage app ; parcours UI travaux.
38. Lire archive + JSON evidence listés dans FINAL-EVIDENCE.

## K. Verdict

**MA3 bis : GO conditionnel.**

Conditions restantes non bloquantes pour clôturer la phase technique, bloquantes pour MA4 :

1. Démonstration Chromium verrouillage + Sport (manuel)
2. R-MA2-04 réseau
3. Suivi qualité Qwen hors scope stockage

### MA3-C résiduel

Le `ok:false` workspace-chromium (Ollama vivant après stop UI) est **traité** au niveau scripts/host ; rejouer un Chromium stop UI reste un contrôle manuel utile mais n’est plus un défaut de classification non corrigé.
