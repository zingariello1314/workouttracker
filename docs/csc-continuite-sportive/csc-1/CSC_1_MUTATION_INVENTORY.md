# CSC-1.4 — Inventaire des mutations

| Chemin | Avant CSC-1 | Après CSC-1 |
|---|---|---|
| JustificationModal → `setDayJustification` | écrit `dayJustifications` via `updateData` | flag on : service puis projection ; flag off : agrégat, persist strict |
| JustificationModal → `removeDayJustification` | retire la clé | flag on : tombstone ; flag off : retrait agrégat |
| `applyWeeklyRestDaySwap` | supprimait `repos` du jour source | conserve la déclaration, pose `conflict.rest-swap` ; flag on : upsert service |
| TodayTab `maybeApplyRestDaySwapBeforeSave` | appelait le swap destructif | même fonction corrigée ; UI Today non rejouée en recette |
| `cleanJustifications` / load | retirait sans `createdAt`, motif inconnu | conserve, marque inconnu, quarantaine si illisible |
| `saveToDB` champ absent | écrivait `{}` | conserve l’existant ; flag on : projection store |
| `hasWorkoutContent` | ignorait justifs | sémantique inchangée ; `hasJustificationHeritage` autorise persist justifs seules |
| `flushPendingSaveNow` | ignorait justifs seules | persist si `hasJustificationHeritage` |
| Import sport | fusionnait l’agrégat | flag on : import store ou migrate agrégat |
| Export sport | agrégat seul | flag on : joint `dayJustificationStore` |
| `todayRepository.applyRemoteTodayToWorkoutData` | fusionnait `dayJustification` dans la projection | inchangé ; raccord store incomplet |
| `stripJustificationsSupersededByActivity` | mort en prod, retire si appelé | toujours non branché en prod |
| Reset / restore globale | hors CSC-1 | non modifié |
| Dev tools | non inventoriés comme autorité | aucun nouveau chemin d’écriture UI |
| Cloud merge `mergeCloudWinningRowOverLocal` | merge shallow `dayJustifications` | inchangé ; flag réel off donc pas de double source active |

Les composants UI ne doivent pas ouvrir de second chemin d’écriture lorsque le flag est actif. `todayRepository` reste le principal écart.
