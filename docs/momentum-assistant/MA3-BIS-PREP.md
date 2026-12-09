# MA3 bis — Préparation (contrats, non implémenté)

**Statut :** documentation uniquement. Aucune nouvelle base de données pendant la vérification MA3-C. Aucune ouverture de MA3 bis ici.

## 1. Identité durable du propriétaire

- Distinguer **identité propriétaire** (compte Momentum / subject durable) et **session temporaire** (sessionToken navigateur après appairage).
- `owner_key` reste le lien d’autorisation côté assistant ; ne pas l’affaiblir.
- Le jeton maître ne circule jamais dans le navigateur.

## 2. Session temporaire

| Aspect | Contrat prévu |
|--------|----------------|
| Création | Redeem code one-shot → sessionToken |
| Portée | Origin liée ; révocation unitaire |
| Expiration | TTL session (ex. 12 h) + révocation explicite |
| Reprise après redémarrage assistant | mémoire volatile aujourd’hui → MA3 bis : recharger conversations filtrées par owner |
| Reprise après redémarrage navigateur | sessionStorage perdu → re-appairage obligatoire |

## 3. Conversations et messages

| Entité | ID stable | Notes |
|---------|-----------|-------|
| Conversation | `conversationId` | propriété `owner_key` ; isolation inter-comptes |
| Message | `messageId` | rôles system/user/assistant ; statut complete/cancelled/error/streaming |
| Génération | `requestId` / `generationId` | une active ; cancel n’interrompt pas une génération ultérieure |
| Brouillon UI | `draftId` | localStorage scopé userId ; réconciliation future avec serveur |
| Travail | métadonnées locales | titre, updatedAt, analyseMode |

## 4. Réconciliation locale ↔ serveur

- Brouillons locaux peuvent précéder la création serveur (`remoteConversationId`).
- Réponses partielles / messages annulés : conserver le texte partiel + `status=cancelled` ; ne pas les présenter comme complets.
- Suppression : soft-delete côté serveur + purge brouillon local ; jamais d’accès croisé entre comptes.
- Identifiants stables pour permettre merge après offline.

## 5. Verrouillage Momentum

- Verrouillage de l’app : sessions assistant déjà ouvertes doivent être considérées **non utilisables** pour l’UI jusqu’à déverrouillage (pas de surface d’attaque depuis un écran verrouillé).
- Re-validation session / re-appairage selon politique MA3 bis.

## 6. Confidentialité avant MA4

- Persistance future = contenus potentiellement personnels **avant** accès bases sportives.
- Chiffrement au repos / isolation profil local = porte obligatoire avant MA4.
- Exports diagnostics : expurger tokens, codes d’appairage, textes conversationnels non autorisés (déjà vérifié côté bouton export quand exécuté).

## 7. Limites actuelles (MA3-C)

- Conversations serveur perdues au restart assistant.
- Brouillons UI non synchronisés serveur.
- `inferenceAbortProven: false` (fermeture transport ≠ abort runner GPU).
- Confidentialité locale renforcée non encore livrée.
