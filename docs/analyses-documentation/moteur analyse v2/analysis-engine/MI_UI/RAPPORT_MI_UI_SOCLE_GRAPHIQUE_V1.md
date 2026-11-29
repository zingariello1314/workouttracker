# Momentum Intelligence — Socle graphique post-TRINITY (MI-UI)

**Date :** 2026-11-29  
**Périmètre :** interfaces, navigation, design system local, états honnêtes  
**Hors périmètre :** moteur conversationnel (MA2+), actions programmes, mémoire réelle, voix opérationnelle

---

## 1. Décisions artistiques

| Choix | Décision |
| --- | --- |
| Palette | Piste A — Intelligence spectrale (graphite / argent bleuté / glacial). Vert émeraude exclu des composants MI. |
| Fond Momentum | Conservé (animation existante). Aucun second fond MI. |
| Conteneur | Interdit : modules posés directement sur le fond via `.mi-shell` / `.mi-module`. |
| Trinity visuelle | SVG procédural Spectre / Flux / Constellation (pas de WebGL). |
| Typo | Sans-serif lisible ; monospace réservé aux métriques techniques. |
| TRINITY didacticiel | Intact (overlay, audios, machine d’états, prefs). |

## 2. Architecture livrée

### Navigation native

- Onglet principal `intelligence` (déjà dans `Navigation.jsx` + `App.jsx`).
- Ajout dans `NavigationHeader` + `HOME_NAV_TAB_IDS` pour accès depuis la page d’accueil.
- Sept sous-espaces via `.mi-subnav` dans `IntelligenceShell` (cache `intelligence.activeSpace`).

### Espaces

| Espace | Fichier | Interactions locales |
| --- | --- | --- |
| Accueil | `spaces/AccueilSpace.jsx` | Compose → workspace (seed), liens dashboard |
| Tableau de bord | `spaces/DashboardSpace.jsx` | Cartographie sources SVG, états honnêtes |
| Espace de travail | `spaces/WorkspaceSpace.jsx` | Historique brouillons locaux, panneau, modes UI |
| Activité | `spaces/ActivitySpace.jsx` | Filtres, fil vide honnête |
| Mémoire | `spaces/MemorySpace.jsx` | 4 vues (cartes / chrono / profil / carte) |
| Laboratoire | `spaces/LabSpace.jsx` | Apparence (réglages live), voix/perso préparés |
| Système | `spaces/SystemSpace.jsx` | Vue d’ensemble, capacités, prefs TRINITY réutilisées |

### Design system

- `miTheme.js` — tokens, espaces, nœuds sources, matrice capacités  
- `mi.css` — scoped `.mi-shell`  
- Composants : `MiUnavailable`, `MiStatusPill`, `TrinitySpectre`, `MiSourceMap`  
- Prefs UI : `preferences/miUiPreferences.js`  
- Contrats : `contracts/miContracts.js`

## 3. Matrice de disponibilité technique

| Capacité | Phase | UI | Raccordement |
| --- | --- | --- | --- |
| Service Assistant HTTP | MA1 | État « non interrogé » / pastille pending | Non branché volontairement (pas de démarrage auto) |
| Conversation | MA2 | Compose, brouillons locaux, toolbar | Interface seule |
| Données Momentum | MA4 | Cartographie domaines `prepared` | Interface seule |
| Analytique conversationnelle | MA5 | Blocs unavailable | Interface seule |
| Voix / micro | MA6 | Boutons disabled + lab vocal préparé | Interface seule |
| Actions programmes | MA7 | Non lancé | Reporté |
| Mémoire | MA8 | Vues vides | Interface seule |
| Proactif / activité | MA9 | Fil vide | Interface seule |
| Didacticiel TRINITY | — | Overlay + Système › Paramètres | **Opérationnel** |

## 4. Ce qui fonctionne immédiatement

- Navigation 7 espaces + sous-nav Lab / Système  
- Accueil → ouverture workspace avec texte seedé (brouillon local)  
- Historique local (créer / renommer / supprimer / épingler)  
- Prévisualisation Spectre/Flux/Constellation + curseurs  
- Prefs UI persistées (vues mémoire, lab, métriques masquées, drafts)  
- Prefs TRINITY (activation, fréquence, audio, volume, replay) sans second store  
- Accès Intelligence depuis header d’accueil  

## 5. Préparé mais non raccordé

- Réponses Trinity, streaming, Markdown analytique  
- Panneau de travail riche (rapports, simulations, avant/après programme)  
- Mémoire / activité alimentées  
- Lab vocal A/B, personnalité appliquée au modèle  
- Diagnostics mesurés, journaux, exports JSON  

## 6. Reporté volontairement

Photos/vidéos/docs, marketplace profils, studio audio pro, bureaux virtuels, interventions spontanées, ambiance sonore permanente, moteur mémoire/analytique parallèle, installation auto de modèles, clonage vocal.

## 7. Fichiers créés / modifiés (principaux)

**Créés**

- `src/modules/intelligence/IntelligenceShell.jsx`
- `src/modules/intelligence/mi.css`, `miTheme.js`
- `src/modules/intelligence/contracts/miContracts.js`
- `src/modules/intelligence/preferences/miUiPreferences.js`
- `src/modules/intelligence/components/*`
- `src/modules/intelligence/spaces/*`

**Modifiés**

- `IntelligenceTab.jsx` — monte le shell après dismiss TRINITY  
- `App.jsx` — offset `intelligence: -440px` (lisibilité sous-nav)  
- `NavigationHeader.jsx` — onglet Intelligence  
- `homeAppearancePreference.js` — id/label Intelligence  

**Non touchés (TRINITY)**

- `trinity/*`, machine, audios, séquences, CSS immersif  

## 8. Validation navigateur

Captures : `diagnostics/mi-ui-screens/`

| Fichier | Contenu |
| --- | --- |
| `mi-01-accueil.png` | Composition 3 zones + sous-nav |
| `mi-02-dashboard.png` | Source map + états MA |
| `mi-03-workspace.png` | Historique + toolbar |
| `mi-04-activity.png` | Fil vide MA9 |
| `mi-05-memory.png` | Vues + catégories vides |
| `mi-06-lab.png` | Spectre + curseurs |
| `mi-07-system.png` | Paramètres TRINITY |
| `mi-07b-system-overview.png` | Métriques — (pas de zéros fictifs) |

Constat : sidebar Momentum + fond existant conservés ; pas de mega-conteneur ; pas de faux assistant.

## 9. Performances (observations)

| Condition | Observation |
| --- | --- |
| MI jamais ouvert | Chunk `IntelligenceTab` lazy (inchangé) |
| MI actif | Sous-espaces lazy ; Spectre SVG sans boucle RAF |
| Après fermeture | Pas de polling diagnostics ; prefs event-driven |

Mesures instrumentées avant/après non formalisées dans cette passe (pas d’outil perf dédié lancé). Limite ouverte : garder `-440px` sous surveillance si d’autres modules partagent le même shell visuel.

## 10. Dépendances

Aucune nouvelle dépendance npm. Pas de Three.js / WebGL pour Trinity.

## 11. Limites ouvertes

- `IntelligenceHome.jsx` devient obsolète (remplacé par le shell) — nettoyage possible après validation.  
- Sélecteur de modèle / panneau analytique = coquilles.  
- Pas de commit de clôture (validation artistique utilisateur requise).  

---

*Fin du rapport MI-UI v1.*
