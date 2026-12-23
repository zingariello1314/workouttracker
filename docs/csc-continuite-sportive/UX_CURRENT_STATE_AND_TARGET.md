# UX_CURRENT_STATE_AND_TARGET — Calendrier, Récap, mobile

**Date :** 2026-12-23  
Aucune refonte. Propositions seulement.

---

## 1. Sport → Calendrier — existant

- Clic jour : détail, parfois panneau choix justifier / saisir (`shouldOpenWorkoutChoicePanel`).  
- Repos planifié sans séance : vue minimale.  
- Actions : `CalendarDayQuickActions` — justifier / modifier / saisir.  
- Modal : 5 motifs + note + suppression confirmée.  
- Stats mois par raison.  
- Marqueur 💤 pour justification repos.  
- Swap : `window.confirm` depuis Today, pas depuis une vue cycle.

**Fonctionnel :** saisie possible a posteriori.  
**Ergonomique :** un jour à la fois ; pas de période ; pas d’explication d’une déduction (il n’y a pas de déduction persistée).  
**Visuel :** planifié vs justifié distingués si pas d’activité ; surcharge limitée.  
**Informationnel :** l’utilisateur peut croire que le repos planifié est « enregistré » comme justification.

## 2. Aujourd’hui

`DayJustificationButton` seulement si jour sans activité. Un jour avec GTG/reps se justifie plutôt depuis le détail calendrier.

## 3. Sport → Récap

Vues : Snapshot, Analyse, Grades, Corps, Tendances, Séances (`recapViewConfig.js`).  
Snapshot : tuiles justifications.  
Analyse : P35/P7/coach, largement sans motifs calendrier.  
Pas de fiche d’épisode. Pas d’adhérence contextualisée. Pas de vue continuité.

## 4. Cible UX (proposition)

- Conserver la saisie rapide actuelle.  
- Détail facultatif : période, épisode, note.  
- Distinguer visuellement : réalisé, repos prévu, repos déplacé, repos déduit, contextualisé, ambigu, inconnu, futur — sans couleur seule.  
- Clic sur déduction : preuves, confirmer, corriger, laisser indéterminé.  
- Confirmation seulement après persist.  
- Pas de formulaire obligatoire chaque jour vide.  
- Intégrer l’historique d’épisodes dans le calendrier / Récap existants avant de créer un onglet.

## 5. Mobile

Desktop audité. `apps/mobile-web` : README séparé, sport calendar dans le MVP, **parité justifications non vérifiée**.  
`window.confirm` du swap : UX mobile dépendante du navigateur.  
Les données sources doivent rester l’agrégat commun.

## 6. Problèmes à ne pas « corriger » trop tôt

Ne pas masquer le repos planifié. Ne pas forcer une justification. Ne pas fusionner GTG et séance.
