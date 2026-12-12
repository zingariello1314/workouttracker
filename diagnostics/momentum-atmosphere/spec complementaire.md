MOMENTUM ATMOSPHERE
Spécification fonctionnelle, artistique et technique complète
Version : 1.0 — 11 décembre 2026
Statut : référentiel de conception proposé, à confronter au dépôt réel avant implémentation
Périmètre : écran de verrouillage, initialisation, ambiance musicale, personnalisation, widgets et accès rapide de Momentum (application web locale sur ordinateur).
Référence artistique : iBaila (Yomilly), en particulier les deux vidéos de référence fournies par l'utilisateur : écran de Momentum actuel et démonstration iBaila du 6 décembre 2026.
Destinataires : utilisateur, agent de développement Cursor, futurs mainteneurs.
0. Lecture du document et décisions de départ
Ce document est le référentiel du chantier, pas une affirmation de l'état actuel du code. Les noms de services, types, routes, dimensions et budgets sont des propositions contractuelles ; Cursor doit les rapprocher des structures réellement présentes dans le dépôt. Les vidéos sont des références visuelles, non une documentation du fonctionnement interne d'iBaila. Son code propriétaire n'est pas disponible pour cette conception. Les constatations sur l'écran existant reprennent l'examen décrit précédemment dans la conversation ; le dépôt de Momentum n'a pas été inspecté pour cette spécification.

Priorité explicitement fixée par l'utilisateur : atteindre d'abord un socle musical et artistique comparable à iBaila, gratuitement, avant de chercher à le dépasser par les widgets Momentum. Ne pas confondre une liste de composants implémentés avec une expérience visuelle réussie.
0.1 Niveaux d'exigence
- MUST : exigence ferme, indispensable au périmètre de la livraison concernée.
- SHOULD : exigence recommandée, dérogation motivée et documentée.
- MAY : extension facultative, non bloquante pour les livraisons précédentes.
- Les extensions externes soumises à des droits ou à une disponibilité technique restent conditionnelles : leur absence ne doit jamais provoquer une simulation trompeuse de la fonctionnalité.
0.2 Contraintes non négociables
1. Préserver la bibliothèque actuelle de fonds fixes et animés, les paramètres et le comportement existants ; aucune suppression ni substitution forcée.
2. Donner à l'utilisateur la maîtrise du fond, des rotations, du comportement musical, des couleurs, de l'heure et des éléments visibles.
3. Ne pas imposer les palettes bleu-gris/vert ou d'autres palettes arbitraires proposées auparavant. La direction artistique doit être travaillée sur les vrais fonds.
4. Ne pas exiger l'achat d'iBaila, de service payant supplémentaire ou d'API payante pour le socle. Le coût éventuel de l'abonnement musical habituel est indépendant de Momentum.
5. Réutiliser les fonctionnalités et données existantes de Momentum ; aucune seconde base de séances, défis, GTG, XP ou analyses.
6. Préserver l'authentification, les données historiques, les règles métier et les acquis de performance.
7. Concevoir une vraie interface fonctionnelle, pas des maquettes statiques ou des boutons factices présentés comme opérationnels.
8. Ne pas réécrire les modules hors périmètre. Ne pas engager de migration destructive ni de commit Git sans instruction explicite.
9. L'écran est celui de Momentum, pas un remplacement du verrouillage de Windows, ni une application de fond d'écran système. Aucun chantier mobile n'est imposé ici.
0.3 Traçabilité des attentes
Attente	Couverture	Nature
Refonte de l'écran superposé aux fonds existants	§2–5, 14	Demande explicite
Initialisation et déverrouillage plus beaux et utiles	§2, 14	Demande explicite
Heure personnalisable, notamment ultra-haute façon Apple	§4	Demande explicite
Détection musicale Spotify et autres lecteurs	§6–9	Demande explicite
Ambiance liée à la musique, lecteur et effets inspirés d'iBaila	§5–10	Demande explicite
Fonds fixes/animés, un ou plusieurs, rotation choisie	§3	Demande explicite
Changer le fond seulement lorsque la musique joue, si choisi	§3, 10	Demande explicite
Calendrier 1/3 mois et visualisation de l'activité quotidienne	§12	Demande explicite
Séance du jour : coche, autofill, exception, enregistrer	§13	Demande explicite
Défis de tous types compatibles	§13	Demande explicite
Choisir les modules affichés, limiter la navigation profonde	§11–14	Demande explicite
Scènes, éditeur visuel, GTG, centre de contrôle, widgets supplémentaires	§11–14	Propositions développées dans les échanges
Socle équivalent à iBaila avant les widgets	§20	Priorité explicitement confirmée


1. Vision produit et expérience cible
Momentum Atmosphere (nom provisoire) est une surface personnelle pleine fenêtre, utilisable même lorsqu'on n'a pas besoin de naviguer dans l'application. Elle combine un écran d'accueil, une ambiance musicale, une horloge et des outils quotidiens. Elle peut rester ouverte pendant un entraînement, pendant une écoute musicale ou comme écran de veille visuel.

Cas d'usage cible : ouverture sur le fond choisi et l'heure ; lancement d'un morceau dans Spotify ; détection de la session native ; apparition du lecteur, adaptation visuelle selon les préférences et animation de la lumière ; consultation du calendrier et coche de la séance ; enregistrement dans les sources canoniques ; retour au fond habituel à l'arrêt de la musique ; accès à Momentum complet à tout moment. Un autre utilisateur peut ne choisir que l'heure et un fond fixe. Aucun mode musical ni widget n'est obligatoire.

Principe directeur : l'écran doit former une composition, et non une grille de cartes superposées à un papier peint. L'utilisateur doit pouvoir utiliser les fonctions essentielles en peu d'interactions, sans quitter sa scène.
2. États applicatifs et frontière de sécurité
Distinguer explicitement deux axes : (a) état de préparation des données et ressources, (b) état d'autorisation de la session. Une UI visuellement déverrouillée ne prouve pas une autorisation ; inversement une session autorisée peut rester sur l'écran Atmosphere.
État de présentation	Comportement
Initialisation	Fond disponible dès que possible, horloge indépendante, progression réelle et discrète ; les fonctions prêtes apparaissent progressivement si autorisées.
Atmosphere public/verrouillé	Seulement éléments expressément autorisés : fond, heure, éventuellement lecteur/metadata non sensibles si option et politique le permettent. Pas de données personnelles ni de mutation par défaut.
Atmosphere authentifié	Widgets autorisés, interactions rapides, accès à l'application complète.
Application principale	Navigation habituelle ; retour vers Atmosphere sans réinitialiser inutilement les vues.
Dégradé/erreur	Les composants indépendants restent utilisables ; erreur locale, réessai, aucun faux succès.


MUST auditer le verrouillage actuel : bouton de transition esthétique ou véritable authentification ? Reprendre la frontière existante, la rendre explicite, ne pas la fragiliser. Avant authentification, les routes protégées et les actions sensibles doivent rester inaccessibles même si l'UI est contournée. Ne pas précharger ni révéler les données sensibles à un utilisateur non autorisé. À l'expiration de la session, fermer les panneaux sensibles, annuler les requêtes devenues interdites, purger les caches de présentation concernés et appliquer les règles existantes de brouillon. Une réauthentification n'autorise pas rétroactivement une mutation refusée.

Le mode Atmosphere n'est pas en soi une protection des fichiers IndexedDB contre une personne disposant d'un accès au profil navigateur ou à la machine. Ne pas promettre un niveau de sécurité de verrouillage système.
3. Wallpaper Engine — fonds et règles de sélection
3.1 Catalogue de sources
Source	Exigence
Images fixes Momentum	MUST : conserver catalogue, fichiers, cadrages et préférences existants.
Fonds animés Momentum	MUST : conserver les formats et mécanismes existants ; auditer vidéo, animation CSS/Canvas et autres types réellement présents.
Imports locaux	SHOULD : fichiers image/vidéo sélectionnés par l'utilisateur, contrôles de taille/type, miniature, boucle, cadrage.
Pochette de lecture	MUST dans le socle si le fournisseur l'expose et que son usage est autorisé.
Ambiance générative	MUST : création locale depuis une palette autorisée ou choisie manuellement ; mouvement original, pas une prétendue vidéo officielle.
Association personnelle	SHOULD : associer un média local à un morceau, album ou artiste ; pas de correspondance ambiguë automatique.
Artwork animé / clip	MAY conditionnel : seulement sources/licences autorisées ; aucun accès privé, extraction illégitime ou téléchargement forcé.
Neutre	SHOULD : couleur, dégradé, grain subtil, fond de secours.


3.2 Fonds habituels et collections
L'utilisateur peut choisir un seul fond fixe ou animé, plusieurs fonds fixes, plusieurs fonds animés, ou une collection mixte. L'ajout d'une option musicale ne modifie pas cette préférence de base.

Modes : fixe, ordre manuel, rotation séquentielle, aléatoire (éviter la répétition immédiate si possible), à chaque ouverture, à intervalle réglable, éventuellement selon une scène ou une plage horaire. Prévoir sélection multiple, favoris, inclusion/exclusion d'une collection, réorganisation et prévisualisation. Intervalles proposés : 1, 5, 15, 30, 60 min ou durée personnalisée validée. Pour un média animé : boucle, changement immédiat ou en fin de boucle selon réglage, avec délai maximal si le média ne se termine pas. Le réglage « une seule image » ne doit jamais enclencher une rotation.

