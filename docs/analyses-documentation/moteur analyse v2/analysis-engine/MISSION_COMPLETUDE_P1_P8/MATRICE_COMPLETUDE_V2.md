# Matrice de complétude — Passe 2 (29 nov. 2026)

Base : `MATRICE_COMPLETUDE_V1.md`. Légende : **L** livré · **I** intégré · **T** testé · **O** observé navigateur · **P** partiel · **A** absent · **NV** non vérifié · **R** reporté

| Exigence | État passe 1 | État passe 2 | Preuve | Décision |
|---|---|---|---|---|
| Journal durable reload | L/I/T (sérialisation) | **L/I/T** ; Playwright : journal survit + valeur courante ; as-of navigateur partiel | unit as-of + spec e2e | approfondir as-of navigateur |
| Toujours sans plafond 3650 | L/I/T invalidation | **+ consommateur `deriveExposureWindows`** | tests Toujours | conserver |
| ComparisonPolicyRegistry | P/A | **L/I/T** consommé par AHP | `comparisonPolicy.js` + tests | approfondir producteurs legacy |
| AHP q1/q2 | L/I/T | conservé | — | conserver |
| AHP composition phénomènes | A | **L/I/T** `composeCandidateQuestions` | pass2 tests | approfondir |
| AHP format / reprise | A | **L/I/T** 2 familles | verify* tests | approfondir données réelles |
| Verdict analytique ≠ éditorial | mélangé | **L/I/T** | `splitAnalyticalAndEditorial` | conserver |
| Jeu B humain | non effectué | **toujours non effectué** | déclaré | ne pas fabriquer |
| Éval avant/après auto | A | **P/T** | harness AHP on/off | approfondir corpus |
| Exposition présentée≠accessible | P | **L/I/T + UI expand** | `EXPOSURE_KIND` | conserver |
| Feedback éditorial UI | A | **L/I** boutons carte | RecapAnalyseView | O navigateur à confirmer |
| Édition 10 reloads | NV | **contrat testé** (empreinte) | pas Playwright 10× | approfondir |
| VIE Presentation→Validator | A | **L/I/T** | `visualInsightEngine.js` | V4/V5 reportés |
| Graphique → preuve | A | **L/I** click trajectoire/calendrier | `resolveChartPointToSessionKey` | O à confirmer |
| L2/L3 | R | R | — | écarter sans mesure |
