# Registre des limites — code réel

**Révision :** `3e8cf38f`  
Ne constitue **pas** une roadmap. Classification : S = structurelle · D = données · X = activation.

| ID | Limite | Type | Preuve |
|---|---|---|---|
| L01 | Jalons course dépendent d’activités run, pas seulement dailyMetrics | D | LIVE M3 : nesting `no_activities_field` ; crossings null |
| L02 | Durées cumulées (100 h) fragiles : `sessionDurations` **ABSENT** du schéma workout / moteurs récap measure | D | annexe sources ; minutes via calendrier/Garmin/défis |
| L03 | Sélection éditoriale = scores/règles, pas utilité pure | S | `selectCollectively` poids fixes |
| L04 | Confrontation d’hypothèses volume limitée à classifications de mécanisme | S | trajectory + composition |
| L05 | Sommeil : association documentée, causalité interdite | S | limitations claim sleep |
| L06 | Programme : sans schedule chargé, analyses prévu/réalisé limitées | D/X | opts activeProgram |
| L07 | `detectDiscoveries` monolithique : difficulté d’observabilité fine | S | fichier ~4000 lignes |
| L08 | Empreinte export période peut être vide si snapshot non passé | X | corrigé dans replay récent ; historique 93eaa437 |
| L09 | PASS audit structurel ≠ vérité sportive | S | validateAnalyticalAudit |
| L10 | Couche P7/P8 : activation inégale selon période/features | X | modules multiples |
| L11 | Worker serialize peut échouer sur structures non JSON-safe | S | worker `jsonSafe` |
| L12 | Mémoire peut déprioriser une carte encore informative | X | `newPriorityCard === false` |
| L13 | Homonymes exercices : mitigés par ids, encore sensibles si nameMap absent | D | fingerprint nameMapSize |
| L14 | Inventaire kinds = littéraux ; variants dynamiques possibles hors regex | S | extract-kinds.mjs |
| L15 | Audit documentaire : branches detect non toutes déroulées | — | limite de **cet** audit |
| L16 | Classe A (totaux seuls) sans littéral `A =` dans le code produit | S | déduite de `totals_only` / `authority:absent` |
| L17 | Comptage kinds 117 vs ~160 selon méthode (littéral vs catalogue dynamique) | — | croiser les deux inventaires |

### Ambiguïtés d’interprétation pour ChatGPT

1. Carte absente ≠ moteur incapable.  
2. Trace prose ≠ stack d’exécution.  
3. `supported` claim ≠ preuve Garmin complète.  
4. Réserve accessible ≠ échec.