Propriétés par fond : identifiant stable, source, type réel, miniature, dimensions, durée si connue, statut de disponibilité, cadrage (contain/cover et point focal), éventuel masque de profondeur, palette, favoris, attribution/licence lorsque nécessaire. Ne pas dupliquer physiquement les mêmes assets entre collections.
3.3 Politique musicale indépendante
L'utilisateur doit pouvoir dissocier fond, lecteur, paroles, couleurs et effets lumineux. Il peut activer uniquement le lecteur et garder son fond habituel, ou changer le fond sans afficher le lecteur. Le fond musical ne s'applique que lorsque les conditions choisies sont satisfaites.
Déclencheur	Options
Pas de session / arrêt	Fond habituel (fixe ou rotation), retour avec délai configurable.
Lecture	Conserver le fond ; pochette ; ambiance générative ; clip/artwork autorisé ; association locale ; collection musicale dédiée.
Pause	Garder l'ambiance, figer les effets, ou revenir au fond habituel.
Changement de morceau	Résoudre la nouvelle source, puis transition si l'actif est prêt.
Source absente ou erreur	Chaîne de secours configurée, jamais écran noir par défaut.
Perte de la session / reconnexion	État explicite, temporisation courte configurable, retour normal si l'état n'est plus fiable.
Choix manuel	Priorité temporaire sur l'automatisme, jusqu'à reprise volontaire ou condition choisie.


Chaîne de secours suggérée : association locale autorisée → artwork/clip autorisé disponible → pochette disponible → fond génératif → fond Momentum habituel. Chaque étape est désactivable. Ne pas afficher un clip d'un morceau précédent sous les nouvelles métadonnées. Une ambiance neutre ou le fond de base est préférable à une association erronée.
3.4 Automate de sélection (proposition)
Entrées : scène active, verrouillage, préférences du fond de base, état de lecture, identité du morceau, sources disponibles, choix manuel, visibilité et budget graphique. Sortie : activeWallpaper, desiredWallpaper, reason, transitionState.

Ordre : sécurité/permissions → choix manuel → politique de scène → condition musicale → source disponible → secours normal. Les événements concurrents doivent être sérialisés par génération : après A→B→C, un chargement tardif de B ne peut jamais remplacer C. Annuler les requêtes obsolètes, conserver le fond actuel tant que son remplacement n'est pas prêt, et suspendre la rotation habituelle ou la reprendre selon une politique choisie. Prévoir un retour au dernier fond ou à la suite de la rotation, configurable.
3.5 Transitions et qualité des médias
Transitions proposées : fondu, fondu via couleur, déplacement/parallaxe léger, immédiat, désactivé. Ne jamais ralentir une action métier pour attendre un effet décoratif. Précharger au maximum les ressources nécessaires à la prochaine transition ; libérer vidéos, textures, URLs d'objets et callbacks obsolètes. Les vidéos de fond sont muettes par défaut : Spotify ou le lecteur sélectionné reste la source sonore. Respecter la lecture automatique du navigateur et les limitations de format ; fallback image si décodage impossible. Pas de promesse de lecture vidéo arbitraire depuis des plateformes protégées.
4. Clock Studio — horloges et typographie
Le style de référence est une horloge très haute, étroite, monumentale, proche de certaines compositions Apple et de la vidéo iBaila. L'heure n'est pas simplement un label fonctionnel : elle structure l'écran. Ne pas copier de police ou d'asset propriétaire.
4.1 Modèles
MUST pour le socle : ultra-condensée (hauteur et largeur indépendantes), minimaliste moderne, verticale/empilée. SHOULD : éditoriale sérif, analogique, flip clock. MAY : contour, chiffres originaux SVG, animation de bascule ou de défilement. Les modèles doivent être réellement distincts en composition, non un changement de police unique.
4.2 Paramètres
Police libre vérifiée, graisse, taille, largeur, hauteur, espacement, alignement, position relative, couleur manuelle/adaptée, transparence, ombre, dégradé ou contour, date (format/position/taille/visibilité), heure 12/24 h, secondes facultatives, animation du changement et option de profondeur. Proposer des presets cohérents ; éviter de demander vingt réglages avant d'obtenir un beau résultat. Permettre la réinitialisation d'un réglage ou du modèle entier.
4.3 Contrat temporel
Heure réelle locale du navigateur/système, format via Intl.DateTimeFormat ou mécanisme existant, mise à jour à la minute sans secondes ou à la seconde si activées. Corriger après veille, changement de fuseau, changement d'heure et reprise de visibilité ; éviter les incréments cumulés qui dérivent. Les dimensions ne doivent pas sauter selon les chiffres (chiffres tabulaires si adaptés ou glyphes aux métriques stables). L'horloge ne doit pas rerendre les données sportives.
4.4 Profondeur et composition
Proposition de calques : fond → horloge → premier plan détouré facultatif → widgets → commandes accessibles. Un masque ne doit jamais cacher des commandes, ni rendre l'heure illisible. Pour images fixes : masques manuels ou segmentation locale hors chemin critique, cache par asset/version. Pour fonds animés : masque préconstruit ou média à calques, sinon aucun détourage. Le détourage vidéo en temps réel est une extension facultative, pas une dépendance du socle.
5. Direction artistique et Motion Engine
5.1 Critères de qualité
- Le fond reste une composante majeure, pas une image assombrie jusqu'à devenir invisible. Les éléments flottants, sans cadre ou avec cadre discret, sont préférés aux cartes uniformes.
- Utiliser proportions, espace négatif, hiérarchie, profondeur, lumière et typographie pour organiser la scène. Éviter les colonnes symétriques systématiques, les dégradés décoratifs partout, les ombres épaisses, les néons génériques et le rendu « dashboard IA ».
- Les surfaces doivent s'adapter à des fonds très clairs et très sombres : voile localisé si nécessaire, contraste, contours fins, texte lisible sans modifier définitivement le fichier original.
- Concevoir au moins trois compositions cohérentes pour la recette initiale : musicale immersive, fond + horloge minimaliste, puis composition extensible avec emplacements périphériques pour les futurs widgets. Aucun thème coloré ne doit être considéré validé sans appréciation utilisateur.
- Les animations doivent avoir une intention : entrée/sortie, continuité de déplacement, mise en évidence de l'état. Pas de mouvement gratuit permanent des données.
5.2 Color Engine
Sources sélectionnables indépendamment : palette manuelle, fond fixe/animé, pochette autorisée, palette de scène, éventuellement image vidéo autorisée échantillonnée avec parcimonie. Extraire une palette réduite via quantification ; sélectionner les accents perceptuellement distincts plutôt que la seule couleur dominante. Convertir en espace perceptuel (OKLCH ou équivalent), contrôler saturation et luminosité, résoudre contraste texte/surface ; gérer images monochromes ou à faible information. Mettre en cache par identité du média et version du moteur. Pour une vidéo, échantillonnage borné, hystérésis et lissage ; aucun clignotement chromatique image par image. Si un usage de pochette n'est pas autorisé, employer une palette manuelle ou un fond local autorisé.

Tokens sémantiques proposés : background, ambient, surface, surfaceStrong, foreground, muted, accent, accentForeground, outline, edgeLight, shadow. Les couleurs métier (completed, planned, partial, rest, unknown, error) restent indépendantes, avec une légende et un codage non exclusivement chromatique. Prévoir contraste WCAG 2.2 AA comme objectif pour texte/commandes (4,5:1 texte ordinaire ; 3:1 grand texte et éléments non textuels concernés), mesurer sur fonds représentatifs et utiliser une surface locale si nécessaire.
5.3 Animation
Utiliser CSS transforms/opacité et Web Animations API par défaut ; Canvas 2D/WebGL pour les effets qui le justifient. Une bibliothèque additionnelle doit avoir une raison mesurée. Durées proposées : retour visuel immédiat ; micro-interactions 120–200 ms ; transition de scène 200–450 ms ; fondu de fond 400–900 ms, personnalisable. Ces durées sont des points de départ, pas des délais imposés. Respecter prefers-reduced-motion, réglage de réduction des mouvements, désactivation des lueurs pulsées et éviter les flashs rapides (notamment plus de trois flashs par seconde). Les animations ne bloquent pas les commandes ni l'authentification.
6. Media Bridge — intégration musicale locale
6.1 Périmètre et faisabilité
L'application existante est décrite comme React 18/Vite/Tailwind, backend FastAPI et persistance navigateur. Ne pas introduire Electron/Tauri juste pour ce besoin. Sur Windows, GlobalSystemMediaTransportControlsSessionManager (GSMTC) fournit l'accès aux sessions ayant intégré les contrôles multimédias système. PyWinRT permet l'appel Python. Le backend doit s'exécuter dans la session utilisateur Windows pertinente ; un serveur hébergé à distance, un conteneur ou WSL ne verra pas forcément ces sessions. Valider sur la machine cible.

Spotify Desktop, YouTube/YouTube Music dans un navigateur, Apple Music et autres lecteurs sont des cibles si ils exposent une session exploitable. Le titre, la pochette, la durée, la position et les commandes ne sont pas garantis pour chaque lecteur. Ne jamais inventer une métadonnée ou afficher une capacité non fournie. Une application sans session native est un cas dégradé normal.

MUST : le socle fonctionne sans compte développeur Spotify et sans API musicale payante ; la lecture continue d'être effectuée dans le lecteur habituel. L'interface n'est ni un service de streaming ni un outil de téléchargement musical. Ne pas contourner Premium, DRM, accès privés, politiques de plateforme ou droits d'auteur.
6.2 Architecture événementielle
Lecteurs Windows → GSMTC → adaptateur natif Python
                               ↓
                        Media Bridge local
                               ↓ événements + snapshot
                      Store multimédia React isolé
                        ↙          ↓           ↘
                    Player       Fonds      Couleurs/paroles
