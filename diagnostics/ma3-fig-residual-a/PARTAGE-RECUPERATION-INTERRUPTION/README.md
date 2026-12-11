# Récupération post-interruption — preuves partageables

**Date de constitution :** 2026-12-11  
**Nature :** copie / anonymisation uniquement — aucun nouveau test, aucune correction, aucun commit.  
**Sources :** `diagnostics/ma3-fig-residual-a/evidence/` + scripts + docs MA4-A déjà produits.

## Contenu

| Dossier / fichier | Description |
|---|---|
| `preuves/` | JSON ciblés (révocation, lock-pair, works, chat, sport) |
| `preuves/consolidation-3/` | Journal `chromium-stdout.log` + `assertions-extraites.json` (pas de `assertions.json` natif) |
| `preuves/auth-reelle/` | Preuves auth réelle anonymisées + capture `01-after-real-login.png` |
| `scripts-cibles/` | Scripts de banc utilisés |
| `diffs-produit/` | Diffs git **produit** liés au chantier MA3 résiduel |
| `MODIFICATIONS_PRODUIT.md` | Liste exacte produit vs hors-périmètre |
| `MODIFICATIONS_BANC.md` | Liste exacte banc / diagnostics |
| `PROCESSUS.md` | Processus encore actifs au moment de la récupération |
| `ma4-a-separe/` | Archive MA4-A + SHA-256 + rapport (séparé) |

## Anonymisation

- Identifiants owner / username synthétiques → `REDACTED_*`
- Chemins `C:\Users\<…>` → `C:\Users\REDACTED`
- JWT / Bearer / e-mails → redacted  
- **Non inclus :** `SYNTH-CREDENTIALS.local.json`, master token assistant, bases works.db  
- Capture PNG : compte synthétique FIG (pas un compte personnel) ; ne pas redistribuer hors contexte audit si doute.

## Limite connue

La 3ᵉ consolidation n’a **pas** écrit `FIG-RESIDUAL-A-RAW.json` / `assertions.json` (interruption avant fin). Les assertions sont **extraites** du journal stdout.
