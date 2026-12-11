# APE — Parcours navigateur profil isolé

## Prérequis

- Ne pas utiliser le profil réel utilisateur.
- `npm run dev` sur un port local.
- Profil Chrome isolé : `scripts/today/cdp-flight-collector.mjs` mode `isolated`, ou Playwright `userDataDir` dédié sous `diagnostics/ape-baseline/chrome-profile/`.

## Scénarios à rejouer (DOM + IndexedDB)

1. 4×5 → 5×5 confirmé → proposition → accept → Programme → reload → futures occurrences  
2. Édition → 4×6 lundi seul  
3. Deux occurrences  
4. Variante A/B  
5. Édition avant confirm  
6. Refus / report  
7. Essai ponctuel  
8. Lest occasionnel sans proposition  
9. Emprunt + provenance  
10. Proposition obsolète  
11. Persistance défaillante (devtools offline)  
12. Retour arrière = nouvelle révision  

Sélecteurs utiles : `[data-ape-panel]`, `[data-ape-accept]`, `[data-ape-diff]`, `[data-ape-program-entry]`.

## Blocage de cette session agent

Exécution automatisée non lancée : pas de serveur dev attesté + interdiction profil réel. Les chemins code et tests unitaires couvrent 1–2 et 5–7 en U/I.