Utiliser les événements de session et de propriétés (sessions/current session, media properties, playback info, timeline) lorsque accessibles. Initialiser un snapshot complet ; resynchroniser après reconnexion ou veille ; interrogation bornée en fallback seulement. Les événements de changement de morceau portent une génération stable. Un abonnement doit être désinscrit à la destruction ; un démarrage répété ne crée pas plusieurs observateurs natifs.
6.3 Contrat de données indicatif
type PlaybackStatus = 'playing' | 'paused' | 'stopped' | 'changing' | 'unknown';
type MediaSnapshot = {
  revision: number;
  connection: 'ready' | 'disconnected' | 'unsupported' | 'error';
  sessionId: string | null; // opaque, valable pour la session locale
  sourceApp: string | null;
  track: {
    localKey: string; // identité de présentation, pas un ID Spotify inventé
    title: string | null;
    artist: string | null;
    album: string | null;
    artworkRef: string | null;
  } | null;
  playback: {
    status: PlaybackStatus;
    positionMs: number | null;
    durationMs: number | null;
    sampledAtMs: number | null;
    rate: number | null;
  };
  capabilities: {
    play: boolean; pause: boolean; next: boolean; previous: boolean;
    seek: boolean; volume: boolean; // volume n'est pas garanti par GSMTC
  };
};
Les valeurs absentes sont null, pas zéro. Une clé locale dérivée du titre/artiste/album est une correspondance potentielle, pas une identité universelle de catalogue. Les versions live/remix, homonymes et titres inconnus doivent rester distincts ou explicitement ambigus. La pochette est une référence à une ressource bornée et validée ; ne pas transporter des octets Base64 à chaque événement.
6.4 Sélection de session et contrôles
Proposer : session courante Windows, choix manuel d'une application/session, préférence mémorisée si encore disponible, fallback vers une autre session seulement selon règle déclarée. Ne pas changer de source sans avertissement lorsque l'utilisateur contrôle un lecteur précis. Si la session choisie disparaît, indiquer l'absence et désactiver les commandes concernées.

Commandes : play/pause, précédent/suivant, seek si supporté ; volume uniquement via un adaptateur local distinct et autorisé, sinon masquer. Ne pas prétendre contrôler shuffle/repeat/file d'attente si non exposés. Une commande doit cibler la session et la génération choisies ; retourner résultat réel de l'adaptateur, puis confirmer via événement ou resynchronisation. Échec, expiration et session disparue sont des résultats visibles. Ne pas relancer automatiquement une commande non idempotente (next, previous) en cas de réponse ambiguë.

Progression : calcul local interpolé à partir de position échantillonnée et état/rate, plafonné à la durée connue ; recaler sur événements/échantillons et changements de visibilité. Pause fige la position estimée. Si durée inconnue, pas de fausse barre de progression ni de seek.
6.5 Interface locale proposée
Adapter aux conventions de FastAPI existantes : GET /.../media/snapshot, GET /.../media/sessions, canal WebSocket ou SSE pour événements, POST /.../media/commands pour actions validées et GET /.../media/artwork/{opaqueId} pour ressources. Le choix de routes exactes revient à l'audit. Séparer événements de métadonnées (faible cadence) et caractéristiques audio (cadence élevée). Pas de création de serveur réseau supplémentaire exposé par défaut.
7. Media Player Studio et Cover Flow
MUST : lecteur flottant horizontal, titre/artiste, pochette si disponible, état réel, commandes autorisées et progression quand connue. SHOULD : format compact sans carte, format pochette dominante, format vertical et mode étendu avec paroles. MAY : platine/vinyle et lecteur circulaire. Les commandes et textes doivent rester accessibles au clavier, même en mode immersif. L'affichage du lecteur est indépendant de la sélection du fond.

Cover Flow : CSS perspective, rotateY, translateZ, échelle, déplacement continu, reflets discrets facultatifs, inertie et snap ; navigation clavier, molette/glisser, respect du mouvement réduit. Le contenu doit avoir une provenance : historique local d'écoute observé (opt-in), collection personnelle, ou catalogue/file d'attente uniquement via intégration autorisée. Un historique local n'est jamais présenté comme la file Spotify. Ne pas prétendre pouvoir jouer un album sélectionné si l'adaptateur ne fournit pas cette commande. Dans ce cas, navigation de consultation ou ouverture dans l'application source lorsque lien autorisé connu. Une seule pochette disponible reste un état valide.
8. Audio Engine et Edge Lighting
8.1 Acquisition et confidentialité
WASAPI loopback permet de lire le signal du périphérique de sortie Windows ; PyAudioWPatch est un candidat d'implémentation. Ce mode peut inclure jeux, appels ou notifications. Préférer une capture limitée au processus choisi lorsque supportée et testée (exemple Microsoft ApplicationLoopback : Windows 10 build 20348 ou ultérieur ; valider compatibilité exacte). La session GSMTC ne fournit pas nécessairement un PID fiable : ne pas inventer ce lien. Sinon, proposer explicitement une capture de sortie globale avec consentement ou des effets non réactifs. Aucun microphone nécessaire.

MUST : opt-in indépendant, indication claire de la portée de capture, arrêt lorsque l'effet est désactivé/masqué ou lors d'une révocation, aucun PCM enregistré sur disque, envoyé à un serveur ou conservé comme historique. Traiter les échantillons en mémoire et ne transmettre au frontend que des caractéristiques bornées. Si capture protégée/inaccessible, ne pas chercher à la contourner.
8.2 Traitement de signal proposé
1. Flux PCM au format supporté, conversion mono ou énergie stéréo, fenêtre Hann de 1024–2048 échantillons (à mesurer), FFT et énergie par bandes.
2. Agréger basses/médiums/aigus (bornes indicatives 20–250 Hz, 250–4000 Hz, 4000–16000 Hz), RMS et enveloppe des transitoires. Calculer une normalisation adaptative avec plancher de bruit.
3. Appliquer attaque/relâchement distincts, lissage et plafonnement ; éviter que la lumière sature avec le volume ou réagisse au silence.
4. Émettre des trames à cadence bornée (cible initiale 20–30 Hz), interpoler côté Canvas/WebGL au rythme du rendu. File « dernière trame gagne », pas d'accumulation.
5. Silence, arrêt de périphérique ou perte de signal : revenir graduellement au neutre ; ne pas annoncer un BPM ou beat exact si ce n'est pas démontré.
8.3 Styles graphiques
Socle : Ambient (halo diffus), Pulse (pulsations maîtrisées), Liquid/Wave (déformations et circulation). Extensions : Fire, Aurora, Spectrum, Neon, Minimal. Construire de véritables effets distincts, pas seulement des couleurs différentes d'une bordure uniforme. L'inspiration est la lumière qui semble interagir avec la scène, et non un contour RGB générique.

Réglages : côtés actifs, épaisseur, largeur du halo, opacité, luminosité, saturation, diffusion, vitesse, sensibilité, palette manuelle/adaptée, mode réactif/non réactif, pause à l'arrêt, profil de ressources et désactivation globale. Les effets ne doivent pas couvrir les zones de clic ni modifier les couleurs fonctionnelles. Limiter contrastes temporels et flashs ; proposer une alternative statique.
9. Lyrics Engine — paroles, disponibilité et synchronisation
Sources : fichiers LRC/texte locaux fournis par l'utilisateur et autorisés ; fournisseur externe facultatif tel que LRCLIB, après validation des droits, conditions, confidentialité et disponibilité. Gratuit ne signifie pas libre de droits. Ne jamais télécharger ou redistribuer des paroles ou contenus non autorisés, ne pas envoyer l'historique musical complet au fournisseur. Rechercher un morceau uniquement si l'utilisateur a activé cette intégration. Associer titre/artiste/album/durée avec règles d'ambiguïté ; si incertain, demander choix ou ne rien afficher. Échec externe ne bloque pas la scène.

Styles : phrase centrale monumentale, défilement vertical, présentation éditoriale, ligne discrète au-dessus du lecteur, karaoké mot à mot uniquement lorsque de vrais timings par mot existent. Les LRC ligne par ligne restent ligne par ligne ; texte non synchronisé est présenté comme tel. Ancrer les paroles à la position réelle estimée, corriger sur pause/reprise/seek et changement de morceau ; offset manuel facultatif. Vider les paroles obsolètes dès changement de génération, afficher un état absent sobre. Pas de transcriptions automatiques de flux protégés ni de reproduction des paroles pour des démonstrations non autorisées : utiliser un texte de test original.
10. Médias externes, égalité avec iBaila et limites
Trois niveaux doivent être indépendants :
Niveau	Fonctionnement	Conditions
Local	GSMTC, fonds existants et locaux, palettes, effets audio autorisés, fichiers LRC locaux, historique opt-in	Socle prioritaire ; hors services de lecture habituels, pas d'appel externe obligatoire
Enrichi	Recherche de paroles, artwork/clip autorisé, métadonnées supplémentaires	Opt-in par fournisseur, droits et disponibilité vérifiés, timeout et fallback
Étendu	Recherche catalogue, file d'attente réelle, actions avancées	API officiellement permise et conditions d'accès satisfaites, non requis


Le véritable clip de chaque chanson, les Spotify Canvas, les paroles synchronisées universelles et la recherche interservices ne sont pas garantis en local. Une animation originale construite à partir d'une palette autorisée n'est pas un clip officiel. Aucune API privée, extraction de cookies, contournement de DRM, récupération du binaire iBaila ou copie de ressources propriétaires. La politique développeur Spotify encadre notamment la synchronisation du contenu audio avec des médias visuels : ne pas supposer que le recours aux API Windows supprime les obligations des services et des titulaires de droits. Pour toute intégration Spotify Platform ou synchronisation audiovisuelle liée à des contenus protégés, vérifier les permissions et conditions avant activation ; utiliser des médias locaux autorisés et des effets non synchronisés si nécessaire.

Definition of Done musicale : équivalence recherchée sur la composition, l'horloge, le lecteur réellement contrôlable, le changement de fond conditionnel, la qualité des transitions, la palette et les effets autorisés. Cover Flow et présentation des paroles doivent avoir un chemin de démonstration réel (historique/collections, LRC de test). Les clips et enrichissements non disponibles doivent être identifiés comme limites et non dissimulés. Il ne faut pas appeler « parité complète » une version qui ne couvre que ce socle.
11. Scene Studio et Widget Engine
11.1 Scènes
Une scène est une configuration complète, non une nouvelle base de données. Elle définit le fond habituel et ses règles, les conditions musicales, l'horloge, les modules présents, leurs positions et styles, les animations, les couleurs et les préférences de performance. Plusieurs scènes peuvent coexister ; créer, dupliquer, renommer, modifier, réordonner, supprimer, restaurer un preset. La suppression d'une scène ne supprime pas ses fonds ni ses données métier. Une scène minimale par défaut est toujours disponible.

