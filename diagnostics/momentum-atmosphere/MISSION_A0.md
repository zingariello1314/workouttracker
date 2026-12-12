# MISSION A0 — Audit, recherche, art, laboratoire

**Statut :** en cours  
**Référentiels :** [`Momentum_Atmosphere_SPEC_V1.md`](./Momentum_Atmosphere_SPEC_V1.md) · [`PRODUIT_FINI.md`](./PRODUIT_FINI.md)  
**Interdit :** A1–A4 · commits Git sans autorisation · remplacer le lock actuel · toucher aux données sport

## Objectif

Préparer A1 et **démontrer la faisabilité** des briques centrales (média Windows, audio, graphismes, fonds existants), sans livrer le produit final.

Ordre : comprendre l’existant → résoudre les inconnues → socle artistique comparable à iBaila (ensuite, pas dans A0).

## Contraintes non négociables

- Pas d’achat iBaila / API payante obligatoire / dépendance distante pour le socle musical local  
- Pas de contournement Spotify, cookies illicites, code propriétaire iBaila  
- Préserver fonds Momentum, chargement, auth, navigation  
- Pas de modification des données sportives ni duplication des moteurs métier  
- Surface **expérimentale isolée et réversible**  
- Vérifier l’existant avant toute nouvelle abstraction  

## Livrables A0 (clôture)

Voir section 14 de la mission : rapport unique A–I + matrice traçabilité + verdict **GO / GO conditionnel / NO-GO**.

Conditions de clôture : audit réel · refs artistiques · sources GitHub inspectées · labo lançable · médias natifs testés **ou** blocages documentés · prototype graphique intégré · archi justifiée · Momentum préservé.

## Accès labo (quand disponible)

- URL : `http://127.0.0.1:3001/?atmosphereLab=1` (route expérimentale, n’écrase pas l’UI principale)  
- Alternative prévue : `npm run dev:atmosphere` → port 3002 si activé  

## Vidéos de référence (chemins locaux)

| Fichier | Rôle |
| ------- | ---- |
| `C:\Users\zinga\Videos\Enregistrements d'écran\Enregistrement de l'écran 2026-12-06 214244.mp4` | Momentum actuel |
| `C:\Users\zinga\Videos\Enregistrements d'écran\Enregistrement de l'écran 2026-12-06 214839.mp4` | Référence iBaila |

## Documents de travail A0

| Fichier | Contenu |
| ------- | ------- |
| `A0_EXISTING_ARCHITECTURE.md` | Cartographie lock / welcome / fonds / métier |
| `A0_ARTISTIC_STUDY.md` | Analyse iBaila + contraste Momentum |
| `A0_GITHUB_REGISTRY.md` | Dépôts, licences, décisions |
| `A0_LAB_NOTES.md` | Prototypes, URL, instructions |
| `A0_CLOSURE_REPORT.md` | Rapport de clôture (à remplir en fin de A0) |
