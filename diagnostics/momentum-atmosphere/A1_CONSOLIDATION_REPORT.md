# Atmosphere — Rapport de consolidation A1

**Date :** 2026-12-11  
**Référentiel :** `Momentum_Atmosphere_SPEC_V1.md` · `MISSION_A1.md` · captures lab  
**Export :** `proof/a1c_diagnostic_export.json`  
**Commit Git :** aucun (non autorisé)

---

## H. Verdicts

| Domaine | Verdict |
|---|---|
| Socle musical (GSMTC → React) | **GO** |
| Audio réel | **GO** (CSPA process Spotify vérifié) |
| Timeline | **GO** (cause racine corrigée ; Spotify fournit timedelta) |
| Sécurité Media Bridge | **GO** (session lab Bearer + consentements + tests négatifs) |
| Performance | **GO conditionnel** (rAF 60 fps / p95~17 ms mesurés ; trace 20 min CDP non réalisée) |
| Qualité artistique | **GO conditionnel** (défauts captures A1 traités ; perfectionnement A2 ouvert) |
| Complétude A1 | **GO pour clôture A1** — A2 autorisable, non commencé |

**Blocages non transférables :** aucun bloquant restant sur le socle.  
**Réserves transférables à A2 :** Scene Studio, collections, trace Chromium 20 min, matière Edge encore perfectible, Cover Flow multi-items enrichi par usage.

---

## A. Audio

### Solutions évaluées

Voir `proof/a1c_audio_matrix.md`.

Sélection : **capture-system-or-process-audio 1.4.1** (Apache-2.0), auteur PyAudioWPatch.

### Installation réelle

- Environnement : `.venv` Python **3.13.9** 64-bit  
- OS : Windows **10.0.26300** (26H2)  
- Package présent : `capture_system_or_process_audio-1.4.1`

### Résultat natif (preuve)

`proof/a1c_audio_smoke.json` :

- Consentement ON → mode **`process`**, cible **`Spotify.exe` (pid 28028)**  
- Features : `source=wasapi_process`, `energy≈0.18–0.25`, bands 8, `silence=false`, 48 kHz stéréo  
- Consentement OFF → `running=false`, `mode=off` (flux libéré)

### Chaîne

Capture → fenêtrage blocks → RMS + gate bruit → enveloppe attaque/relâche → DFT bandes → transient → WS `/audio/ws` → EdgeLighting (`audioLevel` + `bands`).

### Consentement

- Explicite, révocable (UI + `POST /consent/audio`)  
- Pas de micro, pas de PCM disque, pas de transmission Internet du signal  
- Kill-switch invalide session + stop capture

### Portée

Priorité capture **processus musical** ; fallback loopback global documenté dans `scopeNote` si aucun processus audio musical.

---

## B. Timeline

### Cause racine

PyWinRT 4 expose `TimeSpan` comme **`datetime.timedelta`**. L’ancien code lisait `.duration` (absent) → `null` artificiels.

### Correctif

`backend/atmosphere_media_bridge.py` · `_timespan_to_ms` gère `timedelta.total_seconds()*1000`.

### Quatre niveaux (preuve live)

| Niveau | Exemple (Spotify « Valentino ») |
|---|---|
| 1. Natif | `position` / `end_time` = `timedelta` — `proof/timeline_native_dump_a1c.json` |
| 2. Python | `positionMs=32841`, `durationMs=160587` |
| 3. REST | snapshot `timelineReliable=true` — `proof/a1c_security_snapshot.json` |
| 4. React | barre **1:30 / 2:40** puis **2:15 / 2:40** — captures `a1c_capture_*.png` |

Extrapolation locale entre snapshots via `extrapolatePosition` + `playbackRate`.

Seek GSMTC : contrôle `seek=true` observé ; non exercé en profondeur dans ce run (play/next/previous prioritaires).

---

## C. Sécurité

### Modèle de menace

Service local loopback : un site web malveillant ou un process local pourrait tenter d’appeler les commandes média / capture audio.

### Mesures

- Écoute **127.0.0.1**  
- Allowlist **Origin**  
- Session lab **Bearer** (hash serveur, TTL 6 h, jamais loggé)  
- Consentements **control** / **audio** côté serveur  
- Rate-limit par route  
- WS media : lecture ; WS audio : token + consentement audio  
- Kill-switch : stop natifs + invalidation session  