Presets proposés, modifiables : Ambient (fond/heure), Music (fond musical, lecteur, paroles, lumières et pochettes), Training (séance, défis, calendrier, GTG, musique compacte), Analytics (historique, statistiques, découvertes déjà calculées), Personnalisé. L'utilisateur n'est pas obligé d'adopter ces presets. Choix d'une scène de lancement, possibilité d'activation selon musique ou heure, et retour manuel. Une scène musicale automatique ne doit pas annuler un choix manuel en cours ; afficher la règle à l'origine d'un changement. Éviter les boucles entre règles de scène et de fond en centralisant leur résolution.
11.2 Éditeur visuel
Écran dédié accessible depuis Paramètres → Atmosphere / Écran de verrouillage (emplacement final à auditer). Composition suggérée sur ordinateur : bibliothèque des éléments à gauche, aperçu fidèle de la scène au centre, inspecteur de propriétés à droite, commande d'enregistrement et annulation. Permettre l'aperçu plein écran, la prévisualisation sur fonds clairs/sombres et dans les états lecture/pause/arrêt sans déclencher de vraie commande musicale ni enregistrer de réalisation sportive. Les données de démonstration sont clairement identifiées ; la prévisualisation réelle en lecture seule peut être proposée si autorisée.

Fonctions : glisser-déposer, redimensionnement, déplacement au clavier, grille magnétique facultative, guides d'alignement, ancrages, ordre de superposition (z-index borné), duplication, visibilité, verrouillage de position, annuler/rétablir, réinitialisation d'un élément, sauvegarde explicite, avertissement si modifications non sauvegardées. Séparer mode édition et utilisation pour ne pas déplacer un widget en cliquant sur une case à cocher. Stocker positions relatives et tailles logiques, contraintes min/max et ancrage ; adapter aux tailles de fenêtres et éviter que des commandes deviennent inaccessibles. Le glisser-déposer n'est jamais la seule méthode de configuration. Tester notamment 1280×720, 1920×1080 et fenêtre redimensionnée (résolutions de test proposées, pas une limitation).
11.3 Registre des widgets
Chaque type de widget déclare une identité stable, ses capacités et ses paramètres, les tailles compatibles, ses sélecteurs de données, ses opérations métier autorisées, les états vide/chargement/erreur, ses exigences d'autorisation et un profil de coût. Préférer une interface simple à une abstraction surdimensionnée. Les composants lourds sont chargés à la demande ; un widget masqué n'est pas monté ou est suspendu si sa conservation est nécessaire.

Propriétés communes : position, largeur/hauteur, échelle, bordure/absence de bordure, rayon, surface (aucune, unie, verre léger), opacité de surface distincte de celle du contenu, couleur, typographie, ordre de calque, densité, animation, interaction, visibilité permanente ou conditionnelle. Chaque widget expose seulement les réglages pertinents : période pour un calendrier, exercices pour un raccourci, défis choisis pour le widget Défis, etc. Les paramètres indisponibles ne sont pas décoratifs.

Modes : compact (consultation rapide), standard (actions courantes), étendu (détails et opérations nécessaires). Un widget peut s'agrandir temporairement en panneau, puis reprendre sa place. Pas de montage d'une page entière cachée derrière un widget. Plusieurs instances si pertinent (deux calendriers avec des périodes distinctes), avec les mêmes sources métier mais des réglages indépendants. Les opérations sensibles restent soumises à l'autorisation, quelle que soit la configuration de visibilité.
11.4 Configuration persistée (exemple conceptuel)
type AtmosphereConfig = {
  schemaVersion: number;
  activeSceneId: string;
  startupSceneId: string;
  scenes: SceneConfig[];
  collections: WallpaperCollection[];
  integrations: { localMedia: boolean; audioAnalysis: boolean;
    audioScope: 'process' | 'system' | 'off'; externalLyrics: boolean;
    externalArtwork: boolean; keepLocalListeningHistory: boolean };
  performanceMode: 'eco' | 'balanced' | 'quality' | 'auto';
};
type SceneConfig = {
  id: string; name: string;
  wallpaperPolicy: WallpaperPolicy;
  clock: ClockConfig;
  appearance: AppearanceConfig;
  motion: MotionConfig;
  media: MediaPresentationConfig;
  widgets: WidgetInstance[];
  triggers: SceneTrigger[];
};
type WidgetInstance = {
  id: string; type: string; enabled: boolean;
  bounds: { x: number; y: number; width: number; height: number };
  anchor: string; zIndex: number;
  variant: 'compact' | 'standard' | 'extended';
  appearance: WidgetAppearance;
  settings: Record<string, unknown>;
  visibility: VisibilityRule;
};
Les types non développés ici sont à définir dans le contrat réel, après audit. Valider chaque type de paramètres et chaque plage numérique ; ne pas interpréter un objet arbitraire comme du code. Prévoir versionnement, migration non destructive, valeurs par défaut pour champs nouveaux, sauvegarde atomique dans le stockage de configuration approprié, export/import de scènes sans données sportives ni secrets, gestion des références d'assets manquantes. La politique de sécurité reste imposée par les services métier, et non par le JSON importé.
12. Calendrier et historique sportif
12.1 Trois vues complémentaires
1. Heatmap : cases quotidiennes alignées selon les semaines réelles, avec dates, repères de mois et légende. Choix 1 mois, 3 mois, puis 6 mois/1 an/7 jours si utile. Intensité visuelle basée sur une métrique sélectionnée, non sur un score physiologique inventé.
2. Calendrier classique : reprendre la sémantique du calendrier Momentum (bandes, catégories, jours prévus/réalisés, statuts et couleurs). Un mois ou plusieurs calendriers côte à côte, navigation précédente/suivante et retour à aujourd'hui. Réutiliser le modèle/index canonique et les optimisations existantes.
3. Récap statistique : jours actifs, répétitions, séries, fréquence, autres indicateurs pertinents pour la période choisie, calculés selon les mêmes définitions que les modules sources.
Les périodes doivent avoir une sémantique explicite : mois civil ou fenêtre glissante de 30 jours, trois mois civils ou trois mois glissants. Ne pas traiter indistinctement trois mois comme 90 jours. Réutiliser les conventions temporelles canoniques lorsqu'elles existent ; indiquer la date de début/fin et respecter le fuseau local. Les jours futurs ne doivent pas apparaître comme des absences réalisées.
12.2 Métriques et intensité
Sélecteur : répétitions de renforcement selon périmètre canonique, séries documentées, exercices réalisés, activité, adhérence au programme démontrable, endurance (distance/durée selon unité), GTG distinct, difficulté/RPE seulement lorsque réellement disponible et correctement qualifié. Ne pas additionner des kilomètres, secondes et répétitions ni transformer les évaluations non-RPE en RPE. Un mode multi-activité peut représenter les catégories par bandes, mais ne doit pas inventer un score universel de charge. Le volume de répétitions n'est pas une mesure de l'intensité physiologique.

Échelle heatmap : légende avec valeurs/seuils et unité ; possibilité de normalisation sur la période ou échelle stable pour comparaison (proposition), signaler le choix. Les données inconnues sont distinctes de zéro ; repos planifié, aucune réalisation enregistrée, réalisation partielle et futur sont représentés sans interprétation abusive. Préserver les données historiques orphelines selon les règles actuelles, y compris leur contribution aux totaux autorisés ; ne pas leur attribuer un groupe musculaire ou un mouvement sans identité prouvée. Le GTG n'est pas fusionné arbitrairement avec le classique. Les plans historiques non démontrables ne sont pas reconstruits depuis le programme actuel.
12.3 Interactions
Survol ou focus : date et indicateurs accessibles. Clic/entrée : panneau de détail de la journée, exercices réels, activités, réalisation et preuve du prévu si disponible, navigation vers la page complète facultative. Le panneau ne doit pas quitter Atmosphere ni charger une analyse de toutes les périodes. Après une séance enregistrée, mettre à jour le jour concerné et les agrégats invalidés, sans recalcul global pour chaque coche. Afficher les brouillons seulement si identifiés comme tels ; ne pas faire passer des propositions d'autofill pour de l'historique sauvegardé.
13. Widgets métier : Aujourd'hui, Défis, GTG et extensions
13.1 Séance du jour — parcours minimal complet
MUST : programme du jour réel, alternances et exceptions existantes ; liste des exercices prévus/exceptionnels, statut, séries/reps/charges pertinentes ; coche et décoche instantanées ; autofill reproduisant la logique existante ; modification de la proposition avant enregistrement ; ajout exceptionnel depuis la banque réelle ; enregistrement partiel ou complet selon le contrat actuel ; confirmation fiable et reprise de brouillon. Une journée de repos prévue ou une absence de programme est traitée explicitement, sans inventer une séance ; ajout exceptionnel autorisé selon les règles actuelles.

L'interface compacte montre le strict nécessaire, avec dépliage par exercice. Le détail permet notamment les séries inégales, répétitions différentes, charges et mode par bras/total, exercices chronométrés/isométriques et autres formes supportées. Une action proposée mais indisponible dans le moteur canonique ne doit pas être inventée dans le widget. Ne pas transformer une prescription ou un historique probable en réalisé. Un autofill préremplit ; il ne valide pas automatiquement les données. Ne pas écraser une saisie manuelle existante lors d'une nouvelle coche. Conserver les identifiants d'exercice et de variantes, le jour de référence, les unités et les valeurs non renseignées.

