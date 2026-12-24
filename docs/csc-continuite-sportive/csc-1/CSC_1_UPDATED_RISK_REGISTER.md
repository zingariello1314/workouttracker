# CSC-1 — Registre des risques mis à jour

| ID | Statut CSC-1 | Gravité | Résiduel | Condition de résolution |
|---|---|---|---|---|
| R1 createdAt | corrigé chargement + store isolé | Critique | flag réel off : agrégat encore autorité | activation contrôlée |
| R2 save {} | champ absent conserve l’existant | Critique | todayRepository écrit encore la projection | raccorder le service |
| R3 séances | empreinte cartes intacte | Critique | snapshots mensuels 12→0 | autorisation d’enquête / restore |
| R4 cache Recap | clé inclut justifs | Majeure | étape 15 DOM faible | preuve résultat Recap |
| R5 swap | déclaration conservée | Majeure | UI Today non rejouée | recette Today |
| R6 auto-repos | non lancé | Critique | CSC-2 | règles + mesure |
| R7 auto vs manuel | inchangé | Critique | CSC-2 | tests |
| R8 P7 | inchangé | Majeure | CSC-4 | brancher calendrier |
| R10 historique | 17 snaps / 0 révision | Majeure | CSC-2 | abstention |
| R12 mobile | contrat documenté | Majeure | pas de client | CSC ultérieur |
| R13 strip | toujours mort en prod | Moyenne | fonction encore destructive si appelée | CSC-3 / ne pas brancher |
| R15 perf | mesures partielles | Moyenne | baseline pré-fix incomplète | remesurer |
| R17 origines | isolation tenue | Majeure | dumps autres origines non refaits | inventaire |
| R20 UI isolée | levée | Moyenne | — | clos pour tests |
| R21 copie chaude | toujours | Moyenne | — | conservation |
| R22 0 justif réelle | inchangé | Majeure | rien à récupérer | exports externes |
| R23 flag off réel | ouvert | Critique | déploiement non fait | activation humaine |
| R24 journal 400 delete_or_cancel vs cartes intactes | ouvert | Majeure | causalité non établie | audit P8 hors restore |
| R25 multi-onglets | non testé | Majeure | LWW IDB | recette concurrence |
| R26 UI sans expectedRevision | ouvert | Moyenne | conflit silencieux possible | brancher révision |