### Tests négatifs (`proof/a1c_security_snapshot.json`)

| Cas | Statut |
|---|---|
| Commande sans token | **401** |
| Snapshot Origin evil | **403** |
| Commande sans consentement | **403** |
| Audio start sans consentement | **403** |
| Bearer invalide | **401** |
| Après kill | **401** |

### Réserves

Pas de mTLS ; protection adaptée au lab local, pas un service exposé réseau.

---

## D. Fonctionnalités A1 (état)

| Exigence | État |
|---|---|
| Media Bridge GSMTC → React | **verified** |
| Métadonnées / pochettes Spotify | **verified** |
| Multi-session + prefer | **verified** |
| Play / pause | **verified** (pause déjà pausé → `command_not_supported` correct) |
| Next / previous | **verified** (nativeAccepted + observedState) |
| Seek | **partial** (contrôle exposé ; pas de campagne seek dédiée) |
| Consentement commandes + révocation | **verified** |
| Audio réel → features → Edge | **verified** (smoke + wiring lab) |
| Timeline fiable ou indisponible honnête | **verified** |
| Wallpaper keep/cover/rotate/shuffle/pause | **verified** (mécanismes lab) |
| Color Engine multi-rôles | **verified** (algo ; pas exception Alchimie) |
| Horloges + séparateurs + verticale colonne | **verified** |
| Lecteur (cover / floating / consent UX) | **verified** |
| Cover Flow profondeur + hooks test | **verified** (1–N ; test hooks PASS) |
| Paroles (import réglages, pas faux sync) | **verified** |
| Edge organique / minimal | **partial** (organique implémenté ; rendu encore perfectible) |
| Mode immersif | **verified** |
| Prefs versionnées v2 | **verified** |
| Non-régression Welcome/App Lock / sport | **not_tested** runtime dédié (aucune modification de ces surfaces) |
| Trace Chromium 20 min | **not_tested** |
| Comparaison frames iBaila | **partial** (outil frames dispo ; analyse comparative non exhaustive ce run) |

---

## E. Preuves artistiques

- `proof/a1c_capture_1.png` — immersif sans chrome, timeline live, horloge avec `:`  
- `proof/a1c_capture_2.png` — chrome visible + Audio OFF / Bridge live  
- Progression vs A1 initiale : timeline non nulle, séparateurs horloge, import LRC hors scène, consent lecteur, Cover Flow stage 3D  

### Avis critique

Le socle est désormais crédible pour un Scene Studio. La matière Edge et la richesse Cover Flow (historique encore court) restent les écarts les plus visibles vs iBaila ; ce n’est plus un défaut de fondation.

---

## F. Performances

`proof/a1c_perf.json` + mesure CDP injectée :

- rAF 3 s scène lab : **fps 60.1**, médiane **16.7 ms**, p95 **16.9 ms**, p99 **17.1 ms**  
- REST health ~31 ms, snapshot ~15 ms  
- JS heap ~123 MB (instantané)  
- **Non réalisé :** trace Performance 20 min, VRAM GPU détaillée, coût FFT isolé, cycles ouverture/fermeture prolongés  

Mises à jour audio : niveau via ref EdgeLighting (pas de rebuild scène). Suspension page : WS audio coupé si `visibility` masquée / prefs.

---

## G. Export

Dossier `diagnostics/momentum-atmosphere/proof/` :

- `a1c_diagnostic_export.json` (index)  
- `a1c_security_snapshot.json`  
- `a1c_audio_smoke.json`  
- `a1c_audio_matrix.md`  
- `timeline_native_dump_a1c.json`  
- `a1c_perf.json`  
- `a1c_capture_1.png` …  

Aucun secret / token dans les exports.

### Procédure humaine courte (optionnelle)

1. Ouvrir `http://127.0.0.1:3001/?atmosphereLab=1`  
2. Activer **Audio ON** (consentement) pendant une lecture Spotify  
3. Afficher **Diag audio** (Ctrl+Shift+D) : énergie / bandes vs Edge  
4. Basculer Minimal / Ambient Edge ; vérifier silence → dissipation  

---

## Fichiers moteurs clés

- `backend/atmosphere_audio_engine.py`  
- `backend/atmosphere_lab_auth.py`  
- `backend/api_v1_atmosphere.py`  
- `backend/atmosphere_media_bridge.py`  
- `src/dev/atmosphereLab/*`  

A2 (Scene Studio) **non commencé**.