Cas critiques : coche/décoche rapide, double clic sur Enregistrer, changement de date à minuit pendant une séance, navigation entre widget et Aujourd'hui, ajout puis retrait d'un exceptionnel, séries modifiées, charge absente vs zéro explicite, annulation et échec de sauvegarde, actualisation/rechargement, deux vues ouvertes sur la même journée, changement de programme pendant un brouillon. Afficher clairement la date du brouillon ; ne pas le basculer silencieusement vers le lendemain. Appliquer le mécanisme de concurrence et la règle de réconciliation du module existant ou l'étendre minimalement après audit.
13.2 Enregistrement, cohérence et XP
Le widget appelle les mêmes opérations métier que Sport → Aujourd'hui. Si ces opérations sont trop couplées à la vue, extraire une frontière commune à comportement équivalent, avec tests avant/après, plutôt que réécrire les règles. Préserver les snapshots et révisions du programme, exceptions quotidiennes, séries enregistrées et provenance, identités, historiques, effets sur les défis, XP et invalidations analytiques. Ne pas écrire directement dans des tables privées à partir d'un composant d'interface.
- Réaction visuelle immédiate à une coche ; brouillon partagé/cohérent avec Aujourd'hui selon son contrat.
- Distinguer visuellement modifié, enregistrement, enregistré, échec. Ne déclarer le succès qu'après confirmation de la persistance requise.
- Single-flight ou mécanisme d'idempotence de sauvegarde selon architecture ; un double clic ou retry ne doit pas doubler une réalisation ou l'XP.
- En cas d'échec, conserver le brouillon, afficher l'erreur et permettre une nouvelle tentative sûre. Ne jamais prétendre qu'une transaction cross-store est atomique si elle ne l'est pas ; documenter la réconciliation existante et les cas de persistance partielle.
- Après enregistrement, notifier les consommateurs via les mécanismes d'invalidation existants ; le calendrier, les statistiques et les défis s'actualisent sans double cascade. Les calculs lourds restent en dehors du chemin critique de la coche.
13.3 Défis — tous les types compatibles
Inventorier le catalogue réel de défis et ses règles de calcul, de validation, de progression et de récompense. L'utilisateur peut choisir un ou plusieurs défis, afficher les actifs, masquer les terminés, réordonner, ouvrir leur détail ou consulter l'historique selon les capacités du module. Chaque défi utilise la bonne interaction : case à cocher, compteur, quantité cumulée, durée, distance, autre unité ou progression automatique.

Un défi calculé automatiquement depuis les séances ne demande pas une seconde saisie des mêmes répétitions. Un défi manuel conserve sa commande canonique et ses contraintes. Ne pas afficher un bouton + générique sur un défi non modifiable manuellement. Préserver unités, dates, seuils et attribution XP/récompenses existantes. Pour chaque type non supporté en action rapide, fournir un résumé fiable et, si possible, un lien vers la vue complète ; déclarer cette limite. L'objectif est la couverture de tous les types, non la création d'un type artificiel unique.
13.4 GTG
Widget indépendant du renforcement classique. Afficher les exercices, passages prévus/réalisés, répétitions, objectifs et prochaine plage horaire si démontrable. Les créneaux prévus ne constituent pas une preuve d'heure de réalisation, et le nombre de fenêtres n'est pas le nombre de répétitions. Reprendre validation, corrections, enregistrement et règles historiques du vrai GTG. Le widget n'attribue pas une absence à un créneau sans preuve de planification. Préserver l'isolement métier et les règles de double comptage.
13.5 Catalogue extensible (extensions, sans obligation de livraison initiale)
Widget	Capacités proposées
Chronomètre	Démarrer/pause/reprendre/réinitialiser ; horloge monotone pour durée, restauration explicitement définie.
Repos	Minuteur, répétition, signal facultatif autorisé, pas de permission système imposée.
Programme	Aperçu des prochains jours selon le programme actuel, présenté comme prévu et non réalisé.
Dernière séance	Résumé et détails des dernières réalisations.
Historique d'exercice	Mouvement canonique sélectionné, trajectoire et dernières performances.
Records	Records personnels selon définition existante, dates et unités.
XP et grades	Niveau, progression, jalons ; lecture depuis source QuietQuest/XP existante à confirmer.
Récapitulatif	Sélecteur de période et métriques canoniques.
BodyMap compacte	Exposition musculaire documentée, pas de modèle de charge inventé.
Découverte analytique	Carte publiée valide et déjà disponible, période et fraîcheur ; ouvrir l'analyse complète.
Endurance	Distances, durées et dernières activités Garmin/manuelles selon périmètres autorisés.
Sommeil	Dernière nuit et tendances disponibles, données manquantes explicites.
Nutrition / mensurations	Uniquement si sources et modules existants ; ne pas créer un nouveau suivi par opportunisme.
Notes	Action d'ajout vers un service de notes existant, ou extension séparée si absent.
Objectifs	Échéance, progression et action autorisée.
Citations	Bibliothèque choisie, contenu autorisé, possibilité de masquer.
Trinity / Momentum Intelligence	Accès au service existant si disponible, pas d'inférence lancée en arrière-plan sans nécessité.
Raccourcis	Navigation directe vers les vues autorisées et maintien du contexte.


Le registre est extensible à tout Momentum, mais une fonctionnalité inexistante n'est pas créée silencieusement pour remplir le catalogue. Le calendrier, Aujourd'hui et Défis sont les trois priorités explicites ; GTG est le complément naturel proposé.
14. Chargement, déverrouillage et centre de contrôle
14.1 Refonte visuelle du démarrage
Conserver les étapes techniques réelles (session, profil, avatar, fonds d'accueil dans la vidéo) et vérifier leurs dépendances. Ne pas supprimer un garde-fou ni simuler une progression. Remplacer le panneau technique central et son gros bouton cyan par une composition cohérente avec l'horloge, le fond et l'identité Momentum. Une information de préparation discrète apparaît lorsque nécessaire ; le détail technique reste accessible sur demande, avec états d'erreur, cause exploitable et réessai. Si le progrès n'est pas quantifiable, animation indéterminée plutôt qu'un pourcentage fictif. Pas de durée minimale artificielle.

Séquence proposée : apparition du fond et de l'identité → initialisation avec horloge et indication de progression → apparition indépendante des éléments autorisés prêts → commande discrète « Entrer dans Momentum » si l'utilisateur doit effectuer cette transition. En cas d'authentification requise, présenter la vraie action d'authentification et non une fausse commande d'accès. Une fois la préparation terminée, l'utilisateur peut rester dans Atmosphere ; pas d'encart permanent « Déverrouillé » qui encombre l'espace. Prévoir fallback fond fixe sur erreur vidéo ou GPU et accès à l'application même si le service musical est absent.
14.2 Accès transversal
Proposition : commande visible dans l'application principale et raccourci clavier configurable (sans conflit avec les raccourcis existants ni capture lorsque l'utilisateur saisit du texte). Atmosphere peut se présenter en plein écran interne ou en superposition temporaire. Fermer via Échap/bouton accessible ; restituer focus, onglet, sous-onglet, période analytique, filtres, panneaux et scroll. Ne pas réinitialiser une vue coûteuse pour l'ouverture de l'espace rapide. Les nouvelles données sauvegardées restent soumises aux invalidations légitimes ; préserver le contexte ne signifie pas figer des données périmées.
15. Architecture applicative et frontières de responsabilité
15.1 Topologie proposée
Momentum shell (auth, démarrage, routes)
  ├─ Atmosphere Core / scene runtime
  │   ├─ Wallpaper Engine + catalogue existant
  │   ├─ Clock Studio (horloge isolée)
  │   ├─ Media store + Media Player Studio / Cover Flow
  │   ├─ Color Engine + Motion / Edge Lighting renderer
  │   ├─ Lyrics adapter (facultatif)
  │   ├─ Widget registry / view instances
  │   └─ Scene Studio / configuration
  └─ Application principale et modules existants
              ↕ mêmes services / sources / événements métier
      Sport, Programme, Calendrier, Défis, GTG, XP, Récap/Analyse
              ↕ stores canoniques existants (navigateur)

Backend FastAPI local, dans la session Windows pertinente
  ├─ Media adapter (PyWinRT/GSMTC)
  ├─ Audio adapter (WASAPI, opt-in, caractéristiques uniquement)
  └─ Fournisseurs externes optionnels (si autorisés)
Ces frontières ne sont pas une obligation de créer un fichier ou une classe pour chaque nom. L'audit peut simplifier le découpage. Réutiliser les composants de fond, design system, utilitaires, hooks et services existants. Éviter les imports circulaires et les composants géants. Ne pas faire dépendre la logique métier sportive du runtime Atmosphere ; celui-ci consomme les interfaces et événements canoniques, pas l'inverse.
15.2 Persistance et souveraineté
Les bases déjà existantes (notamment WorkoutTrackerDB, WorkoutTrackerContextDB, GarminDataDB, QuietQuestDB selon contexte projet) ne sont pas modifiées structurellement sans nécessité démontrée et plan de migration explicite. Le navigateur demeure la source de lecture/écriture des données métier existantes selon son architecture actuelle ; le Media Bridge ne devient pas un lecteur générique d'IndexedDB, ni une seconde source de vérité. Les paramètres Atmosphere et le cache multimédia sont séparés logiquement des données de sport. Les caches sont reconstructibles et bornés ; un cache de présentation n'est jamais la vérité d'une séance ou d'un défi.

