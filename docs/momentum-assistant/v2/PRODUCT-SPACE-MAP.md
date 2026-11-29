# PRODUCT-SPACE-MAP — Sept espaces

Référence produit. **Interfaces définitives = MA3-B.** MA3-A prépare contrats et frontières.

| Espace | Mission | Ne doit pas |
|--------|---------|-------------|
| **Accueil** | Rencontre Trinity, démarrage conversation, reprise travail récent, disponibilité réelle, accès autres espaces | Devenir un dashboard technique |
| **Tableau de bord** | Synthèses intelligentes, découvertes, travaux récents, capacités honnêtes | Dupliquer le Dashboard sportif |
| **Espace de travail** | Conversation + analytique : historique repliable, conversation principale, panneau travail contextuel facultatif | Confondre historique chat et mémoire personnelle |
| **Activité** | Observations, découvertes, notifications autorisées | Laisser Trinity ouvrir une conversation seule |
| **Mémoire** | Cartes, chronologie, profil, cartographie (si relations fiables) | Inventer des relations |
| **Laboratoire** | Représentation, apparence, voix, personnalité, comparaisons — réglages **fonctionnels** | Exposer des toggles sans effet |
| **Système** | Activation, cycle de vie, modèles, capacités, ressources, journaux, confidentialité | Mélanger secrets dans les sync distantes sans décision |

## Points d’intégration Momentum (MA3-A)

| Point | Fichier / mécanisme | Action MA3-A |
|-------|---------------------|--------------|
| Onglet Intelligence | `App.jsx` → lazy `IntelligenceTab` | Préservé |
| Shell 7 espaces | `IntelligenceShell.jsx` | Préservé ; pas de DA imposée |
| Didacticiel TRINITY | `TrinityTutorial.jsx` | Indépendant, optionnel, non conditionnant le moteur |
| Client runtime | `runtime/assistantClient.js` | Nouveau, isolé |
| Préférences lifecycle | `runtime/lifecyclePreferences.js` | Locales, non sync cloud |
| Dev bridge | `runtime/Ma3aDevBridge.jsx` | DEV + flag localStorage uniquement |

Pas de second shell permanent. Fond / sidebar / navigation Momentum inchangés.
