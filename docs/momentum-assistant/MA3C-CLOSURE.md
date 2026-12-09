# MA3-C — Clôture technique

**Date :** 2026-12-09  
**Commit de clôture :** non effectué (interdit)  
**MA3 bis / MA4 :** non ouverts  
**Validation artistique :** hors périmètre (réserves AR-* distinctes)

## Synthèse

Ollama était indisponible parce que le démon portable était arrêté avec un PID méta périmé (`daemon_stopped_stale_pid`), pas parce que le binaire ou `qwen3.5:4b` manquaient. Correction via `ollama_portable.start`, branché sur le pont hôte. Cinq conversations réelles Ollama, matrice sécurité pont 6/6, chronologie start/stop/unload, mesures C.0 et campagne A–L (partielle) sont jointes.

## 1. Ollama — cause et correction

| Élément | Valeur |
|---------|--------|
| Cause exacte | `daemon_stopped_stale_pid` |
| Preuve | `ma3c-evidence/ollama-unavailability-diagnosis.json` |
| Correction | `ollama_portable.start` + `/api/v1/assistant-host/start` démarre Ollama puis assistant |
| Non fait | réinstall, téléchargement modèle, kill processus étranger, pare-feu |

## 2. Cycle de vie

Chronologie complète (mêmes modules que le pont) : stop → start Ollama → start assistant détaché → pair → génération `START_OK` → unload → stop assistant → stop Ollama → restore.  
Fichier : `ma3c-evidence/lifecycle-chronology.json`.

## 3. Sécurité pont hôte

Routes `status/start/stop/pair-challenge` : auth Bearer exigée, Origin/Host contrôlés, pas de chemin exécutable client, master token non exposé.  
Matrice : `ma3c-evidence/host-security-matrix.json` — **6 pass / 0 fail**.

## 4. Conversations (C.2)

Chemin : pair/redeem → conversations → SSE → Ollama → qwen3.5:4b (équivalent `assistantClient`, pas FakeProvider).

| # | Scénario | Résultat |
|---|----------|----------|
| 1 | Naturel multi-tours | OK |
| 2 | Correction renard→lynx | `usedLynx: true`, `keptFoxWrongly: false` |
| 3 | Limite capacité Momentum | `acknowledgesNoAccess: true` |
| 4 | Isolation ALPHA/BETA | jetons restitués, pas de fuite croisée |
| 5 | Annulation + reprise | `transportClosed: true`, `REPRISE_OK` ; **`inferenceAbortProven: false`** |

Raw : `ma3c-evidence/conversation-campaign.json`.

**Limite UI :** captures Accueil/Workspace/Système montrent le shell permanent ; le chat UI reste « appairage requis » jusqu’à appairage session navigateur (preuve moteur HTTP complète).

## 5. C.0 Graphiques

- 10 ticks densité ≠ banc MI-ART 20 ticks (non comparable directement) — `c0-rebuild-cold-compare.json`.
- Commit unique à froid ~80 ms ; commit-on-release Lab préserve `GeometryRange`.
- SoftParticleCloud : `softparticle-complexity.json` (Flux/Spectre/Constellation).
- Streaming : aucun rebuild path/bake injustifié pendant génération — `streaming-rebuild-counters.json`.

## 6. C.3 Personnalité

Overlay `presentationStyle` appliqué ; matrice multi-profils : `personality-matrix.json`. Effet observable mais non déterministe (variabilité Qwen). Aucun contournement capacité sous style familier (garde capacité testée).

## 7. C.4 Système

Raccord F0 des emplacements « — » : service/Ollama via pont ; latence/générations/annulations via `/v1/provider` si session. CPU/GPU/VRAM restent **inconnus** (affichés `—`, jamais `0`). Export sample expurgé : `sample-diagnostic-export-redacted.json`. Capture : `screenshots/ma3c-systeme.png`.

## 8. C.5 Campagne A–L

`ma3c-evidence/c5-campaign-A-L.json`. Non exécutés : H (Sport pendant gen UI), J (crash forcé). Partiels : F, G.

## 9. Frontend F0–F3

Pas d’espace F3 nouveau. SafeMarkdown : escape + DOMPurify `ALLOWED_ATTR=[]` — `safemarkdown-probe.json`.

## 10. Préparation MA3 bis

`MA3-BIS-PREP.md` — contrats seulement, pas d’implémentation.

---

## Portes C0–C8

| Porte | Verdict |
|-------|---------|
| C0 | GO conditionnel |
| C1 | GO conditionnel |
| C2 | GO conditionnel |
| C3 | GO conditionnel |
| C4 | GO partiel |
| C5 | GO partiel |
| C6 | GO |
| C7 | GO |
| C8 | GO (docs + archive) |

## Verdicts

- **MA3-C :** GO technique **conditionnel** (preuves ci-dessus ; pas de forçage GO absolu).
- **MA3 global :** phase MA3-C closée documentairement ; **pas** d’ouverture MA3 bis/MA4.

## Limites techniques résiduelles

1. Abort runner Ollama non prouvé.
2. Conversations serveur volatiles.
3. Chat UI permanente non appairée dans les captures.
4. Métriques hardware absentes (honêtement `—`).
5. Campagne A–L incomplète sur H/J.

## Réserves artistiques

Voir `v2/ARTISTIC-RESERVES-REGISTER.md` (AR-MI-01…05) — **non bloquantes**.

## Tests manuels utilisateur

1. Dans MI → Système → Cycle de vie : Démarrer / Arrêter Trinity via pont.
2. Appairer depuis l’UI, envoyer un message Workspace réel.
3. Annuler une longue génération et vérifier reprise.
4. Vérifier Laboratoire curseurs (valeur live, rebuild au relâchement).
5. Exporter un diagnostic et confirmer absence de secrets.

## Conditions avant MA3 bis

- Persistance durable non commencée.
- `owner_key` intact.
- Confidentialité locale renforcée toujours porte avant MA4.
- Relecture preuves + appairage UI manuel recommandé.

## Chemins

| Artefact | Chemin |
|----------|--------|
| Clôture | `docs/momentum-assistant/MA3C-CLOSURE.md` |
| Evidence JSON | `docs/momentum-assistant/MA3C-FINAL-EVIDENCE.json` |
| Maturité | `docs/momentum-assistant/MA3C-MATURITY-MATRIX.md` |
| Risques | `docs/momentum-assistant/MA3C-RISK-REGISTER.md` |
| Réserves art | `docs/momentum-assistant/v2/ARTISTIC-RESERVES-REGISTER.md` |
| MA3 bis prep | `docs/momentum-assistant/MA3-BIS-PREP.md` |
| Preuves | `docs/momentum-assistant/ma3c-evidence/` |
| Archive | `docs/momentum-assistant/ma3c-evidence-archive.zip` |