Les scènes ont une version de schéma ; tester migration depuis paramètres anciens, fichier invalide, asset supprimé, type de widget inconnu et restauration. Conserver la possibilité de revenir à l'écran historique via feature flag ou configuration réversible pendant le déploiement. La désactivation d'Atmosphere ne supprime ni fond, ni préférence existante, ni séance. Aucune sauvegarde réelle sportive pendant les tests automatisés : fixtures, profils isolés et copies de sauvegarde en lecture seule.
15.3 Bibliothèques envisagées
React/Tailwind existants ; CSS et Web Animations pour transitions ; Canvas/WebGL pour effets ; HTML5 vidéo ; CSS 3D pour Cover Flow ; PyWinRT pour GSMTC ; WASAPI/PyAudioWPatch ou adaptateur natif limité pour signal audio ; FastAPI et WebSocket/SSE local ; Canvas et algorithme de palette ; dnd-kit ou mécanisme de drag existant ; Playwright ; segmentation locale facultative (masques pré-calculés). Aucun moteur IA ou entraînement de modèle nécessaire au socle musical. Ne pas introduire Three.js, moteur de shaders complet ou librairie lourde si CSS/Canvas suffisent. Pour chaque dépendance : besoin, alternative, licence, taille, coût d'exécution, maintenance, version verrouillée et stratégie de désinstallation.
16. Sécurité, confidentialité et résilience
- Backend musical accessible uniquement selon le périmètre local attendu ; ne pas exposer une route de commande sur le LAN par défaut. Auditer binding, CORS, validation stricte Origin WebSocket, authentification existante, politique CSRF pour mutations et protections contre accès depuis une page web tierce. CORS seul n'est pas une authentification. Appliquer liste d'origines explicite, limites de débit et de taille, contrôle de session et schémas de commandes. Ne jamais utiliser un jeton secret placé en URL ou journaliser des secrets.
- Pas d'exécution de commandes système arbitraires, de chemins libres ou d'URL arbitraires depuis l'UI. Whitelist des opérations media ; référence opaque des assets ; protection contre path traversal, SSRF, fichiers non autorisés et métadonnées malformées. Ne pas interpréter HTML des paroles ou métadonnées ; les afficher comme texte. Un shader/fond HTML externe arbitraire n'est pas exécuté dans le contexte privilégié de Momentum.
- Les médias importés sont validés, limités en taille et formats ; isolation/sandbox pour types actifs s'ils existent déjà. Ne pas ajouter de permissions d'exécution de scripts non nécessaires. CSP compatible avec les fonctionnalités réellement requises ; pas d'assouplissement global pour résoudre un problème local.
- Le média et la capture audio sont indépendamment opt-in ; choix local/externe explicite, historique d'écoute désactivable, effaçable, durée de conservation bornée. Aucun enregistrement audio ou transfert de signal brut. Les services externes ne reçoivent que les données strictement nécessaires et autorisées (pas de données sportives). Cache avec purge et politique de conservation compatible avec les conditions des sources.
- Pannes : backend absent, Windows non compatible, lecteur fermé, droits insuffisants, aucune pochette, timeout réseau, perte de WebGL, erreur vidéo, changement d'appareil audio et reconnexion. Aucun de ces cas ne doit empêcher l'accès normal à Momentum. Reconnexion à cadence bornée avec backoff ; pas de boucle de requêtes.
- Les exports de diagnostic sont expurgés de secrets, tokens, données personnelles et historique d'écoute réel non nécessaire ; les traces de test utilisent des identifiants fictifs. L'utilisateur effectue lui-même les exports réels nécessaires, via un outil de diagnostic prévu si besoin ; Cursor ne doit pas écrire sur son compte pour créer une preuve.
17. Performance et accessibilité
17.1 Isolation des cadences
Flux	Cadence / déclencheur
Horloge	Minute ou seconde ; composant isolé.
Métadonnées média	Événements réels, snapshot à la reconnexion.
Timeline	Interpolation locale, correction périodique ; pas de mutation globale React à chaque frame.
Caractéristiques audio	20–30 Hz proposés, file bornée dernière valeur.
Rendu lumineux	requestAnimationFrame, 60 FPS cible équilibrée, arrêt si masqué.
Palette	Changement d'asset et échantillonnage vidéo borné uniquement.
Calendrier	Changement période/données pertinentes ; index/cache existant.
Aujourd'hui, défis, GTG	Événements métier pertinents ; pas de montage de pages complètes.
Analyses	Invalidations canoniques, résultats valides en cache ; pas de recalcul sur mouvement, musique ou ouverture seule.


Aucun tick audio ou horloge ne doit relancer les sélecteurs sportifs ni changer les références de données du calendrier. Utiliser stores/abonnements granulaires, composants isolés, memo si mesuré, buffers/refs pour rendu graphique et workers si justifiés. Interrompre les effets et traitements inutiles sur visibilitychange, démontage ou économie d'énergie ; arrêter pistes/captures, timers, subscriptions, URLs d'objets, textures, requêtes obsolètes. Les widgets analytiques utilisent des bundles valides avec période/version vérifiées ; absence de cache n'est pas motif pour lancer au démarrage une cascade de calculs toutes périodes.
17.2 Profils
Économie : fond statique ou vidéo allégée, pas d'effet coûteux, cadence limitée. Équilibré : vidéo/effets raisonnables et qualité visuelle de référence. Qualité : effets avancés autorisés. Automatique : baisse progressive de qualité si temps de frame, mémoire ou visibilité l'exigent ; ne change pas arbitrairement de scène ou de données. Aucun profil ne peut désactiver une garantie métier. Tenir compte de l'utilisation concurrente de Momentum Intelligence et de la configuration de l'utilisateur (RTX 4060 Laptop, 32 Go RAM), sans supposer que le GPU est disponible ni imposer d'utilisation GPU.
17.3 Cibles de validation proposées, à mesurer
Mesure	Cible initiale
Réaction visuelle à coche/commande locale	≤100 ms en usage normal, p95 sur scénario reproductible.
Ouverture widget déjà chargé	≤150 ms, p95.
Changement période calendrier en cache valide	≤200 ms, p95.
Enregistrement courant jusqu'à confirmation	≤1 s si le stockage et le contrat le permettent ; mesurer latence réelle et traiter tout dépassement.
Animation équilibrée	60 FPS cible (budget 16,7 ms/frame), rapport médiane/p95 frame time et frames perdues.
Long tasks du thread principal	Aucune nouvelle longue tâche significative liée aux effets ; viser zéro >50 ms en régime stable, investiguer toute >100 ms.
Recalcul analytique causé par musique/horloge/fond seuls	0.
Démarrage / Today / sauvegarde existants	Pas de régression mesurable au-delà de la variabilité de référence ; comparer mêmes données et même environnement.
Fuite mémoire	Pas de croissance monotone inexpliquée après cycles de scènes, morceaux et widgets ; mesurer un test prolongé.


Mesurer avant/après, cache froid/chaud, avec/sans vidéo, capture audio, widgets, fenêtre masquée, service absent et charge concurrente. Utiliser DevTools/CDP, PerformanceObserver, React Profiler si utile, traces navigateur et mesures OS CPU/GPU/mémoire/VRAM. Documenter version, machine, profil énergie, source musicale et durée. Une moyenne FPS seule n'est pas une preuve d'absence de gels. Les cibles sont proposées et ne sont pas des performances mesurées. Aucun budget CPU/GPU chiffré arbitraire ne doit être annoncé comme garanti avant le baseline.
17.4 Accessibilité
Navigation clavier, focus visible et restauré, boutons de commande identifiés, contrastes, légende et états non exclusivement colorés, taille et zone de clic suffisantes, réduction des animations, effets réactifs désactivables, texte zoomable, panneaux correctement gérés (focus/Échap). Les lecteurs d'écran ne doivent pas recevoir une annonce chaque seconde ou chaque frame ; seules les informations significatives sont annoncées. L'utilisateur doit pouvoir utiliser les widgets et l'éditeur sans souris.
18. Références techniques et stratégie de réutilisation
18.1 Sources primaires revérifiées le 11 décembre 2026
Source	Apport / contrainte
Microsoft — GSMTC Session Manager	Accès aux sessions ayant intégré les contrôles multimédias système.
Microsoft — GSMTC Session	Propriétés, timeline, état, commandes et événements de session.
PyWinRT	Projection Python des API WinRT ; licence MIT indiquée par le dépôt.
Microsoft — WASAPI loopback	Capture du signal de sortie en mode partagé.
Microsoft — ApplicationLoopback sample	Exemple de capture ciblée sur un processus ; exige Windows build 20348 ou plus récent selon le README.
Spotify Developer Policy	Restrictions d'usage et de synchronisation audiovisuelle ; à relire avant toute intégration Spotify.
Spotify — Web Playback SDK	Alternative officielle soumise à conditions, pas nécessaire au socle Windows.


18.2 Dépôts candidats issus des recherches précédentes
Ces liens sont des pistes d'audit, non des dépendances validées. Ils n'ont pas tous été réinspectés à la révision actuelle ; vérifier existence, état, licence, code effectif et pertinence avant toute adoption.
Projet	Sujet à examiner	Usage envisagé
iBaila — Yomilly	Composition, animations, lecteur, lueurs, horloge et présentation musicale	Référence visuelle/produit ; pas de code public officiel identifié, pas de copie des assets.
Lively Wallpaper	Fonds vidéo/HTML, interactions, cycle de vie, économie de ressources	Référence architecturale ; GPL-3.0 annoncée précédemment, à confirmer au commit choisi.
Cadence	Paroles, transitions, visualisation musicale, profondeur	Référence graphique et technique à inspecter.
Glass Media Player	Overlay musical, pochettes, profondeur et intégrations	Référence de composition et d'adaptateurs.
Walumina	Musique système, pochettes et palettes	Référence de chaîne événementielle.
Wynil	Scène vinyle, transitions et parallaxe	Inspiration visuelle.
Windows Media Sessions	Observation et contrôle des sessions	Étude d'un wrapper ; préférer API native si plus simple.
Py Now Playing	Adaptateur Python de lecture	Comparer au prototype PyWinRT direct.
PyAudioWPatch	WASAPI loopback dans Python	Candidat de capture globale opt-in.
ProcessAudioCapture	Capture audio par processus	Candidat à comparer à l'exemple Microsoft.
LRCLIB	API de paroles et LRC	Enrichissement optionnel, vérifier droits et disponibilité.
Lirica	Compositions musicales	Référence à inspecter.
VIVIMUSIC_WEB	Présentation des médias musicaux animés	Inspiration uniquement ; ne pas adopter de mécanismes d'accès non autorisés.
CanvasSync	Fonds musicaux animés	Étude des limites ; aucun accès privé ou contournement à intégrer.
dnd-kit	Interaction drag/drop accessible	Candidat pour Scene Studio.
Google Fonts — Oswald	Typographie condensée	Tester la forme des chiffres, vérifier OFL et notices ; comparer Barlow Condensed et glyphes originaux.


18.3 Méthode de recherche et de réutilisation
Pour chaque dépôt retenu, consigner URL, commit/release, licence exacte, fichiers étudiés, mécanismes pertinents, contraintes d'environnement, dépendances, limites et décision : réutiliser, adapter, réimplémenter de manière originale, ou écarter. Examiner les fichiers effectifs, pas uniquement le README. Distinguer une licence du code des droits sur les polices, visuels, chansons, vidéos, paroles et autres ressources. Conserver les notices et respecter les obligations de licence lors de toute réutilisation/redistribution. Ne pas importer du GPL par inadvertance dans un ensemble dont le modèle de distribution n'a pas été décidé. Aucun clone intégral ni dépendance massive introduite sans justification. Les extraits et idées observés dans des projets ne constituent pas une autorisation de copier du code non licencié.
19. Recette et preuves attendues
19.1 Recette artistique
La référence n'est pas le nombre de widgets ou la présence d'une barre de lecture. Il faut apprécier la composition pleine fenêtre et la continuité de mouvement. Produire au minimum des captures comparables (même résolution, fond et état, si possible) et des vidéos courtes de la version actuelle et du prototype, sans contenu musical protégé dans les livrables non autorisés. Tester un fond sombre, clair, coloré, monochrome, architectural, paysage, fond animé et ambiance musicale. Évaluer :
- Proportions et dessin des chiffres, hiérarchie et équilibre, marges et espace négatif, degré de préservation du fond.
- Qualité des surfaces, absence de cadres superflus, cohérence des couleurs et contraste réel des textes.
- Forme, épaisseur, diffusion et fluidité des bordures lumineuses ; relation au signal si activée ; absence de clignotements gênants.
- Mouvement des pochettes, perspective, inertie, qualité des transitions, stabilité pendant l'interaction.
- Entrées/sorties du lecteur, changement de titre, arrêt/pause/reprise, changement rapide de morceau, retour au fond normal.
- Qualité du chargement et du déverrouillage, absence de panneau technique envahissant, absence de délai ajouté.
- Confort d'utilisation en présence d'un ou plusieurs widgets, distinction visuelle consultation/édition, lisibilité de l'information.
Avant le passage aux widgets métier, l'utilisateur doit pouvoir examiner la scène musicale en fonctionnement réel. Un prototype avec données fictives peut être utile pour itérer sur la forme, mais ne valide pas le lecteur réel. Les captures ne valident pas à elles seules la qualité des animations ; fournir une vidéo ou preuve de comportement.
19.2 Matrice de tests minimale
ID	Cas à vérifier	Résultat requis
M01	Spotify Desktop actif, lecture puis pause	Session détectée si exposée, métadonnées/état cohérents, timeline figée en pause.
M02	YouTube/YouTube Music dans un navigateur et autre lecteur disponible	Détection vérifiée sur chaque source réellement testée ; limitations déclarées.
M03	Précédent/suivant/play/pause/seek	Commande cible correcte, confirmation, contrôle indisponible masqué.
M04	Plusieurs sessions, sélection manuelle, disparition	Pas de commande sur le mauvais lecteur ; fallback explicite.
M05	Changements rapides A→B→C, artwork B arrive tard	Aucun résultat obsolète affiché sur C.
M06	Backend absent, fermeture, veille/reconnexion	Dégradation gracieuse et snapshot cohérent au retour.
A01	Signal audio synthétique original basses/médiums/aigus	Bandes plausibles, réactivité observable, lissage correct.
A02	Silence, notifications, changement de périphérique	Retour neutre, portée de capture claire, pas de blocage.
A03	Désactivation capture ou fenêtre masquée	Acquisition arrêtée, aucune persistance PCM.
W01	Paramètres et fonds existants, migration	Tous disponibles et comportement historique préservé.
W02	Fond fixe unique/animé unique/multi/mixte	Sélection, rotation et ordre conformes.
W03	Musique lecture/pause/arrêt avec chaque politique	Comportement indépendant du lecteur/effet/couleur, délai appliqué.
W04	Asset absent/vidéo incompatible/erreur	Chaîne de secours réelle, pas d'écran noir permanent.
W05	Choix manuel pendant rotation/lecture	Priorité et reprise conformes.
C01	Horloge 12/24 h, secondes, veille, changement de date	Heure exacte, dimensions stables, horloge isolée.
C02	Fond très clair/sombre et palettes	Texte et commandes lisibles ; sémantique métier inchangée.
L01	LRC original de test, pause/seek/changement de morceau	Timing réel, pas d'ancienne parole ni de mot à mot inventé.
L02	Fournisseur absent/refusé/ambigu	Pas de requête sans opt-in ; fallback sobre.
S01	Créer/dupliquer/éditer/supprimer scène	Configuration correcte, assets et données métier intacts.
S02	Déplacement/redimensionnement/undo/redo/clavier	Placement utilisable, aperçu fidèle, aucun enregistrement métier.
S03	Actualisation/redémarrage/import invalide	Restauration ou erreur sûre ; paramètres anciens conservés.
S04	Scène musicale automatique et choix manuel	Aucune oscillation entre scènes.
K01	Calendrier 1/3 mois, périodes et navigation	Dates, jours de semaine et totaux identiques à la source.
K02	Zéro, inconnu, repos, futur, historique incomplet	Statuts distincts, légende et unité explicites.
K03	Vue reps/séries/GTG/endurance/adhérence	Pas de confusion d'unités ni de double comptage.
T01	Coche/décoche et autofill depuis les deux interfaces	Même logique, aucune écriture prématurée ni écrasement de saisie.
T02	Séries inégales, charges, par bras, isométrie	Valeurs et unités préservées à l'identique.
T03	Exercice exceptionnel, suppression/correction	Même identifiant, même opération canonique.
T04	Sauvegarde partielle/complète, rechargement	Données persistées égales sur fixture identique ; statut exact.
T05	Double sauvegarde, retry, deux vues, échec partiel	Pas de doublon/XP double ; brouillon conservé et réconciliation sûre.
T06	Minuit, changement de programme, jour de repos	Date du brouillon et contrat du programme préservés.
D01	Chaque type de défi inventorié	Action conforme, unité et progression correctes.
D02	Défi automatique lié au sport	Aucun double enregistrement manuel.
G01	GTG prévu/réalisé, créneau sans preuve	Pas de confusion classique/GTG ou horaires prévus/réels.
I01	Initialisation, succès, échec, réessai	Progression honnête et accès normal même sans média.
I02	Ouverture/fermeture Atmosphere depuis une analyse	Contexte conservé, invalidations légitimes uniquement.
SEC01	Session non autorisée, requête directe	Données/actions protégées, même sans interface.
SEC02	Origine tierce, websocket illégitime, commande arbitraire	Refus, pas de fuite ni mutation.
SEC03	Asset/import malformé, métadonnées ou paroles hostiles	Validation, aucun script exécuté ni accès fichier arbitraire.
P01	Audio/horloge/fond actifs avec calendrier	Zéro recalcul analytique ou rendu sportif injustifié.
P02	Coche/enregistrement et navigation sous charge	Latences mesurées, objectifs évalués.
P03	Cycles de scènes/morceaux et test prolongé ≥30 min	Mémoire et ressources stables, abonnements non dupliqués.
P04	Baseline avant/après, cache froid/chaud et masquage	Pas de régression non expliquée, traitements suspendus.


Toutes les opérations d'écriture testées sur fixture/profil de test isolé. Comparer les diffs canoniques et effets secondaires entre une action effectuée depuis Aujourd'hui et depuis Atmosphere, à entrées et jour identiques. Les tests navigateur automatisés doivent vérifier le rendu réel, pas seulement la présence de données dans un mock. Distinguer tests unitaires, intégration backend, Playwright, test Windows réel et recette visuelle humaine. Les cibles indisponibles sont notées « non testées » et jamais « réussies ».
20. Feuille de route et portes de validation
Un seul chantier Atmosphere, cinq livraisons claires. Pas de multiplication de micro-phases artificielles. Chaque phase peut contenir des tâches internes ; elle doit finir sur un résultat observable et un verdict argumenté. Le code de production ne bascule qu'au moment approprié, via activation réversible. L'utilisateur garde le contrôle de l'apparence.
A0 — Audit, laboratoire et faisabilité
Objectif : comprendre le dépôt et résoudre les inconnues techniques avant de développer un système complet. Aucun changement de comportement des modules existants.
- Cartographier démarrage/verrouillage/authentification, paramètres de fonds fixes et animés, catalogue/format/assets, composants/design system, stores, services de séance/GTG/défis, mécanismes de cache et invalidations.
- Examiner les deux vidéos image par image : proportions de l'horloge, position du lecteur, marges, couches, effets lumineux, animations, paroles, pochettes, changement de morceaux, panneau actuel et chargement.
- Auditer les références §18 et leurs licences ; décider des briques effectivement retenues.
- Créer un laboratoire isolé (route locale dédiée, ou port 3002 si compatible avec l'organisation actuelle), sans remplacement de l'écran historique, sans données personnelles et sans écriture sur le profil réel.
- Prototyper le Media Bridge sous Windows : détection réelle, état, métadonnées, artwork et commandes ; documenter les capacités des lecteurs testés. Prototyper la capture audio autorisée ou un signal de test original, et mesurer la latence/coût. Tester l'horloge, une transition de fond et une lumière réactive ou alternative.
- Définir les contrats, une baseline de performance et les risques. Fournir un plan de mise en œuvre A1 ; ne pas développer les widgets sportifs dans A0.
GO A1 : audit sourcé dans le dépôt, laboratoire réellement lancé, au moins une session musicale native testée ou blocage environnemental explicitement constaté avec chemin de reprise, prototype graphique fonctionnel, périmètre et droits clairement distingués. Un mock seul ne prouve pas l'intégration Windows. Si le test natif est impossible, seule la partie graphique isolée peut avancer, avec réserve de validation explicite.
A1 — Socle équivalent à iBaila (priorité du chantier)
Objectif : une expérience musicale autonome et convaincante dans le laboratoire, gratuitement.

Livrer : composition pleine fenêtre, horloge ultra-condensée et autres modèles de base, fonds existants réutilisés, sélection simple fixe/animé et rotation, politique de fond musical lecture/pause/arrêt, lecteur flottant connecté à une vraie session, métadonnées/pochette quand disponibles, contrôles et timeline, palette adaptable, transitions, plusieurs styles lumineux autorisés, ambiance générative locale, Cover Flow avec source honnête et paroles de démonstration LRC autorisées. Paramètres de base pour rendre chaque élément activable/désactivable. Enrichissements externes seulement si autorisés et fiables, sinon limites explicites. Ne pas commencer l'éditeur universel ni la saisie sportive.

GO A2 : preuve visuelle sur plusieurs fonds, vidéo réelle de lecture/pause/changement de morceau/retour de fond, fonctionnalités et limites par source, test des erreurs, mesures du profil équilibré, aucune régression du site historique. L'utilisateur apprécie la proximité artistique et peut demander une itération ciblée. Le socle peut être techniquement validé séparément, mais ne pas déclarer l'équivalence esthétique tant qu'il ne l'a pas jugée convaincante. Les clips universels ou catalogues propriétaires ne sont pas un motif pour prolonger indéfiniment A1 ; les déclarer hors parité si indisponibles.
A2 — Personnalisation et scènes
Objectif : passer de la scène fixe réussie à un environnement librement configurable, sans perdre sa qualité graphique.

Livrer : bibliothèque et collections de fonds, rotations avancées, politiques indépendantes, association locale de média, Clock Studio complet, options de lecteur/couleurs/lumières/paroles, scènes et presets, Scene Studio (ajout/placement/redimensionnement/style/calques/preview), sauvegarde/restauration, accessibilité et migration. Construire le registre des widgets avec éléments déjà disponibles, sans dupliquer les moteurs métier. Test de cohérence des règles et des préférences antérieures.

GO A3 : l'utilisateur peut obtenir une scène minimaliste, musicale et une composition avec espaces de widgets, choisir toutes les options de fonds demandées, enregistrer et restaurer ses réglages ; les performances et la lisibilité restent conformes, aucun paramètre factice.
A3 — Widgets Momentum
Objectif : faire d'Atmosphere un outil quotidien au-delà de la musique.

Livrer en ordre : calendrier (1/3 mois, heatmap et vue classique, détails), Aujourd'hui (coche/autofill, édition, exception, enregistrement), Défis (catalogue réel et types compatibles), GTG distinct si disponible. Ajouter les extensions sélectionnées par l'utilisateur sans élargir automatiquement le périmètre. Réutiliser les interfaces métier ; si une extraction est nécessaire, en démontrer l'équivalence. Vérifier les mutations, dates, identités, historique, XP et effets sur analyses.

GO A4 : parcours complet dans navigateur sur données isolées, preuves d'équivalence de sauvegarde et non-régression, absence de doublons et de calculs parasites, sécurité avant/après authentification, cohérence des affichages. Les tests d'écriture réels ne sont jamais exécutés sur le compte de l'utilisateur.
A4 — Intégration définitive et recette globale
Objectif : remplacer progressivement la présentation de l'écran historique sans altérer ses garanties et rendre Atmosphere accessible transversalement.

Livrer : refonte du chargement et déverrouillage, intégration dans le shell, accès depuis le site, retour au contexte, sauvegarde des préférences, fallback écran historique, optimisation des profils, diagnostics, documentation et recette globale sur le vrai environnement. Réutiliser les travaux graphiques des phases précédentes. Ne pas refaire les modules déjà validés sans défaut démontré.

GO final : matrice applicable passée, limitations assumées, mesures avant/après, démonstrations, sauvegarde et historique préservés, aucune dépendance payante obligatoire, configuration réversible, qualité visuelle approuvée. Le verdict peut être GO avec limites optionnelles documentées ; un défaut majeur de données, sécurité, fonctionnement central ou fluidité impose NO-GO sur l'intégration.
21. Restitution obligatoire de Cursor et observabilité
Pour chaque phase, fournir un rapport unique et exploitable, accompagné des preuves (pas uniquement une longue déclaration de succès) :
1. Révision du code, date, environnement, phase et verdict GO/NO-GO ; périmètre réalisé et non réalisé.
2. Cartographie réelle des modules concernés, fichiers créés/modifiés, rôle, justification des décisions et des écarts à la spécification.
3. Tableau exigences → implémentation → test → preuve → statut (verified, partial, not_tested, blocked, not_applicable).
4. Dépendances ajoutées et références externes : commit, licences et provenance du code/ressources, conditions et limites. Aucun secret ni contenu protégé redistribué sans autorisation.
5. Captures/vidéos avant/après sur fonds variés ; pour A1, démonstration Spotify ou autre lecteur réellement supporté, pause, transition, retour au fond. Les médias fictifs sont signalés.
6. Résultats bruts des tests (commandes, environnement, compteurs, échecs et tests non exécutés), preuves navigateur et natives distinguées. Pas de validation sur mock assimilée à du réel.
7. Mesures CPU/GPU/mémoire/VRAM, latence, frame times, long tasks et compteurs de recalculs, baseline comparable et traces utiles. Déclarer ce qui n'a pas été mesuré.
8. Pour A3/A4, diff de mutations et d'effets secondaires sur fixture, preuve de protection/auth, comportement d'échec et rollback. Aucun enregistrement sur le profil réel.
9. Limites résiduelles et risques, correctifs effectués et non effectués, avis critique sur la proximité visuelle à iBaila et axes justifiés d'amélioration.
10. Conditions exactes du passage à la phase suivante ; ne pas engager la phase suivante sans décision explicite.
Un export de diagnostic JSON unique est souhaitable, avec phase, revision, environment, features, sources, testRuns, performance, securityChecks, limitations, artifacts et verdict. Ce schéma est indicatif, ne pas bâtir une énorme console de diagnostic juste pour le produire. Les captures réelles peuvent être transmises par l'utilisateur. Si un export de son navigateur est indispensable, fournir la procédure ou commande sûre en lecture seule et demander directement à l'utilisateur de l'effectuer, sans faire d'écriture sur ses données. Ne pas inventer des preuves manquantes.
22. Risques, arbitrages et questions à résoudre pendant A0
Question / risque	Décision proposée
Nature du verrouillage actuel	Audit obligatoire ; séparer autorisation et présentation.
Compatibilité Windows/Python et lecteurs	Tester natif ; ne pas promettre toutes les sessions ni commandes.
iBaila propriétaire, absence de source publique	Inspiration visuelle et réimplémentation originale uniquement.
Clips, Canvas, paroles, droits	Extensions conditionnelles, sources autorisées, fallback local ; pas de parité fictive.
Portée de capture WASAPI	Préférence processus si fiable, global uniquement consentement explicite ; pas de stockage audio.
Modèles de fonds animés existants	Réutilisation avant création ; vérifier formats et cycle de vie.
Couleurs et qualité artistique	Prototyper sur vrais fonds et faire valider par l'utilisateur ; aucune palette définitive imposée.
Saisie rapide et persistance cross-store	Mêmes services, idempotence et réconciliation ; pas de deuxième base.
Densité d'interface	Scènes, widgets facultatifs, formats et placement ; minimalisme possible.
Dépendances et ressources	Baseline et critères mesurés ; n'ajouter que ce qui est justifié.
Migration et rollback	Feature flag, configuration versionnée, préserver écran et fonds historiques.


22.1 Décisions non encore validées par l'utilisateur
Nom « Momentum Atmosphere », noms des sous-moteurs, nombre de modèles d'horloge, styles de lumières, presets et architecture détaillée, ordre exact A0–A4, valeur des intervalles et timings, seuils de performance, réglages par défaut et politique d'activation automatique sont des propositions. L'ordre général « socle iBaila avant les widgets », la maîtrise des fonds et leur conservation, la personnalisation et les actions sportives rapides sont en revanche des demandes explicites. Aucun style ou palette présentés comme exemple dans la conversation ne vaut approbation définitive.
22.2 Hors périmètre du socle
Remplacement du verrouillage Windows, client streaming complet, abonnement Spotify gratuit contournant ses restrictions, reproduction binaire d'iBaila, téléchargement automatique de clips non autorisés, collecte d'audio ou historique musical sans consentement, segmentation vidéo en temps réel obligatoire, refonte générale de Sport ou du moteur analytique, chantier mobile, entraînement d'un modèle IA. Ces sujets ne doivent pas apparaître comme tâches implicites d'A0/A1.
Annexe A — Mission de lancement à joindre à Cursor
Lis intégralement Momentum_Atmosphere_SPEC_V1.md avant toute modification. Cette spécification est le référentiel produit, artistique, technique et de validation du nouveau chantier Atmosphere. Nous commençons exclusivement par A0 : audit du code existant, étude visuelle des deux vidéos de référence, recherche des mécanismes réellement utiles dans les dépôts listés et laboratoire de faisabilité isolé. Notre priorité est d'obtenir ensuite en A1 une expérience musicale et graphique comparable à iBaila sans payer iBaila ni dépendre d'une API payante. Ne commence pas les widgets métier, la refonte du verrouillage de production ou A2–A4. Préserve intégralement les fonds existants, les réglages, les données, l'authentification et les modules hors périmètre. N'effectue aucun commit Git ni écriture de test sur mon profil réel. Vérifie les noms et contrats proposés dans le dépôt. Démontre les capacités musicales réelles sous Windows et distingue les mocks, les limites d'accès aux médias et les contraintes de droits. Fournis la restitution et les preuves prévues au §21, notamment ton avis critique sur les références artistiques, un inventaire des mécanismes effectivement étudiés, un prototype accessible et un verdict motivé avec conditions de passage à A1. N'engage pas A1 sans décision explicite.

Annexe B — Critère de réussite produit
Un utilisateur ouvre Momentum et retrouve exactement la configuration de fonds qu'il avait choisie. Il peut créer une ambiance uniquement composée d'une grande horloge et d'un fond, ou une scène musicale vivante. Lorsqu'il écoute une musique, le lecteur reflète fidèlement la session et, uniquement si les réglages le demandent, l'ambiance change. Lorsqu'il arrête, son fond habituel revient selon sa politique. Il peut consulter son historique, cocher et enregistrer sa séance, compléter ses défis et revenir à l'application sans navigation profonde, sans incohérence ni double saisie. Les fonds et widgets sont indépendants, les transitions fluides, les données réelles protégées et les effets facultatifs.

iBaila est la référence de départ pour le niveau visuel et musical, pas la limite fonctionnelle de Momentum.