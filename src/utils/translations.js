import { useCallback, useRef, useEffect, useState } from 'react';
import { LANGUAGES } from './translations/constants';
import { useLanguage } from '../context/LanguageContext';
import { LRUCache } from './lruCache';
import logger from './logger';
import { loadTranslationNamespace, getCachedNamespace } from './translations/loader';
import { getBaseLanguage } from './translations/regions';
import { tPluralFromNamespaces, getPluralKey } from './translations/pluralization';
import { validateAndWarn } from './translations/validator';
import { initHotReload } from './translations/hot-reload';

const log = logger.module('translations');

// ==================== CACHE DES TRADUCTIONS ====================

/**
 * ✅ PHASE 1.1 : Cache LRU pour les traductions avec interpolation
 * 
 * Performance :
 * - Lookup : O(1) après premier accès
 * - Limite : 1000 entrées (évite fuite mémoire)
 * - Invalidation automatique lors du changement de langue
 * 
 * Architecture :
 * - Utilise LRUCache existant (cohérence codebase)
 * - Clé de cache : `${language}:${key}:${paramsHash}`
 * - Support interpolation de paramètres
 */
const TRANSLATION_CACHE_SIZE = 1000;
const translationCache = new LRUCache(TRANSLATION_CACHE_SIZE, { enableStats: false });

// ✅ PHASE 4.3 : Initialiser le hot-reload en développement
if (process.env.NODE_ENV === 'development') {
  initHotReload(translationCache);
}

// Cache de la langue actuelle pour invalidation
let currentCachedLanguage = null;

/**
 * Génère un hash simple des paramètres pour la clé de cache
 * @param {Object} params - Paramètres d'interpolation
 * @returns {string} Hash des paramètres
 */
const hashParams = (params) => {
  if (!params || Object.keys(params).length === 0) {
    return '';
  }
  
  // Tri des clés pour garantir cohérence
  const sortedKeys = Object.keys(params).sort();
  return sortedKeys.map(key => `${key}:${params[key]}`).join('|');
};

/**
 * Interpole les paramètres dans un template de traduction
 * ✅ PHASE 5.3 : Support de l'interpolation avancée avec fallback vers simple
 * 
 * @param {string} template - Template avec {{variable}} ou syntaxe avancée
 * @param {Object} params - Paramètres à interpoler
 * @param {string} language - Langue actuelle (pour les formatters)
 * @returns {string} Texte interpolé
 */
const interpolateTranslation = (template, params, language = LANGUAGES.FR) => {
  if (!params || Object.keys(params).length === 0) {
    return template;
  }
  
  // ✅ PHASE 5.3 : Essayer l'interpolation avancée d'abord
  // Si le template contient des patterns avancés (conditions, formatage), utiliser interpolateAdvanced
  const hasAdvancedPatterns = /\{\{if\s+\w+\s+then/.test(template) || 
                                /\{\{\w+\|[^}]+\}\}/.test(template);
  
  if (hasAdvancedPatterns) {
    // Préparer les formatters avec la locale
    const locale = language === LANGUAGES.FR ? 'fr-FR' : 'en-US';
    const formatters = {
      number: (value, options) => builtInFormatters.number(value, locale, options),
      date: (value, options) => builtInFormatters.date(value, locale, options),
      currency: (value, currency) => builtInFormatters.currency(value, currency, locale),
      percent: (value) => builtInFormatters.percent(value, locale),
      duration: (value) => builtInFormatters.duration(value)
    };
    
    return interpolateAdvanced(template, params, formatters);
  }
  
  // ✅ RÉTROCOMPATIBILITÉ : Fallback vers interpolation simple
  // Support de {{variable}} et {variable} pour flexibilité
  return template.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g, (match, key1, key2) => {
    const key = key1 || key2;
    return params[key] !== undefined ? String(params[key]) : match;
  });
};

// ==================== TRADUCTIONS ====================

// Traductions de l'application
export const translations = {
  [LANGUAGES.FR]: {
    // Navigation
    'nav.home': 'Accueil',
    'nav.dashboard': 'Dashboard',
    'nav.today': "Aujourd'hui",
    'nav.sport': 'Sport',
    'nav.quests': 'Quêtes',
    'nav.apprentissage': 'Apprentissage',
    'nav.rubiks': "Rubik's cube",
    'rubiks.subTabs.solve': 'Résoudre',
    'rubiks.subTabs.timer': 'Chrono',
    'rubiks.subTabs.methods': 'Méthodes',
    'rubiks.subTabs.settings': 'Paramètres',
    'apprentissage.subTabs.matieres': 'Matières',
    'apprentissage.subTabs.sessions': 'Sessions',
    'apprentissage.subTabs.trophees': 'Trophées',
    'apprentissage.subTabs.calendrier': 'Calendrier',
    'apprentissage.subTabs.rubiks': "Rubik's cube",
    'nav.books': 'Livres',
    'nav.knowledge': 'TikTop',

    // TikTop (vidéos)
    'knowledge.title': 'TikTop',
    'knowledge.subtitle': 'Vidéos stockées localement sur cet appareil (IndexedDB).',
    'knowledge.breadcrumb': 'TikTop',
    'knowledge.adminBadge': 'Édition',
    'knowledge.readOnlyBadge': 'Lecture seule',
    'knowledge.navLabel': 'Sections',
    'knowledge.views.videos': 'Vidéos',
    'knowledge.views.articles': 'Articles',
    'knowledge.views.notes': 'Notes',
    'knowledge.authRequiredTitle': 'Connexion requise',
    'knowledge.authRequiredHint': 'Connecte-toi pour consulter TikTop.',
    'knowledge.allCategories': 'Tout',
    'knowledge.searchVideos': 'Rechercher une vidéo…',
    'knowledge.searchArticles': 'Rechercher un article…',
    'knowledge.searchNotes': 'Rechercher une note…',
    'knowledge.uploadVideo': 'Ajouter une vidéo',
    'knowledge.videoTitle': 'Titre de la vidéo',
    'knowledge.pickCategories': 'Catégories',
    'knowledge.newCategory': 'Nouvelle catégorie',
    'knowledge.upload': 'Publier',
    'knowledge.uploading': 'Envoi…',
    'knowledge.r2NotConfigured': 'Stockage vidéo cloud non configuré (option future).',
    'knowledge.storageUnavailable': 'IndexedDB indisponible sur ce navigateur.',
    'knowledge.emptyVideos': 'Aucune vidéo pour le moment.',
    'knowledge.delete': 'Supprimer',
    'knowledge.confirmDeleteVideo': 'Supprimer « {{title}} » ?',
    'knowledge.confirmDelete': 'Supprimer cet élément ?',
    'knowledge.hideCategories': 'Masquer des catégories (filtre personnel)',
    'knowledge.newArticle': 'Nouvel article',
    'knowledge.articleTitle': 'Titre',
    'knowledge.articleUrl': 'Lien vers l’article (optionnel)',
    'knowledge.articleBody': 'Contenu',
    'knowledge.openSource': 'Ouvrir la source',
    'knowledge.newNote': 'Nouvelle note',
    'knowledge.noteTitle': 'Titre',
    'knowledge.noteSources': 'Liens sources (un par ligne)',
    'knowledge.noteBody': 'Synthèse / notes',
    'knowledge.close': 'Fermer',
    'knowledge.save': 'Enregistrer',
    'knowledge.sectionNav': 'Navigation des sections',
    'knowledge.sections.feed': 'Feed',
    'knowledge.sections.library': 'Bibliothèque',
    'knowledge.sections.categories': 'Catégories',
    'knowledge.storageStats': '{{videos}} vidéo(s) · {{size}}',
    'knowledge.storagePersistent': 'Persistant sur cet appareil',
    'knowledge.recentlyWatched': 'Récemment regardées',
    'knowledge.emptyLibrary': 'Aucun contenu dans la bibliothèque.',
    'knowledge.emptyVideosHint': 'Ajoute une vidéo (admin) — elle restera après rafraîchissement.',
    'knowledge.emptyArticles': 'Aucun article pour le moment.',
    'knowledge.emptyArticlesHint': 'Crée un article (admin) — stocké localement.',
    'knowledge.emptyNotes': 'Aucune note pour le moment.',
    'knowledge.emptyNotesHint': 'Crée une note (admin) — stockée localement.',
    'knowledge.uncategorized': 'Sans catégorie',
    'knowledge.emptyCategories': 'Aucune catégorie.',
    'knowledge.emptyCategoriesHint': 'Crée une catégorie pour organiser ton contenu.',
    'knowledge.addCategory': 'Ajouter',
    'knowledge.confirmDeleteCategory': 'Supprimer la catégorie « {{name}} » ?',
    'knowledge.categoryItemCount': '{{count}} élément(s)',
    'knowledge.hideCategory': 'Masquer',
    'knowledge.showCategory': 'Afficher',
    'knowledge.uploadHint': 'Fichier stocké dans IndexedDB — persiste après redémarrage.',
    'knowledge.pickVideoFile': 'Choisir un fichier vidéo (MP4, WebM…)',
    'knowledge.pickVideoFiles': 'Choisir une ou plusieurs vidéos (MP4, WebM…)',
    'knowledge.pickVideoFilesHint': 'Sélection multiple possible — Ctrl+clic ou Shift+clic dans l’explorateur.',
    'knowledge.uploadQueueCount': '{{count}} vidéo(s) en attente',
    'knowledge.uploadQueueEmpty': 'Aucune vidéo sélectionnée — choisis des fichiers ci-dessus.',
    'knowledge.uploadQueueSelected': '{{count}} vidéo(s) sélectionnée(s)',
    'knowledge.selectAll': 'Tout sélectionner',
    'knowledge.deselectAll': 'Tout désélectionner',
    'knowledge.removeFromQueue': 'Retirer de la liste',
    'knowledge.applyCategoriesHint': 'Clique une catégorie pour l’ajouter ou la retirer sur la sélection.',
    'knowledge.pickCategoriesDefaultHint': 'Catégories appliquées aux nouvelles vidéos ajoutées. Sélectionne des vidéos pour modifier plusieurs à la fois.',
    'knowledge.publishCount': 'Publier {{count}} vidéos',
    'knowledge.uploadProgress': 'Envoi {{current}}/{{total}}…',
    'knowledge.fullscreen': 'Plein écran',
    'knowledge.exitFullscreen': 'Quitter le plein écran',
    'knowledge.mute': 'Couper le son',
    'knowledge.unmute': 'Activer le son',
    'knowledge.librarySortLabel': 'Trier par',
    'knowledge.librarySortNewest': 'Plus récentes',
    'knowledge.librarySortOldest': 'Plus anciennes',
    'knowledge.editCategories': 'Catégories',
    'knowledge.savingCategories': 'Enregistrement…',
    'knowledge.pickCategoriesHint': 'Sélectionne une catégorie (ou crée-en une ci-dessous — elle sera liée à la vidéo).',
    'knowledge.noCategoriesYet': 'Aucune catégorie — crée-en une ci-dessous.',
    'knowledge.uploadFailed': 'Échec de l’envoi. Réessaie ou choisis un fichier plus petit.',
    'knowledge.shortsFeed': 'Feed vidéos vertical',
    'knowledge.shortsScrollHint': 'Scroll pour la suite',
    'knowledge.feedFilterTitle': 'Filtrer le feed',
    'knowledge.feedFilterHint': 'Clic : inclure uniquement → exclure → tout',
    'knowledge.feedFilterCycle': 'Changer le filtre de cette catégorie',
    'knowledge.feedFilterReset': 'Réinitialiser',
    'knowledge.feedFilterIncludeCount': '{{count}} catégorie(s) incluse(s)',
    'knowledge.feedFilterExcludeCount': '{{count}} exclue(s)',
    'knowledge.feedFilterAllCategories': 'Toutes les catégories',
    'knowledge.emptyVideosFiltered': 'Aucune vidéo pour ce filtre.',
    'knowledge.emptyVideosFilteredHint': 'Inclus d’autres catégories ou réinitialise les filtres.',
    'nav.code': 'Code',
    'nav.codeCalendar': 'Calendrier',
    'nav.codeJournal': 'Journal & directives',
    'nav.codeStats': 'Statistiques',
    'nav.codeTabs': 'Onglets Code',
    'nav.calendar': 'Calendrier',
    'nav.stats': 'Statistiques',
    'nav.sportAnalytics': 'Analyses & prévisions',
    'nav.program': 'Programme',
    'nav.addictionQuit': 'Arrêt addiction',
    'nav.exercises': 'Exercices',
    'nav.history': 'Historique',
    'nav.settings': 'Paramètres',
    'nav.finance': 'Finance',
    'nav.intelligence': 'Momentum Intelligence',
    'nav.mainTabs': 'Onglets principaux',
    'nav.sportTabs': 'Onglets Sport',
    'nav.dataEntry': 'Saisie données',
    'nav.nutrition': 'Nutrition',
    'nav.progress': 'Progression',
    'nav.endurance': 'Endurance',
    'nav.charts': 'Graphiques',
    'nav.predictions': 'Prédictions',
    'nav.smartBalancing': 'Smart Balancing',
    'nav.garmin': 'Garmin',
    'nav.anatomy': 'Anatomie',
    'nav.recap': 'Récap',

    'anatomy.title': 'Anatomie',
    'anatomy.subtitle':
      'Encyclopédie interactive du corps appliquée au sport — muscles, biomécanique et exercices Momentum.',
    'anatomy.searchPlaceholder':
      'Muscle, exercice, objectif (ex. haut des pectoraux, développé couché…)',
    'anatomy.modelHint': 'Clique un muscle sur le modèle ou fais pivoter / zoomer comme dans le Récap.',
    'anatomy.familiesTitle': 'Familles musculaires',
    'anatomy.muscleCount': 'muscles',
    'anatomy.fichesReady': 'fiche(s) complète(s)',
    'anatomy.backHome': 'Accueil Anatomie',
    'anatomy.hitMuscle': 'Muscle',
    'anatomy.hitFamily': 'Famille',
    'anatomy.hitExercise': 'Exercice',
    'anatomy.func': 'Fonction',
    'anatomy.aesthetic': 'Esthétique',
    'anatomy.fullSheet': 'Fiche complète',
    'anatomy.contentSoon': 'Contenu détaillé en cours de rédaction.',
    'anatomy.linkedExercises': 'Exercices dans Momentum',
    'anatomy.muscleNotFound': 'Muscle introuvable.',
    'anatomy.momentumLink': 'Lien avec ton entraînement (7 jours)',
    'anatomy.momentumShare':
      'Reps force sur la zone Récap liée (7 j) : ~{{pct}} — période {{start}} → {{end}}.',
    'anatomy.repsShare': 'parts de reps',
    'anatomy.noRecentVolume': 'Peu ou pas de volume récent sur cette zone.',
    'anatomy.openRecap': 'Ouvrir le Récap corps →',
    'anatomy.backShort': 'Retour',
    'anatomy.hoverPrompt': 'Passe la souris sur une zone du corps',
    'anatomy.clickToOpen': 'cliquer pour ouvrir',
    'anatomy.momentumShareShort': 'Reps force (zone Récap) · {{start}} → {{end}}',
    'anatomy.endurancePushupsLabel': 'Pompes (onglet Endurance)',
    'anatomy.syntheticExercise': 'Volume agrégé',
    'anatomy.familyContext': 'Famille {{name}}',
    'anatomy.tabHome': 'Accueil',
    'anatomy.tabFamily': 'Famille',
    'anatomy.tabSheet': 'Fiche muscle',
    'anatomy.tabAtlas': 'Atlas',
    'anatomy.subtitleHome':
      'Comprends ton corps pour t’entraîner plus intelligemment. Cherche un muscle, un exercice, un objectif — ou explore le modèle 3D.',
    'anatomy.searchPlaceholderLong':
      'Rechercher un muscle, un exercice, une douleur, un objectif…',
    'anatomy.searchMuscles': 'Muscles',
    'anatomy.searchInContent': 'Dans les fiches',
    'anatomy.searchAlso': 'Familles & exercices',
    'anatomy.explorerHint': 'Survole une famille à droite — ou touche directement le corps.',
    'anatomy.viewFront': 'Vue avant',
    'anatomy.viewBack': 'Vue arrière',
    'anatomy.familyMusclesTitle': 'Muscles de cette famille',
    'anatomy.funcShort': 'Fonctionnel',
    'anatomy.aestheticShort': 'Esthétique',
    'anatomy.sheetLabel': 'Fiche muscle',
    'anatomy.inYourProgram': 'Dans ton programme',
    'anatomy.weeklyVolume': 'Volume hebdo',
    'anatomy.repsShareShort': 'parts reps',
    'anatomy.status': 'Statut',
    'anatomy.statusWellTrained': 'Bien entraîné',
    'anatomy.statusModerate': 'Volume modéré',
    'anatomy.statusLow': 'Peu sollicité',
    'anatomy.sessionExercises': 'Exercices de ta séance',
    'anatomy.relatedMuscles': 'Muscles liés',
    'anatomy.location': 'Localisation',
    'anatomy.modelPickHint':
      'Survole une zone (elle s’illumine) · clique pour ouvrir la fiche · glisser pour tourner · molette pour zoomer.',
    'anatomy.modelPickHintShort': 'Survol · clic · glisser · molette',
    'sportAnalyticsHub.title': 'Analyses & prévisions',
    'sportAnalyticsHub.subtitle':
      'Statistiques, prédictions, équilibre intelligent et historique des séances au même endroit.',
    'sportAnalyticsHub.historyHint': 'Historique complet des données enregistrées.',
    'sportAnalyticsHub.loading': 'Chargement…',

    // Arrêt addiction (Sport)
    'addictionQuit.title': 'Arrêt addiction',
    'addictionQuit.subtitle':
      'Deux compteurs (tabac & THC), jalons sur 20 ans, journal des envies — données sur ton appareil.',
    'addictionQuit.sub.timers': 'Compteurs & bénéfices',
    'addictionQuit.sub.cravings': 'Journal des envies',
    'addictionQuit.benefits20y': 'Bénéfices sur 20 ans',
    'addictionQuit.gaugePct': 'Jauge : {{pct}} % du parcours',
    'addictionQuit.nextMilestone': 'Prochain palier : {{label}} — {{when}}',
    'addictionQuit.allMilestonesDone': 'Tous les jalons affichés sont atteints sur cette frise.',
    'addictionQuit.progressAria': 'Parcours sur 20 ans : {{pct}} pour cent complété.',
    'addictionQuit.progressAriaTobacco': 'Parcours tabac sans fumer sur 20 ans : {{pct}} pour cent complété.',
    'addictionQuit.progressAriaThc': 'Parcours sans cannabis sur 20 ans : {{pct}} pour cent complété.',
    'addictionQuit.gaugeValueText': '{{pct}} % du parcours sur 20 ans.{{nextPart}}',
    'addictionQuit.gaugeNextPart': ' Prochain jalon : {{label}}.',
    'addictionQuit.estimateTitle': 'Estimation (optionnel)',
    'addictionQuit.packsPerDay': 'Paquets / jour (avant arrêt)',
    'addictionQuit.packPrice': 'Prix du paquet (€)',
    'addictionQuit.jointsPerWeek': 'Joints / semaine (avant arrêt)',
    'addictionQuit.estimateDisclaimer':
      'Estimation indicative, pas une mesure médicale. Variations selon les habitudes réelles.',
    'addictionQuit.packsAvoided': '~{{n}} paquets non fumés',
    'addictionQuit.jointsAvoided': '~{{n}} joints non consommés',
    'addictionQuit.moneySaved': '~{{n}} € économisés (tabac)',
    'addictionQuit.defineQuit': 'Définis la date et l’heure exactes d’arrêt ci-dessus pour lancer le compteur.',
    'addictionQuit.clearQuit': 'Effacer',
    'addictionQuit.clearQuitConfirm': 'Effacer la date d’arrêt pour ce suivi ?',
    'addictionQuit.years': 'Ans',
    'addictionQuit.days': 'Jours',
    'addictionQuit.hours': 'Heures',
    'addictionQuit.minutes': 'Minutes',
    'addictionQuit.seconds': 'Secondes',
    'addictionQuit.trackNameAria': 'Nom du suivi',
    'addictionQuit.recordCraving': 'Enregistrer une vague d’envie',
    'addictionQuit.recordHelp':
      'Données sauvegardées localement. Le tableau s’élargit si un jour dépasse le nombre de cases des autres.',
    'addictionQuit.addCraving': 'Ajouter l’envie',
    'addictionQuit.quickAdd': '+ Envie maintenant',
    'addictionQuit.historyByDay': 'Historique par jour',
    'addictionQuit.cravingsOnDay': '{{n}} envie(s)',
    'addictionQuit.dayNoCravings': 'Aucune envie enregistrée ce jour.',
    'addictionQuit.slotsSummary': '{{slots}} case(s) par jour · {{total}} envie(s) au total',
    'addictionQuit.filterAll': 'Tous',
    'addictionQuit.filterCig': 'Tabac',
    'addictionQuit.filterThc': 'THC',
    'addictionQuit.summaryTitle': 'Synthèse',
    'addictionQuit.avg7': 'Intensité moy. (7 j) : {{v}}',
    'addictionQuit.avg30': 'Intensité moy. (30 j) : {{v}}',
    'addictionQuit.weekCount': 'Envies (7 derniers j) : {{n}}',
    'addictionQuit.trend': 'Tendance vs semaine précédente : {{t}}',
    'addictionQuit.trendUp': 'hausse',
    'addictionQuit.trendDown': 'baisse',
    'addictionQuit.trendFlat': 'stable',
    'addictionQuit.chartTitle': 'Envies par jour (30 derniers jours)',
    'addictionQuit.exportCsv': 'Exporter CSV',
    'addictionQuit.copySummary': 'Copier le résumé',
    'addictionQuit.copied': 'Copié dans le presse-papiers',
    'addictionQuit.editTitle': 'Modifier l’envie',
    'addictionQuit.save': 'Enregistrer',
    'addictionQuit.cancel': 'Annuler',
    'addictionQuit.day': 'Jour',
    'addictionQuit.quitDateTime': 'Date et heure d’arrêt',
    'addictionQuit.timeOptional': 'Heure (optionnel)',
    'addictionQuit.track': 'Suivi',
    'addictionQuit.intensity': 'Puissance (1–10)',
    'addictionQuit.durationMin': 'Durée (minutes, optionnel)',
    'addictionQuit.notes': 'Notes',
    'addictionQuit.trigger': 'Déclencheur',
    'addictionQuit.outcome': 'Résultat',
    'addictionQuit.place': 'Lieu (optionnel)',
    'addictionQuit.mobileCards': 'Vue mobile',
    'addictionQuit.deleteConfirm': 'Supprimer cette entrée ?',
    'addictionQuit.trigger.none': '—',
    'addictionQuit.trigger.stress': 'Stress',
    'addictionQuit.trigger.boredom': 'Ennui',
    'addictionQuit.trigger.alcohol': 'Alcool',
    'addictionQuit.trigger.social': 'Contexte social',
    'addictionQuit.trigger.sleep': 'Sommeil',
    'addictionQuit.trigger.afterMeal': 'Après repas',
    'addictionQuit.trigger.work': 'Travail',
    'addictionQuit.trigger.other': 'Autre',
    'addictionQuit.outcome.none': '—',
    'addictionQuit.outcome.held': 'Tenu',
    'addictionQuit.outcome.slipped': 'Craquage',
    'addictionQuit.milestoneCurrent': 'Atteint dans cette période',
    'addictionQuit.milestonePastSession':
      'Déjà atteint durant une session commencée le {{date}}',
    'addictionQuit.xpModuleTitle': 'XP arrêt addiction',
    'addictionQuit.xpModuleHint':
      'XP comptée dans la barre globale : jalons, jours d’abstinence, et petit bonus pour actes réflexis (phrase du jour, revue hebdo, qualité des notes d’envie).',
    'addictionQuit.relapseTitle': 'Craquage',
    'addictionQuit.relapseHelp':
      'Enregistre un craquage : le compteur repart à zéro, la session est archivée, les jalons déjà atteints restent visibles avec la date de session.',
    'addictionQuit.relapseButton': 'Déclarer un craquage',
    'addictionQuit.relapseHistory': 'Historique des craquages',
    'addictionQuit.relapseModalTitle': 'Déclarer un craquage',
    'addictionQuit.relapseModalBody':
      'Choisis le suivi concerné, la date et l’heure du craquage. Tu peux relancer un nouvel arrêt juste après.',
    'addictionQuit.relapseBoth': 'Tabac + THC',
    'addictionQuit.relapseAt': 'Date et heure du craquage',
    'addictionQuit.relapseNote': 'Note (optionnel)',
    'addictionQuit.relapseConfirm': 'Enregistrer le craquage',
    'addictionQuit.subTabJournal': 'Journal',
    'addictionQuit.subTabRecap': 'Récapitulatif',
    'addictionQuit.scopeLabel': 'Période du résumé',
    'addictionQuit.scopeCurrent': 'Période en cours',
    'addictionQuit.scopeMonth': 'Mois en cours',
    'addictionQuit.scopeYear': 'Année en cours',
    'addictionQuit.scopeAll': 'Tout',
    'addictionQuit.abstinenceChartTitle': 'Progression « 20 ans » (tabac, THC, combiné)',
    'addictionQuit.abstinenceChartDesc':
      'Courbe = part du palier « 20 ans » atteinte en fin de journée pour la session active. Les jours avec une envie notée tombent à 0 % (valeur réelle entre parenthèses au survol).',
    'addictionQuit.abstinenceChartLegendDots':
      'Rond = nouveau jalon « santé » ce jour-là ; losange ambre = repère temps (1er jour, 7 j, 20 j, chaque mois jusqu’à 20 ans).',
    'addictionQuit.abstinenceTooltipPeriodMilestones': 'Repères temps franchis ce jour',
    'addictionQuit.abstinenceDotHealth': 'Jalon santé (ce jour)',
    'addictionQuit.abstinenceDotPeriod': 'Repère temps (ce jour)',
    'addictionQuit.period.day1': '1er jour',
    'addictionQuit.period.day7': '7 premiers jours',
    'addictionQuit.period.day20': '20 premiers jours',
    'addictionQuit.period.month1': '1er mois',
    'addictionQuit.period.monthN': 'Mois {{n}}',
    'addictionQuit.period.twentyYears': '20 ans — horizon complet de la jauge',
    'addictionQuit.periodMilestonesTitle': 'Repères calendaires (jour / mois)',
    'addictionQuit.periodMilestonesHint': 'déplier',
    'addictionQuit.nextPeriodMilestone': 'Prochain repère temps : {{label}} — {{when}}',
    'addictionQuit.abstinenceLegendCig': 'Tabac',
    'addictionQuit.abstinenceLegendThc': 'THC',
    'addictionQuit.abstinenceLegendMix': 'Combiné (moyenne)',
    'addictionQuit.abstinenceTooltipMilestones': 'Jalons franchis ce jour',
    'addictionQuit.abstinenceTooltipNotes': 'Notes des envies',
    'addictionQuit.abstinenceEmpty': 'Aucune session d’arrêt sur la période : le graphique s’affichera après un début de suivi.',
    'addictionQuit.avgScope': 'Intensité moy. (période) : {{v}}',
    'addictionQuit.countScope': 'Envies (période) : {{n}}',
    'addictionQuit.heldScope': 'Tenus (période) : {{n}}',
    'addictionQuit.slippedScope': 'Craquages notés (période) : {{n}}',
    'addictionQuit.recapXp': 'XP cumulée (module)',
    'addictionQuit.recapXpDetail': 'Jalons : {{m}} XP · Jours : {{d}} XP · Réflexion : {{r}} XP',
    'addictionQuit.recapPrint': 'Imprimer / PDF',
    'addictionQuit.recapPrintHint':
      'Dans la boîte d’impression du navigateur, choisis « Enregistrer au format PDF » pour une page à partager avec un soignant.',
    'addictionQuit.recapNarrativeTitle': 'Lecture orientée action (30 j vs 30 j précédents)',
    'addictionQuit.recapNarrativeFoot':
      'Comparaison à toi-même sur tes saisies ; ce n’est ni une norme ni un diagnostic.',
    'addictionQuit.recapNarrativeNeedData':
      'Encore peu d’entrées comparables : continue à noter résultat et contexte pour des phrases plus utiles.',
    'addictionQuit.recapNarrativeMoreHeld':
      'Sur les 30 derniers jours, tu notes plus souvent « tenu » qu’avant quand tu indiques un résultat.',
    'addictionQuit.recapNarrativeLessHeld':
      'Sur les 30 derniers jours, la part de « tenus » est un peu plus basse que sur le mois précédent — sans jugement, utile pour ajuster.',
    'addictionQuit.recapNarrativeMoreWeekend':
      'Les envies notées tombent un peu plus souvent le week-end qu’avant (toujours dans tes données).',
    'addictionQuit.recapNarrativeLessWeekend':
      'La part week-end des envies notées a un peu baissé par rapport au mois précédent.',
    'addictionQuit.recapNarrativeStable':
      'Les tendances récentes sont proches du mois précédent — garde le cap avec ce qui t’aide déjà.',
    'addictionQuit.recapGapTitle': 'Distance entre craquages enregistrés',
    'addictionQuit.recapGapAvg': 'Écart moyen entre deux craquages : {{n}} jours (indicateur de rythme, pas de « perfection »).',
    'addictionQuit.recapGapEmpty': 'Pas assez de craquages enregistrés pour estimer un écart moyen.',
    'addictionQuit.recapThcCorrelation':
      'Dans tes données, les jours avec plusieurs envies THC coïncident souvent avec le déclencheur « {{trigger}} » — corrélation seulement.',
    'addictionQuit.recapCorrelationDisclaimer':
      'Association observée dans ton journal, pas une règle générale ni un conseil médical.',
    'addictionQuit.recapPrivacyWeekend':
      'Afficher l’indice week-end (opt-in) : part des envies notées un samedi ou dimanche (42 derniers jours).',
    'addictionQuit.recapWeekendShare': 'Part week-end des envies notées : {{pct}} %.',
    'addictionQuit.copilotTodayTitle': 'Aujourd’hui — copilote',
    'addictionQuit.copilotDisclaimer':
      'Motifs dérivés de ton historique, présentés comme hypothèses — jamais comme diagnostic ou vérité médicale.',
    'addictionQuit.copilotRiskTitle': 'Ce qui pourrait peser en ce moment',
    'addictionQuit.copilotRiskEmpty': 'Pas encore assez de motifs répétés pour une hypothèse.',
    'addictionQuit.copilotHypothesis': 'Souvent :',
    'addictionQuit.copilotWithPlace': 'lieu noté',
    'addictionQuit.copilotSeenTimes': 'vu {{n}} fois',
    'addictionQuit.copilotHeldTitle': 'Quand tu tiens, ça ressemble à quoi ?',
    'addictionQuit.copilotHeldEmpty': 'Note quelques « tenus » avec déclencheur et heure pour faire apparaître des leviers.',
    'addictionQuit.copilotHeldCount': '{{n}} tenus',
    'addictionQuit.copilotCalmTitle': 'Si tu sens que ça monte',
    'addictionQuit.copilotAct.water': 'Verre d’eau, hydratation',
    'addictionQuit.copilotAct.air': 'Air frais, fenêtre ou dehors 2 minutes',
    'addictionQuit.copilotAct.message': 'Message court à quelqu’un de confiance',
    'addictionQuit.copilotAct.room': 'Changer de pièce ou de posture',
    'addictionQuit.copilotAct.walk': 'Quelques pas ou étirements discrets',
    'addictionQuit.copilotCustomPlaceholder': 'Une micro-action par ligne (texte libre)',
    'addictionQuit.copilotEditActions': 'Personnaliser la liste',
    'addictionQuit.copilotTriggerUnknown': 'Déclencheur non précisé',
    'addictionQuit.bucket.morning': 'matin',
    'addictionQuit.bucket.midday': 'midi',
    'addictionQuit.bucket.afternoon': 'après-midi',
    'addictionQuit.bucket.evening': 'soir',
    'addictionQuit.bucket.night': 'nuit',
    'addictionQuit.bucket.unknown': 'heure non saisie',
    'addictionQuit.reflectionDayTitle': 'Phrase de fin de journée (1–2 lignes)',
    'addictionQuit.reflectionDayPlaceholder': 'Ex. : journée chargée mais j’ai tenu le soir.',
    'addictionQuit.reflectionDayXpHint': 'Noter une phrase compte pour un peu d’XP « réflexif » (avec le reste du module).',
    'addictionQuit.weeklyReviewTitle': 'Revue hebdo (2 minutes)',
    'addictionQuit.weeklyReviewHint': 'Coche quand tu as fait le point sur la semaine — petit bonus XP.',
    'addictionQuit.weeklyReviewDone': 'Semaine cochée',
    'addictionQuit.weeklyReviewButton': 'J’ai fait ma mini-revue',
    'addictionQuit.trackFocusTitle': 'Objectifs / rappels optionnels pour ce suivi',
    'addictionQuit.focusRoutine': 'Routine & stimuli (tabac)',
    'addictionQuit.focusSleep': 'Sommeil (THC)',
    'addictionQuit.focusMood': 'Humeur lendemain (THC)',
    'addictionQuit.trackFocusHelp':
      'Cases indicatives seulement : tu coches ce qui compte pour toi, sans imposer de champs au journal.',
    'addictionQuit.sessionTitleLabel': 'Titre de la session en cours (optionnel)',
    'addictionQuit.sessionTitlePlaceholder': 'Ex. : 2e tentative après le stress du boulot',
    'addictionQuit.relapseSessionTitle': 'Titre de cette session (optionnel)',
    'addictionQuit.relapseSessionTitlePlaceholder': 'Donne un nom au récit de cette période',
    'addictionQuit.relapseReflection': 'Ce que j’en retiens (1 phrase)',
    'addictionQuit.relapseReflectionPlaceholder': 'Une phrase pour la prochaine fois ou un pro',
    'addictionQuit.relapseSessionLine': 'Session : « {{title}} »',
    'addictionQuit.relapseReflectionLine': 'Retenu : {{text}}',
    'addictionQuit.recapRelapses': 'Craquages enregistrés',
    'addictionQuit.recapRelapsesBy': 'Tabac : {{c}} · THC : {{th}}',
    'addictionQuit.recapLongestCig': 'Plus long arrêt tabac',
    'addictionQuit.recapLongestThc': 'Plus long arrêt THC',
    'addictionQuit.recapAbstinentDaysCig': 'Jours calendaires avec suivi tabac (sessions)',
    'addictionQuit.recapAbstinentDaysThc': 'Jours calendaires avec suivi THC (sessions)',
    'addictionQuit.recapCravingsTotal': 'Envies enregistrées (total)',
    'addictionQuit.recapHeldSlipped': 'Tenus / craquages (résultat)',
    'addictionQuit.recapSessions': 'Sessions d’arrêt',
    'addictionQuit.recapSessionsBy': 'Tabac : {{c}} · THC : {{th}}',
    'addictionQuit.sessionTimelineTitle': 'Vue chronologique par session',
    'addictionQuit.sessionTimelineHelp':
      'Les séparateurs regroupent les envies avant / après un craquage (du plus récent au plus ancien).',
    'addictionQuit.sessionDivider': 'Session du {{start}} → {{end}}',
    'addictionQuit.sessionOngoing': 'en cours',

    // Récap (Sport — carte musculaire)
    'recap.title': 'Récap musculaire',
    'recap.subtitle':
      'Carte 3D, scores par zone (même moteur que les couleurs), endurance et défis sur la période sélectionnée.',
    'recap.bodyMapHeading': 'Carte corporelle',
    'recap.bodyMapStats.reps': '{{n}} reps muscu (cochées)',
    'recap.bodyMapStats.iso': '{{s}} s gainage / holds',
    'recap.bodyMapStats.minutes': '{{m}} min (endurance + holds)',
    'recap.bodyMapHoverLine': '{{label}} — {{reps}} reps cochées · {{recovery}}',
    'recap.bodyMapClickHint': 'Cliquer pour voir les exercices de la zone',
    'recap.legendHeading': 'Légende & détails',
    'recap.legendPlaceholder':
      'Les couleurs par muscle, le score d’équilibre et les suggestions apparaîtront ici une fois le moteur d’agrégation branché.',
    'recap.period.today': "Aujourd'hui",
    'recap.period.7d': '7 jours',
    'recap.period.30d': '30 jours',
    'recap.period.3m': '3 mois',
    'recap.period.6m': '6 mois',
    'recap.period.1y': '1 an',
    'recap.period.2y': '2 ans',
    'recap.period.all': 'Toujours',
    'recap.periodNote': 'Période : {{label}}',
    'recap.enrichment.completionGlobal': 'Programme (moy/jour)',
    'recap.enrichment.completionExos': 'Exos (moy/jour)',
    'recap.enrichment.completionStretch': 'Étirements (moy/jour)',
    'recap.enrichment.items': 'sur jours entraînés',
    'recap.enrichment.streak': 'Série actuelle',
    'recap.enrichment.streakBest': 'Record : {{n}} j',
    'recap.enrichment.feedbacks': 'Feedbacks séance',
    'recap.enrichment.feedbackRessenti': 'Ressenti moy. {{v}}/10',
    'recap.enrichment.steps': 'Pas moy. (Garmin)',
    'recap.enrichment.sleepAvg': 'Sommeil {{h}} h',
    'recap.enrichment.garminPartial': 'Signal Garmin partiel',
    'recap.enrichment.completionDaysLine':
      '{{full}} j. à 100 % · {{active}} j. entraînés / {{planned}} j. planifiés · adhérence jours {{legacy}} %',
    'recap.enrichment.seriesOverride': '{{n}} jour(s) avec séries ajustées manuellement',
    'recap.enrichment.circuits': 'Circuits : {{rounds}} tours sur {{days}} jours',
    'recap.enrichment.challengesTitle': 'Défis endurance actifs',
    'recap.enrichment.justifications': 'Justifications (période)',
    'recap.enrichment.leastChecked': 'Exercices les moins cochés',
    'recap.enrichment.leastCheckedHint': 'Taux de coche lors de vos séances effectuées (min. 2 séances). Circuits regroupés ; exos récents comptés depuis leur ajout au programme.',
    'recap.enrichment.leastCheckedRow': '{{checked}}/{{planned}} · {{pct}} %',
    'recap.snapshot.repsPeriod': 'Reps (période)',
    'recap.breadcrumbSport': 'Sport',
    'recap.nav.snapshot': 'Snapshot',
    'recap.nav.analyse': 'Analyse',
    'recap.nav.corps': 'Corps',
    'recap.nav.tendances': 'Tendances',
    'recap.nav.sessions': 'Séances',
    'recap.nav.grades': 'Grades',
    'recap.nav.mobile': 'Navigation Récap',
    'recap.nav.data': 'Données',
    'recap.nav.thisPage': 'Cette page',
    'recap.color': 'Couleur',
    'recap.grades.title': 'Grades & progression',
    'recap.grades.currentGrade': 'Grade actuel',
    'recap.grades.nextSection': 'Prochain grade',
    'recap.grades.nextObjective': 'Objectif',
    'recap.grades.intro':
      'Le niveau monte avec toute ton XP Sport. Les paliers I / II / III suivent le niveau. Passer au grade supérieur exige aussi une preuve d’activité (maîtrise, séances, reps ou kcal).',
    'recap.grades.xpBlock': 'XP & niveau',
    'recap.grades.levelLine': 'Niveau {{level}} — {{current}} / {{max}} XP sur ce palier',
    'recap.grades.masteryLine': 'Score de maîtrise : {{score}}',
    'recap.grades.nextGate': 'Prochain grade : {{grade}}',
    'recap.grades.nextGateLevel': 'Niveau minimum : {{n}} (actuel : {{level}})',
    'recap.grades.pathEHint':
      'Voie E (polyvalence) : atteindre 70 % sur A, B, C et D simultanément.',
    'recap.grades.history': 'Grades débloqués',
    'recap.grades.gateOk': 'Validé (voie {{path}})',
    'recap.grades.gatePending': 'Niveau OK — preuve d’activité manquante',
    'recap.grades.gateLocked': 'Verrouillé',
    'recap.grades.tierLadder': 'Échelle des paliers (niveau)',
    'recap.grades.colGrade': 'Grade',
    'recap.grades.colPalier': 'Palier',
    'recap.grades.colLevel': 'Niv. min',
    'recap.grades.colXp': 'XP cumulé',
    'recap.grades.tierNote': 'Repères XP niveau {{level}} : {{cumul}} cumulés.',
    'recap.grades.timelineTitle': 'Historique des grades',
    'recap.grades.timelineIntro':
      'Parcours reconstitué d’après ton niveau {{level}} : du premier palier jusqu’à ta position actuelle. Les dates seront enregistrées pour les prochains paliers.',
    'recap.grades.timelineYouAreHere': 'Actuel',
    'recap.grades.timelineGate': 'Passage au grade {{grade}}',
    'recap.grades.timelineTier': 'Palier {{palier}} — {{grade}}',
    'recap.grades.timelinePath': 'Voie {{path}}',
    'recap.grades.timelineNoDate': 'Date non enregistrée',
    'recap.grades.timelineEmpty': 'Aucun événement enregistré pour l’instant.',
    'recap.grades.openGradesHint': 'Voir le détail dans Récap → Grades',
    'recap.grades.subTabSport': 'Grades Sport (XP)',
    'recap.grades.subTabExercises': 'Grades exercices',
    'recap.grades.dailyXpTitle': 'Moyenne journalière d’XP',
    'recap.grades.dailyXpPerActiveDay': 'jour actif',
    'recap.grades.dailyXpExplain':
      '{{total}} XP au total ÷ {{days}} jours calendrier où tu as gagné de l’XP (reps, kcal, pas, défis, etc.).',
    'recap.grades.dailyXpNoDays':
      'Aucun jour avec activité XP enregistré pour l’instant — la moyenne apparaîtra dès que tu coches des séances ou synchronises Garmin.',
    'recap.grades.xpBreakdownTitle': 'D’où vient ton XP Sport',
    'sport.xpInsight.repsWeighted': 'Reps pondérées',
    'sport.xpInsight.volumeKg': 'Volume kg×reps',
    'sport.xpInsight.exercises': 'Exercices cochés',
    'sport.xpInsight.stretches': 'Étirements',
    'sport.xpInsight.circuits': 'Circuits',
    'sport.xpInsight.calories': 'Kcal actives (Garmin)',
    'sport.xpInsight.steps': 'Pas',
    'sport.xpInsight.nutrition': 'Journal nutrition',
    'sport.xpInsight.challenges': 'Défis endurance',
    'sport.xpInsight.sessionFeedback': 'Feedback séance',
    'sport.xpInsight.gtg': 'GTG',
    'sport.xpInsight.interval': 'Fractionné',
    'sport.xpInsight.programBonus': 'Bonus programme terminé',
    'sport.xpInsight.runningTrophies': 'Trophées course',
    'sport.xpInsight.jumpRopeTrophies': 'Trophées corde',
    'sport.xpInsight.gainageTrophies': 'Trophées gainage',
    'sport.xpInsight.pushupTrophies': 'Trophées pompes',
    'recap.exerciseGrades.introShort':
      'Grades par exercice (Bois → Platine) : pic de série, volume journalier et régularité, ajustés à ton profil.',
    'recap.exerciseGrades.loading': 'Calcul des grades exercices…',
    'recap.exerciseGrades.listTitle': 'Classement',
    'recap.exerciseGrades.withData': 'exercices suivis',
    'recap.exerciseGrades.updating': 'mise à jour…',
    'recap.exerciseGrades.sort': 'Trier',
    'recap.exerciseGrades.sortGrade': 'Meilleur → pire grade',
    'recap.exerciseGrades.sortReps': 'Plus → moins de reps',
    'recap.exerciseGrades.sortMuscle': 'Groupe musculaire',
    'recap.exerciseGrades.sortAlpha': 'Alphabétique',
    'recap.exerciseGrades.levelShort': 'Niv. {{n}}',
    'recap.exerciseGrades.checkedShort': 'coché',
    'recap.exerciseGrades.nextGrade': 'Prochain : {{grade}}',
    'recap.exerciseGrades.parallelLevel': 'Niveau {{n}}',
    'recap.exerciseGrades.repEqShort': 'rep eq.',
    'recap.exerciseGrades.parallelRepEq': 'Rep eq. (niveau)',
    'recap.exerciseGrades.levelGate': 'Niveau requis (grade)',
    'recap.exerciseGrades.voieE': 'Voie E — équilibre {{pct}} %',
    'recap.exerciseGrades.voieEHintStrict':
      'Platine : {{required}} voies à 100 % ou équilibre ≥ {{pct}} % (pic, volume, coches)',
    'recap.exerciseGrades.voieEHint':
      'Atteindre ≥ {{pct}} % sur pic, volume et coches (voie polyvalence)',
    'recap.exerciseGrades.voieEPathsFull': 'Voies complètes : {{n}} / {{required}}',
    'recap.exerciseGrades.detailMissing': 'Exercice introuvable.',
    'recap.exerciseGrades.backToList': 'Retour au classement',
    'recap.exerciseGrades.detailTitle': 'Fiche exercice',
    'recap.exerciseGrades.activitySpan': 'Du {{from}} au {{to}}',
    'recap.exerciseGrades.parallelLevelLine': 'Niveau {{n}} · {{eq}} rep équivalent pompes (×{{w}})',
    'recap.exerciseGrades.gradePaths': 'Voies actives : {{paths}}',
    'recap.exerciseGrades.levelEvolutionTitle': 'Évolution du niveau',
    'recap.exerciseGrades.levelEvolutionLine': 'Niveau {{cur}} → {{next}} · {{eq}} rep eq.',
    'recap.exerciseGrades.levelRepEqNeeded': 'Encore {{n}} rep eq. pour le niveau {{next}}',
    'recap.exerciseGrades.nextGradeTargets': 'Prochain palier {{grade}} : pic {{peak}} · vol. {{life}} · {{checks}} coches',
    'recap.exerciseGrades.performanceMaxTitle': 'Max Performances (défis)',
    'recap.exerciseGrades.secondsShort': 's',
    'recap.exerciseGrades.repsShort': 'reps',
    'recap.exerciseGrades.performanceMaxHint': 'Synchronisé avec l’onglet Performances / défis',
    'recap.exerciseGrades.pushupSplitTitle': 'Répartition pompes (total)',
    'recap.exerciseGrades.recordsTitle': 'Records personnels',
    'recap.exerciseGrades.recordTop': 'Record',
    'recap.exerciseGrades.statBestDay': 'Meilleur jour',
    'recap.exerciseGrades.statBestWeek': 'Meilleure semaine',
    'recap.exerciseGrades.weekTotalHint': 'Total sur 7 jours (lun. → dim.)',
    'recap.exerciseGrades.statBestMonth': 'Meilleur mois',
    'recap.exerciseGrades.monthTotalHint': 'Total sur le mois calendaire',
    'recap.exerciseGrades.statChecks': 'Séances cochées',
    'recap.exerciseGrades.statChecksSub': 'Programme + défis liés',
    'recap.exerciseGrades.statAvgDay': 'Moyenne / jour actif',
    'recap.exerciseGrades.statAvgDaySub': '{{n}} jours avec activité',
    'recap.exerciseGrades.statYear': 'En {{year}}',
    'recap.exerciseGrades.statYearChecks': '{{n}} coches',
    'recap.exerciseGrades.statRegularity': 'Régularité (jours prévus)',
    'recap.exerciseGrades.statRegularitySub': '{{ok}} / {{total}} jours planifiés cochés',
    'recap.exerciseGrades.statRegularityNa': 'Programme actif requis pour ce calcul',
    'recap.exerciseGrades.statLifetime': 'Volume total',
    'recap.exerciseGrades.checkHistoryTitle': 'Historique des coches',
    'recap.exerciseGrades.checkHistoryHint':
      'Chaque ligne = une séance cochée ou un défi enregistré. Supprimer une coche recalcule le grade.',
    'recap.exerciseGrades.openCheckInCalendar': 'Voir cette coche dans le calendrier',
    'recap.exerciseGrades.openInCalendarShort': 'Calendrier',
    'recap.exerciseGrades.badgeBestDay': 'Meilleur jour',
    'recap.exerciseGrades.badgePeakSession': 'Meilleure séance',
    'recap.exerciseGrades.sourceEndurance': 'Défis pompes',
    'recap.exerciseGrades.deleteCheck': 'Supprimer cette coche',
    'recap.exerciseGrades.deleteCheckTitle': 'Supprimer cette coche ?',
    'recap.exerciseGrades.deleteCheckBody':
      'Cette action retire la séance de l’historique grades. Le grade peut baisser ; les trophées déjà obtenus restent mémorisés.',
    'recap.exerciseGrades.deleteCheckConfirm': 'Supprimer',
    'recap.exerciseGrades.timelineTitle': 'Historique des grades',
    'recap.exerciseGrades.timelineNoDate': 'Date non enregistrée (niveau déjà atteint)',
    'recap.exerciseGrades.vitalsTitle': 'Profil physique',
    'recap.exerciseGrades.vitalsIntro':
      'Poids, taille et âge ajustent les seuils. Priorité : saisie locale, impédance, questionnaire profil.',
    'recap.exerciseGrades.vitalsSource': 'Source actuelle : {{source}}',
    'recap.exerciseGrades.vitalsSex': 'Sexe',
    'recap.exerciseGrades.vitalsSexMissing':
      'Sexe : questionnaire profil (homme par défaut pour les seuils pompes)',
    'recap.exerciseGrades.vitalsDefaults': 'complète les champs pour un calcul précis',
    'recap.exerciseGrades.weight': 'Poids (kg)',
    'recap.exerciseGrades.height': 'Taille (cm)',
    'recap.exerciseGrades.age': 'Âge',
    'recap.exerciseGrades.vitalsSave': 'Enregistrer pour les grades',
    'recap.exerciseGrades.ladderGalleryTitle': 'Parcours des grades exercice',
    'recap.exerciseGrades.ladderGalleryIntro':
      'Chaque matériau comporte trois paliers. Clique pour le détail et tes exercices par palier.',
    'recap.exerciseGrades.ladderPalierShort': 'Palier {{n}}',
    'recap.exerciseGrades.ladderTierReached': 'Palier atteint : {{label}}',
    'recap.exerciseGrades.ladderDetailBack': 'Retour au parcours des grades exercice',
    'recap.exerciseGrades.ladderDetailStatus': 'Grades par exercice',
    'recap.exerciseGrades.ladderDetailHint':
      'Seuils indicatifs par palier — ton profil (âge, sexe, poids) peut les ajuster.',
    'recap.exerciseGrades.ladderDetailTiersTitle': 'Paliers (seuils indicatifs)',
    'recap.exerciseGrades.ladderGateShort': 'pic {{p}} · vol. {{v}} · {{c}} coches',
    'recap.exerciseGrades.ladderRecapTitle': 'Récap — tes exercices par palier',
    'recap.exerciseGrades.ladderRecapHint': 'Exercices où tu as atteint au moins ce palier sur la fiche.',
    'recap.exerciseGrades.checksShort': 'coches',
    'recap.exerciseGrades.ladderNoExercisesPalier': 'Aucun exercice à ce palier pour l’instant.',
    'sport.exerciseGrade.progressPeak': 'Pic / max série',
    'sport.exerciseGrade.progressLife': 'Volume',
    'sport.exerciseGrade.progressChecks': 'Séances cochées',
    'recap.grades.meritedLine': '{{grade}} · {{palier}}',
    'recap.grades.meritedSameAsProgression':
      'Identique à ta progression — toutes les conditions de grade sont remplies pour ce palier.',
    'recap.grades.ladderGalleryTitle': 'Parcours des grades',
    'recap.grades.ladderGalleryIntro':
      'Chaque grade comporte trois paliers (I, II, III), débloqués par le niveau. Les illustrations apparaissent au fur et à mesure.',
    'recap.grades.ladderYouAreHere': 'Tu es ici',
    'recap.grades.ladderLevelFrom': 'Dès le niveau {{n}}',
    'recap.grades.ladderTierProgress': 'Palier atteint : {{palier}}',
    'recap.grades.ladderTapDetail': 'Appuyer pour le détail',
    'recap.grades.detailBack': 'Retour au parcours des grades',
    'recap.grades.detailPathsTitle': 'Tes voies — où tu en es',
    'recap.grades.detailPathRemaining': '{{n}} restants',
    'recap.grades.detailPathE': 'Polyvalence (≥ 70 % sur A, B, C et D)',
    'recap.grades.detailPathEProgress':
      'Axe le plus en retard : {{pct}} % (objectif 70 % sur chaque voie)',
    'recap.grades.detailGateNextTitle': 'Frontière suivante : {{grade}}',
    'recap.grades.detailStatusMerited': 'Grade mérité obtenu',
    'recap.grades.detailStatusProgression': 'Grade de progression (niveau)',
    'recap.grades.detailStatusBoth': 'Progression & grade mérité',
    'recap.grades.detailStatusBlocked': 'Niveau OK — preuve d’activité manquante',
    'recap.grades.detailStatusFuture': 'Grade à venir',
    'recap.grades.detailXpLine': '{{xp}} XP cumulés · Niveau {{level}}',
    'recap.grades.detailTiersTitle': 'Paliers (niveau & XP)',
    'recap.grades.detailTiersHint':
      'Les paliers I / II / III se débloquent uniquement avec ton niveau Sport (XP totale).',
    'recap.grades.detailTierReq': 'Niv. {{n}} · {{xp}} XP',
    'recap.grades.detailNextTier': 'Prochain palier ici : niveau {{n}} ({{xp}} XP cumulés)',
    'recap.grades.detailXpRemaining': '{{left}} XP restants',
    'recap.grades.detailTiersMax': 'Tous les paliers de ce grade sont débloqués par le niveau.',
    'recap.grades.detailNovice':
      'Grade de départ : aucune épreuve. Pour le grade Adepte, vois la fiche Adepte (niveau + preuve d’activité).',
    'recap.grades.detailGateTitle': 'Accès au grade (grade mérité)',
    'recap.grades.detailGateHint':
      'En plus du niveau minimum, une voie A, B, C, D ou E (70 % partout) valide le passage.',
    'recap.grades.detailLevelXp': '{{xp}} XP cumulés requis',
    'recap.grades.detailNextGrade': 'Grade suivant',
    'sport.grades.novice': 'Novice',
    'sport.grades.adepte': 'Adepte',
    'sport.grades.disciple': 'Disciple',
    'sport.grades.athlete': 'Athlète',
    'sport.grades.champion': 'Champion',
    'sport.grades.elite': 'Élite',
    'sport.grades.maitre': 'Maître',
    'sport.grades.grand_maitre': 'Grand Maître',
    'sport.grades.olympien': 'Olympien',
    'sport.grades.parangon': 'Parangon',
    'sport.grades.palier': 'Palier {{roman}}',
    'sport.grades.levelShort': 'Niveau {{level}}',
    'sport.grades.levelWord': 'Niveau',
    'sport.grades.progressionLabel': 'Progression',
    'sport.grades.meritedLabel': 'Grade mérité',
    'sport.grades.meritedSameShort': 'identique à la progression',
    'recap.tendances.records': 'Records course',
    'recap.tendances.peak': 'pic',
    'recap.tendances.noRecords': 'Aucun record course enregistré.',
    'recap.snapshot.regularity': 'Régularité',
    'recap.snapshot.running': 'Course',
    'recap.snapshot.volume': 'Volume kg×reps',
    'recap.snapshot.status': 'Statut',
    'recap.snapshot.editQuiz': 'Mettre à jour',
    'recap.snapshot.topZones': 'Zones les plus sollicitées',
    'recap.snapshot.quizIncompleteHint':
      'Complète le questionnaire pour affiner programmes et conseils.',
    'recap.sessions.journalTitle': 'Journal des séances',
    'recap.sessions.journalSubtitle': 'Historique chronologique — muscu, endurance et circuits sur la période.',
    'recap.sessions.type.running': 'Course',
    'recap.sessions.type.swimming': 'Natation',
    'recap.sessions.type.boxing': 'Boxe',
    'recap.sessions.type.jumprope': 'Corde',
    'recap.sessions.type.pushups': 'Pompes',
    'recap.sessions.type.gainage': 'Gainage',
    'recap.sessions.type.strength': 'Muscu',
    'recap.sessions.type.circuit': 'Circuit',
    'recap.sessions.filterAll': 'Tout',
    'recap.sessions.emptyPeriod': 'Aucune séance enregistrée sur cette période.',
    'recap.sessions.loadMore': 'Afficher plus',
    'recap.bodyView.frontLow': 'Face ¾ · contre-plongée (buste)',
    'recap.bodyView.front': 'Face',
    'recap.bodyView.frontHighWide': 'Face · reculée',
    'recap.bodyView.frontWideHang': 'Face · ligne tendue',
    'recap.bodyView.backLower': 'Dos · mollets/arrière cuisse',
    'recap.bodyView.side': 'Profil',
    'recap.bodyView.top': 'Dessus',
    'recap.bodyView.back': 'Dos',
    'recap.bodyHint':
      'Vue : boutons ci-dessus · glisser pour orienter · molette ou pincer pour zoomer · rotation automatique',
    'recap.legendIntro':
      'Échelle relative à la période sélectionnée : les couleurs sont réparties selon tes écarts réels (et non des seuils figés). Charge affichée = musculation (reps pondérées, decay) + part cardio.',
    'recap.legendSpectrumTitle': 'Continuum de charge (nuances)',
    'recap.legendSpectrumCaption':
      'Le dégradé correspond à la même logique que le corps 3D : beaucoup de teintes intermédiaires, donc deux zones à scores proches ne se confondent pas.',
    'recap.legendSpectrumEnds': 'Gauche : faible — droite : forte (toujours relatif à ta période). Au-delà : surcharge relative (violet / sombre).',
    'recap.legendSpectrumAria': 'Dégradé de la charge musculaire relative sur la période',
    'recap.legend.level.midTransition': '↔ Nuance entre deux paliers voisins',
    'recap.legend.level.rest': 'Gris clair — repos / aucune sollicitation',
    'recap.legend.level.veryLow': 'Bleu froid — très faible stimulation',
    'recap.legend.level.undertrained': 'Bleu — sous-entraînement',
    'recap.legend.level.light': 'Vert clair — activation légère',
    'recap.legend.level.optimal': 'Vert — stimulation optimale',
    'recap.legend.level.moderateHigh': 'Jaune — volume modéré élevé',
    'recap.legend.level.high': 'Orange clair — forte sollicitation',
    'recap.legend.level.nearOverload': 'Orange — proche surcharge',
    'recap.legend.level.overload': 'Rouge clair — surcharge',
    'recap.legend.level.severe': 'Rouge — très forte surcharge',
    'recap.legend.level.overtraining': 'Violet — surentraînement probable',
    'recap.legend.level.critical': 'Rouge très sombre — zone critique (prudence)',
    'recap.legendRecoveryTitle': 'Récupération (par zone)',
    'recap.legendRecovery.ready': 'Prêt à solliciter',
    'recap.legendRecovery.inProgress': 'En récupération',
    'recap.legendRecovery.fatigued': 'Fatigue élevée — éviter volume intense',
    'recap.loadSummary':
      'Charge affichée = musculation (pondérée, decay {{lambda}}/j) + {{cardioPct}} % du cardio plafonné par zone.',
    'recap.dominant': 'Zone la plus travaillée en volume (reps cochées / parts) : {{label}}',
    'recap.assessment.title': 'Synthèse profil, niveau & habitudes',
    'recap.assessment.subtitle':
      'Un seul regard : entraînement, corps, nutrition (si saisie) et score indicatif ; courbes sur 84 j. Les remarques sont des pistes à partir de tes données — pas un avis médical.',
    'recap.assessment.badge': 'Profil',
    'recap.assessment.maturity': 'Historique riche (~{{pct}} % du plafond “données”)',
    'recap.assessment.userFallback': 'Utilisateur',
    'recap.assessment.identity': 'Identité',
    'recap.assessment.latestWeight': 'Dernier poids',
    'recap.assessment.bodyFat': 'Graisse corp.',
    'recap.assessment.quizEstimate': 'estim. quiz',
    'recap.assessment.lifetimeReps': 'Reps cumulées (app)',
    'recap.assessment.scoreHint':
      'Composante principale : régularité récente ; rendements décroissants au-delà de gros volumes.',
    'recap.assessment.chartWeight': 'Évolution du poids (impédance / mensurations)',
    'recap.assessment.chartWeightAxis': 'Poids',
    'recap.assessment.chartEmptyWeight':
      'Aucune pesée sur cette période — ajoute une mesure (Suivi corporel).',
    'recap.assessment.chartWeightFoot':
      'Entre deux pesées, la courbe prolonge la dernière valeur connue.',
    'recap.assessment.chartReps': 'Reps musculation par jour',
    'recap.assessment.chartRepsAxis': 'Reps / jour',
    'recap.assessment.chartEmptyReps': 'Pas encore de reps enregistrées.',
    'recap.assessment.chartRepsFoot': 'Total reps cochées (+ pompes endurance) par jour calendaire · {{d}} derniers jours.',
    'recap.assessment.horizonShort': 'Ce que tu as fait',
    'recap.assessment.horizonMedium': 'Ce que ça change',
    'recap.assessment.horizonLong': 'Ce qui a évolué',
    'recap.assessment.journey': 'Début du suivi',
    'recap.assessment.tenure': '{{days}} jours depuis la première activité enregistrée (ou date figée).',
    'recap.assessment.window': 'Fenêtre récente',
    'recap.assessment.activeDays':
      '{{n}} jours avec activité · objectif indicatif ~{{exp}} séances (selon quiz & fenêtre récente)',
    'recap.assessment.regularity': 'Régularité vs objectif : {{pct}} %',
    'recap.assessment.program': 'Programme',
    'recap.assessment.sessionAlignTitle': 'Prévu vs réalisé (séances & séries du jour)',
    'recap.assessment.sessionAlignLineAvg':
      'Moyenne prévu / réalisé (charge) : {{score}} % · {{scored}} jour(s) analysé(s) sur {{plan}} où une séance était prévue (séries/reps du jour incluses).',
    'recap.assessment.sessionAlignPartial':
      'Au moins {{plan}} jour(s) avec séance prévue sur la fenêtre : données insuffisantes pour une moyenne fiable (charges / reps).',
    'recap.assessment.sessionOverrides':
      '{{d}} jour(s) avec adaptations séries/reps · {{t}} exercice(s) touché(s).',
    'recap.assessment.sessionOverridesNone': 'Aucune adaptation « séries/reps du jour » sur cette fenêtre.',
    'recap.assessment.loadBlock': 'Charge (kg × reps)',
    'recap.assessment.weightedDays': '{{n}} jours avec au moins une charge saisie',
    'recap.assessment.volumeSum': 'Volume total sur ces jours-là : {{v}} (kg×reps)',
    'recap.assessment.avgVolume': 'Moyenne par jour « avec poids » : {{v}}',
    'recap.assessment.loadOnlyWeightedDays':
      'Les jours sans charge enregistrée sont exclus de ces moyennes de volume.',
    'recap.assessment.repsBlock': 'Reps et complexité',
    'recap.assessment.totalReps': '{{n}} reps (musculation / coché) sur la fenêtre',
    'recap.assessment.avgRepsPerDay': 'Moyenne par jour avec reps : {{n}}',
    'recap.assessment.avgDifficulty': 'Difficulté moyenne (référentiel) : {{d}} / 5',
    'recap.assessment.noDifficulty': 'Peu d’exercices avec difficulté renseignée dans la base.',
    'recap.assessment.quizHeading': 'Quiz profil ({{done}} / {{total}})',
    'recap.assessment.suggestions': 'Suggestions',
    'recap.assessment.predictions': 'Pistes',

    'recap.analyse.cardioLineKm': '{{km}} km · {{n}} sortie(s) fusionnées.',
    'recap.analyse.cardioLineJump': 'Corde : {{n}} sauts sur la période.',
    'recap.analyse.calJustified': '{{n}} jour(s) justifié(s) sur la période.',
    'recap.analyse.calFullDays': '{{n}} jour(s) à 100 % complétion.',
    'recap.analyse.calChallenge': 'Défi actif : {{title}}.',
    'recap.analyse.kpiRunning': 'Course (période)',
    'recap.analyse.kpiStreak': 'Série entraînement',
    'recap.analyse.kpiStreakBest': 'Record {{n}} j',
    'recap.analyse.kpiChallenges': 'Défis actifs',
    'recap.analyse.kpiGtg': 'GTG',
    'recap.analyse.kpiActiveKcal': 'Kcal actives',
    'recap.analyse.alerts': 'Points d’attention',
    'recap.analyse.quizIncomplete':
      'Questionnaire profil incomplet — complète-le pour affiner les conseils.',
    'recap.analyse.pillarCardio': 'Cardio & défis',
    'recap.analyse.pillarCalendar': 'Calendrier & défis',
    'recap.analyse.noCardioData': 'Peu de cardio enregistré sur cette période.',
    'recap.analyse.noCalendarData': 'Coche des séances pour alimenter le calendrier.',
    'recap.analyse.filterAll': 'Toutes',
    'recap.analyse.loadingInsights': 'Préparation des analyses…',
    'recap.analyse.emptyWindow': 'Pas assez de signal fiable sur cette fenêtre.',
    'recap.analyse.cardioBlock': 'Course & cardio',
    'recap.analyse.bestRuns': 'Meilleures sorties (distance)',
    'recap.analyse.unnamedExercise': 'Mouvement non identifié',
    'recap.analyse.periodStats': 'Statistiques de la période',
    'recap.analyse.bestMonths': 'Meilleurs mois (sur la période)',
    'recap.analyse.topExercises': 'Exercices les plus travaillés (reps)',
    'recap.analyse.bestStreak': 'Meilleure série',
    'recap.analyse.topMuscles': 'Zones les plus sollicitées',
    'recap.analyse.periodHighlights.title': 'Récap sur la période',
    'recap.analyse.periodHighlights.empty': 'Pas assez de données sur cette période.',
    'recap.analyse.noWeight': 'Ajoute une pesée (Suivi corporel) pour ancrer la tendance de poids.',
    'recap.benchmark.title': 'Repères & comparaisons',
    'recap.benchmark.subtitle':
      'Votre profil comparé aux standards course, street workout et population — pas seulement des chiffres bruts.',
    'recap.benchmark.hint':
      'Estimations locales basées sur vos données Momentum et des repères sportifs publics. Cliquez sur une carte pour le détail.',
    'recap.programCoach.signalsExtra': 'Signaux programme détaillés',
    'recap.enrichment.pushPull': 'Push / Pull (reps)',
    'recap.enrichment.adherenceItems': 'Adhérence items',
    'recap.enrichment.weightDelta': 'Évolution poids',
    'recap.enrichment.weightLatest': 'Dernière : {{v}} kg',
    'recap.enrichment.dowAdherence': 'Complétion par jour de semaine',
    'recap.enrichment.muscleShare': 'Répartition musculaire (reps)',
    'recap.enrichment.feedbackAggregate': 'Feedbacks séance (moyennes)',
    'recap.enrichment.feedbackCount': '{{n}} séances renseignées',
    'recap.enrichment.feedback.ressenti': 'Ressenti',
    'recap.enrichment.feedback.difficulte': 'Difficulté',
    'recap.enrichment.feedback.motivation': 'Motivation',
    'recap.enrichment.feedback.sommeil': 'Sommeil (feedback)',

    'recap.programCoach.title': 'Analyse du programme',
    'recap.programCoach.vision': 'Vision coach',
    'recap.programCoach.musclePlan': 'Répartition musculaire (plan hebdo)',
    'recap.programCoach.pushPullRatio': 'Ratio push/pull planifié : {{ratio}}',
    'recap.programCoach.levelStructural': 'Structure & équilibre',
    'recap.programCoach.levelProgression': 'Progression réelle',
    'recap.programCoach.levelRecovery': 'Récupération',
    'recap.programCoach.levelTrends': 'Tendances détectées',
    'recap.programCoach.levelCompliments': 'Points positifs',
    'recap.programCoach.levelRecommendations': 'Recommandations',
    'recap.programCoach.noProgram': 'Active un programme pour cette analyse.',
    'recap.programCoach.noProgression': 'Coche tes séances pour comparer prévu vs réalisé.',
    'recap.programCoach.noRecovery': 'Connecte Garmin ou saisis feedback pour enrichir.',
    'recap.programCoach.noTrends': 'Pas assez de données croisées sur la période.',
    'recap.programCoach.noCompliments': 'Continue à t’entraîner — les compliments viendront avec la régularité.',
    'recap.programCoach.noRecommendations': 'Programme déjà bien calibré sur les données actuelles.',

    'recap.crossCoach.badge': 'Coach',
    'recap.crossCoach.title': 'Synthèse corps · entraînement · nutrition',
    'recap.crossCoach.subtitle':
      'Vue transversale et messages priorisés à partir de tes saisies locales (pas un avis médical).',
    'recap.crossCoach.loadingChip': 'Nutrition en chargement…',
    'recap.crossCoach.loadingGarminChip': 'Garmin en chargement…',
    'recap.crossCoach.pillar.training': 'Entraînement',
    'recap.crossCoach.pillar.body': 'Corps',
    'recap.crossCoach.pillar.nutrition': 'Nutrition',
    'recap.crossCoach.pillar.trainingLine':
      '{{days}} jours avec activité · {{reps}} reps sur la fenêtre · volume (kg×reps) total : {{vol}}',
    'recap.crossCoach.pillar.distinctExercisesLine':
      'Exercices du programme distincts cochés sur la fenêtre récente : ~{{n}}',
    'recap.crossCoach.pillar.bodyLine.weight': 'Dernière pesée sur la fenêtre : {{w}} kg',
    'recap.crossCoach.pillar.bodyLine.none': 'Pas de pesée récente dans cette fenêtre.',
    'recap.crossCoach.pillar.nutritionLine.loading': 'Chargement du journal nutrition…',
    'recap.crossCoach.pillar.nutritionLine.days': '{{n}} jour(s) avec au moins un repas enregistré sur la fenêtre',
    'recap.crossCoach.pillar.nutritionLine.empty': 'Aucun repas enregistré sur cette fenêtre.',
    'recap.crossCoach.gapsTitle': 'Pour affiner la lecture',
    'recap.crossCoach.gap.quiz': 'Complète le quiz profil pour caler objectifs et régularité.',
    'recap.crossCoach.gap.nutrition_empty': 'Programme nutrition actif mais journal vide sur 28 j.',
    'recap.crossCoach.gap.body_weight': 'Ajoute une pesée (Suivi corporel) pour ancrer la tendance poids.',
    'recap.crossCoach.disclaimer':
      'Tout ceci est calculé localement à partir de tes saisies ; pour un avis nutritionnel ou médical, vois un·e pro.',
    'recap.crossCoach.remarksHeading': 'Remarques',
    'recap.crossCoach.insight.quizIncomplete':
      'Le quiz profil est encore incomplet ({{done}} / {{total}}) : quand tu auras 5 minutes, ça ajuste objectifs et ton des messages.',
    'recap.crossCoach.insight.logMealsWhenProgram':
      'Tu as un programme nutrition : quelques jours de repas notés suffisent pour voir si tu colles à ton plan.',
    'recap.crossCoach.insight.logMealsWhenProgramWithTraining':
      'Tu t’entraînes bien en ce moment mais le journal nutrition est vide : même 2–3 jours de saisie aident à voir si l’énergie suit la charge.',
    'recap.crossCoach.insight.tryMealsForTrainingContext':
      'Sans programme nutrition, tu peux quand même noter des repas de temps en temps : ça donne du contexte à côté de tes séances.',
    'recap.crossCoach.insight.weekMoreActive':
      'Belle semaine : {{current}} jours avec activité, un cran au-dessus de ce que tu faisais en moyenne sur les semaines d’avant (environ {{priorAvg}}).',
    'recap.crossCoach.insight.weekLessActive':
      'Cette semaine est un peu plus calme ({{current}} j. actifs) que ta moyenne récente (≈ {{priorAvg}}) : parfois c’est voulu (récup, emploi du temps) — pas besoin de la dramatiser.',
    'recap.crossCoach.insight.weekLiftVolumeModerate':
      'Volume avec charges un peu plus haut que d’habitude sur les 7 derniers jours : garde un œil sur la fatigue et le sommeil.',
    'recap.crossCoach.insight.weekLiftVolumeStrong':
      'Volume avec charges clairement au-dessus de tes semaines précédentes : si ça s’enchaîne, prévois du facile ou du repos actif.',
    'recap.crossCoach.insight.weekLiftVolumeVeryStrong':
      'Gros pic de volume avec charges vs tes semaines d’avant : priorise récup, hydratation et sommeil plutôt que d’ajouter encore.',
    'recap.crossCoach.insight.repsWeekStrongerVsRecentWeeks':
      'Cette semaine tu enchaînes plus de reps muscu que sur les blocs précédents de la fenêtre : bon signal si le corps suit.',
    'recap.crossCoach.insight.repsWeekQuieterVsRecentWeeks':
      'Moins de reps muscu cette semaine que sur les semaines précédentes de la fenêtre : ça peut être une phase légère ou un créneau manquant — à voir avec ton ressenti.',
    'recap.crossCoach.insight.sportUpNutritionAligned':
      'En parallèle : activité en hausse et apports plutôt proches de tes calories cibles (~{{meanPct}} % en moyenne).',
    'recap.crossCoach.insight.planCheckStreak':
      'Tu coches le plan repas depuis {{days}} jours d’affilée : bon ancrage sur le prévu.',
    'recap.crossCoach.insight.planChecksBuilding':
      '{{leaves}} coches « plan » sur {{days}} jour(s) : ça aide à suivre sans tout saisir au gramme.',
    'recap.crossCoach.insight.regularityLow':
      'Ta régularité est en dessous de l’objectif indicatif du quiz ({{pct}} %) : souvent, deux créneaux fixes par semaine changent tout.',
    'recap.crossCoach.insight.sessionLoadGap':
      'Sur les séances où on peut comparer prévu et réalisé, tu es assez loin du plan (ordre de grandeur {{score}} % en moyenne) : coche charges et reps quand tu peux, ça rend la lecture plus juste.',
    'recap.crossCoach.insight.sessionLoadGood':
      'Bon alignement prévu / réalisé récent (~{{score}} %) : tes séries adaptées reflètent bien ce que tu fais.',
    'recap.crossCoach.insight.weightDown28':
      'Poids en baisse d’environ {{delta}} kg sur les mesures récentes (fenêtre Récap) : croise avec apports et intensité sans tirer des conclusions trop hâtives.',
    'recap.crossCoach.insight.weightUp28':
      'Poids en hausse d’environ {{delta}} kg sur les mesures récentes : normal en masse ; à contextualiser avec ton objectif.',
    'recap.crossCoach.insight.addWeighIn':
      'Pas de pesée sur la fenêtre : un point régulier (ex. une fois/semaine) suffit pour voir une tendance.',
    'recap.crossCoach.insight.firstMealsLogged':
      'Déjà {{days}} jour(s) de repas enregistrés sur 28 j : continue ainsi pour voir stabilité et écarts.',
    'recap.crossCoach.insight.nutritionProgramBuilding':
      'Programme nutrition + journal qui se remplit : tu peux te concentrer sur des ajustements petits mais réguliers.',
    'recap.crossCoach.insight.complianceStrong':
      'Scores de conformité moyens plutôt bons (~{{score}} / 100) sur les jours suivis récemment.',
    'recap.crossCoach.insight.complianceLow':
      'Conformité moyenne plus basse (~{{score}} / 100) sur les jours suivis ; vérifier faim, timings ou objectifs peut aider.',
    'recap.crossCoach.insight.calorieVariance':
      'Écarts caloriques jour à jour parfois marqués : une structure de repas simple réduit les yo-yos sans rigidité excessive.',
    'recap.crossCoach.insight.gtgBeneficialRhythm':
      'Tu pratiques le Grease the Groove ({{days}} j. sur 28, ~{{reps}} reps cumulées) : fréquence nerveuse sans grosse fatigue — un bon complément si tu veux monter en tractions/dips/pompes sans casser la course.',
    'recap.crossCoach.insight.gtgPlanHalfPlus':
      '{{days}} jours où tu as atteint au moins la moitié de ton plan GTG : régularité intelligente, sans obligation de tout cocher chaque fois.',
    'recap.crossCoach.insight.gtgFullDays':
      '{{days}} journées GTG complètes récemment — belle constance. Si ça reste facile plusieurs jours d’affilée, tu peux envisager +1 rep par série.',
    'recap.crossCoach.insight.gtgLightTouch':
      'Quelques touches GTG cette période ({{days}} j.) : c’est déjà utile, et ce n’est pas obligatoire tous les jours — l’idée est la qualité du geste, pas le volume.',
    'recap.crossCoach.insight.gtgRecoveryFriendly':
      'GTG actif cette semaine en parallèle d’une bonne activité cardio : les mini-séries légères encaissent bien si tu ne pousses pas à l’échec.',
    'recap.crossCoach.insight.gtgOptionalExplore':
      'Le Grease the Groove (Défis) peut aider tractions/dips/pompes avec très peu de fatigue — option intéressante si tu veux tester, sans pression.',
    'recap.crossCoach.insight.gtgAdjustVolume':
      'Tu coches parfois le GTG mais rarement la moitié du plan : peut-être trop de créneaux ou d’exercices — vise 4–6 mini-séries faciles plutôt que tout attraper d’un coup.',
    'recap.crossCoach.insight.trainingProgramAnchored':
      'Bonne trajectoire vs ton planning (~{{pct}} % des jours de séance touchés récemment).',
    'recap.crossCoach.insight.keepLogging':
      'Continue d’alimenter le journal (sport ou repas ou poids) : plus les données sont complètes, plus les synthèses deviennent pertinentes.',
    'recap.crossCoach.insight.startAnyPillar':
      'Ajoute une activité ou une pesée ou un repas : dès qu’une colonne avance, le Récap peut te parler avec plus de précision.',

    'recap.crossCoach.insight.firstNutritionJournalDay':
      'Premier jour de repas enregistré avec ton programme nutrition : bravo, une courte série suffit déjà pour voir une tendance.',
    'recap.crossCoach.insight.weekStepsUpModerate':
      'Selon Garmin, tu marches un peu plus qu’en moyenne sur tes semaines précédentes : ça complète bien l’entraînement « salle ».',
    'recap.crossCoach.insight.weekStepsUpStrong':
      'Grosse semaine côté pas Garmin par rapport à ton habitude : utile si tu vises l’activité globale ; pense à la récup si tu cumules avec la muscu.',
    'recap.crossCoach.insight.weekFewerSteps':
      'Un peu moins de pas que d’habitude selon Garmin — souvent lié au rythme de travail, à la météo ou à une semaine plus « canapé » ; ce n’est pas une note.',
    'recap.crossCoach.insight.stepsAndTrainingUp':
      'En parallèle : pas Garmin en hausse et plus de jours actifs dans Momentum ces derniers jours — mouvements complémentaires, pas forcément la même cause.',
    'recap.crossCoach.insight.garminStressSleepLoad':
      'Sur des jours échantillonnés Garmin : stress moyen ~{{stress}} et sommeil ~{{sleep}} h — utile comme « charge globale », à croiser avec ressenti (indicatif).',
    'recap.crossCoach.insight.seriesOverridesMany':
      '{{days}} jour(s) avec adaptations « séries/reps » sur la fenêtre · {{touches}} ligne(s) d’exo touchées : ton prévu reflète bien tes marges.',
    'recap.crossCoach.insight.distinctExercisesRich':
      '~{{n}} mouvements du programme touchés récemment : variété raisonnable si ta récupération suit.',
    'recap.crossCoach.insight.weightTrendMatchesLeanGoal':
      'Ton objectif « sec / tonique » va dans le sens d’une baisse de poids mesurée (~{{delta}} kg sur la fenêtre) — contextualise fatigue et apports avant de changer quoi que ce soit.',
    'recap.crossCoach.insight.weightTrendMassGoal':
      'Ton objectif « musclé / défini » cadre mieux avec une légère hausse (~{{delta}} kg) si entraînement et apports suivent tes repères.',
    'recap.crossCoach.insight.quizCardioPriority':
      'Ton quiz indique un focus cardio : même deux créneaux courts réguliers améliorent la condition sans grignoter sur la récup muscu.',
    'recap.crossCoach.insight.quizUpperLowerFocus':
      'Priorité haut ou bas du corps notée au quiz : alterner blocs ciblés et journées complètes aide souvent à progresser sans surcharge.',
    'recap.crossCoach.insight.weightDown7':
      '~{{delta}} kg sur les 7 derniers j selon tes pesées : signal court à confirmer sur 2–3 semaines avant d’interpéter trop vite.',
    'recap.crossCoach.insight.weightUp7':
      '~{{delta}} kg sur les 7 derniers j : utile comme photo instantanée ; garde au moins un point hebdo régulier pour la tendance.',
    'recap.crossCoach.insight.quietSportRecentDays':
      'Dernière séance suivie il y a ~{{days}} jours alors que tu as déjà une historique dans l’app : un léger créneau planifié suffit pour relancer.',

    'recap.muscleGroup.chest': 'Pectoraux',
    'recap.muscleGroup.back': 'Dos',
    'recap.muscleGroup.shoulders': 'Épaules',
    'recap.muscleGroup.biceps': 'Biceps',
    'recap.muscleGroup.triceps': 'Triceps',
    'recap.muscleGroup.forearms': 'Avant-bras',
    'recap.muscleGroup.neck': 'Cou',
    'recap.muscleGroup.adductors': 'Adducteurs',
    'recap.muscleGroup.glutes': 'Fessiers',
    'recap.muscleGroup.legs': 'Jambes',
    'recap.muscleGroup.quads': 'Quadriceps',
    'recap.muscleGroup.hamstrings': 'Ischio-jambiers',
    'recap.muscleGroup.calves': 'Mollets',
    'recap.muscleGroup.tibialis_anterior': 'Tibial antérieur',
    'recap.muscleGroup.core': 'Gainage / tronc',
    'recap.muscleGroup.full_body': 'Corps entier',

    'anatomy.bank.sectionTitle': 'Vue anatomique',
    'anatomy.bank.noMappedMuscles':
      'Aucune zone du modèle 3D ne correspond aux libellés de cette fiche. Tu peux affiner les noms dans la base ou le mapping fine → groupe.',
    'anatomy.bank.viewHintExercise':
      'Rouge : zones principales · orange : secondaires. La vue par défaut suit le dos / la face selon les muscles listés.',
    'anatomy.bank.viewHintStretch':
      'Bleu foncé : zones principales · bleu : secondaires. La vue par défaut suit le dos / la face selon les zones listées.',
    'anatomy.bank.fallbackBodyHint':
      'Aucun muscle ne correspond encore au maillage 3D : affichage du corps entier. Tu peux affiner les libellés dans la base.',

    'recap.zones.title': 'Détail par zone musculaire',
    'recap.zones.intro':
      'Scores du moteur Récap + reps cochées (même source que le calendrier / saisie). Jambes découpées en quadriceps / ischio / mollets / tibial antérieur ; course et corde répartissent la charge cardio selon le type de séance, l’allure et la durée. Teintes des cartes = volume relatif + charge relative (cohérent avec les couleurs par zone du modèle 3D lorsque le maillage est mappé).',
    'recap.zones.section.upper': 'Haut du corps & tronc',
    'recap.zones.section.arms': 'Bras',
    'recap.zones.section.legs': 'Jambes',
    'recap.zones.section.poly': 'Global / polyarticulaire',
    'recap.zones.detail.chest': 'Pectoraux (global) — pecs serré / incliné / écartés dans ce même score.',
    'recap.zones.detail.back':
      'Dos : trapèzes, dorsaux, rhomboïdes, érecteurs (une charge agrégée « dos » + tirages / rowing).',
    'recap.zones.detail.shoulders':
      'Épaules / deltoïdes (antérieur, latéral, postérieur) ; avant-bras sollicités surtout avec tirages et curls.',
    'recap.zones.detail.core': 'Gainage, abdos, obliques — tout ce qui est mappé « tronc / core » dans le programme.',
    'recap.zones.detail.biceps': 'Biceps et brachial antérieur (même groupe de charge).',
    'recap.zones.detail.triceps': 'Triceps (long, latéral, médial) regroupés.',
    'recap.zones.detail.forearms': 'Avant-bras — poignet, prise, extenseurs / fléchisseurs.',
    'recap.zones.detail.neck': 'Cou — SCM, splénius, isométriques cervicaux.',
    'recap.zones.detail.adductors': 'Adducteurs — face interne cuisse, sumo, Copenhagen.',
    'recap.zones.detail.quads':
      'Quadriceps (vaste interne / externe / droit) — course, squats, sauts ; répartition cardio selon type de séance (ex. fractionné > fondamental).',
    'recap.zones.detail.hamstrings':
      'Ischio-jambiers — chaîne postérieure ; plus sollicités sur les sorties longues et le rythme modéré que sur sprints très courts.',
    'recap.zones.detail.glutes': 'Fessiers — extension de hanche, hip thrust, sprint.',
    'recap.zones.detail.calves':
      'Mollets (jumeaux / soléaire) — impulsions, corde à sauter, stabilisation en course.',
    'recap.zones.detail.tibialis_anterior':
      'Tibial antérieur — dorsiflexion et contrôle à l’attaque du pied ; davantage sollicité en course rapide/fractionnée selon allure et durée.',
    'recap.zones.detail.fullBody':
      'Burpees, circuits, mouvements multi-articulaires — charge « poly » ; le chiffre ci-dessous est le total de toutes les reps muscu cochées (sans double compte).',
    'recap.zones.loadDisplay': 'Charge affichée',
    'recap.zones.strength': 'Muscu (decay)',
    'recap.zones.cardioRaw': 'Cardio brut',
    'recap.zones.recoveryLabel': 'Lecture récup',
    'recap.zones.recovery.ready': 'Prêt à solliciter',
    'recap.zones.recovery.inProgress': 'En récupération',
    'recap.zones.recovery.fatigued': 'Fatigue élevée',
    'recap.zones.volumeCheckedTitle': 'Volume coché',
    'recap.zones.cardioMinutesTitle': 'Sollicitation cardio',
    'recap.zones.cardioMinutesValue': '{{m}} min ({{pct}}%)',
    'recap.zones.repsChecked': 'Volume coché (arrondi)',
    'recap.zones.repsPartsHint':
      'Somme des reps (ou secondes de gainage) des exos cochés sur la période, répartie entre les groupes du référentiel Exercices (parts si plusieurs muscles).',
    'recap.zones.topFromProgram': 'Exercices (réf. onglet Exercices)',
    'recap.zones.exerciseLine': '{{name}} · {{n}} {{unit}}',
    'recap.zones.unitReps': 'reps (parts)',
    'recap.zones.unitSeconds': 's gainage (parts)',
    'recap.zones.fullBodyVolumeTitle':
      'Total reps muscu cochées sur la période (une fois par série, toutes zones confondues).',
    'recap.zones.fullBodyVolumeFoot':
      'Les autres cartes affichent des parts réparties selon les muscles de l’onglet Exercices ; ici = somme brute des reps (hors gainage secondes).',
    'recap.zones.endurancePushupsExercise': 'Pompes (saisie Endurance)',
    'recap.zones.endurancePushupsSplitLine':
      '{{total}} pompes · {{parts}} sur cette zone ({{pct}} % du volume pompes Endurance)',
    'recap.zones.endurancePushupsSplitTitle':
      'Toutes les pompes saisies en Endurance sont comptées : le Récap répartit chaque pompe entre pecs, triceps, épaules et tronc (comme pour la charge cardio). Le détail à droite = part de ce total pour cette carte.',
    'recap.zones.unmappedExerciseName':
      'Exercice (hors programme actuel) — voir calendrier ou onglet Exercices',

    'recap.endurance.title': 'Endurance & cardio saisis',
    'recap.endurance.intro':
      'Résumé des séances enregistrées dans l’onglet Endurance (filtré sur la même période que le Récap).',
    'recap.endurance.empty': 'Aucune séance d’endurance sur cette période.',
    'recap.endurance.activity.running': 'Course',
    'recap.endurance.activity.jumprope': 'Corde à sauter',
    'recap.endurance.activity.pushups': 'Pompes (sessions)',
    'recap.endurance.activity.swimming': 'Natation',
    'recap.endurance.activity.boxing': 'Boxe / sac',
    'recap.endurance.sumMinutes': '{{m}} min cumulées',
    'recap.endurance.sumKm': '{{km}} km cumulés',
    'recap.endurance.sumPushups': '{{n}} pompes cumulées',
    'recap.endurance.sumJumps': '{{n}} sauts cumulés',
    'recap.endurance.sumLoad': 'charge cal. ~{{n}}',
    'recap.endurance.row.km': '{{km}} km',
    'recap.endurance.row.min': '{{m}} min',
    'recap.endurance.row.runType': '· profil {{type}}',
    'recap.endurance.row.jumps': '{{n}} sauts',
    'recap.endurance.row.ropeType': '· mode {{type}}',
    'recap.endurance.row.pushups': '{{n}} pompes',

    'recap.challenges.title': 'Défis endurance',
    'recap.challenges.empty': 'Aucun défi pertinent sur cette période (ou pas encore créé).',
    'recap.challenge.unnamed': 'Défi sans nom',
    'recap.challenge.activity': 'Activité : {{type}}',
    'recap.challenge.status': 'statut {{s}}',
    'recap.challenge.goalPushups': '≥ {{n}} pompes',
    'recap.challenge.goalDuration': '≤ {{min}} min',
    'recap.challenge.goalDistance': '≥ {{km}} km',
    'recap.challenge.goalJumps': '≥ {{n}} sauts',
    'recap.challenge.noNumericGoal': 'Objectif libre (voir notes du défi)',
    'recap.challenge.lastDone': 'Dernière validation : {{date}}',
    
    // Finance
    'finance.title': 'Finance',
    'finance.subtitle': 'Gestion complète de vos finances personnelles',
    'finance.inDevelopment': 'En cours de développement',
    'finance.underDevelopment': 'En cours de développement',
    'finance.comingSoon': 'Bientôt disponible',
    'finance.subTabs.dashboard': 'Dashboard',
    'finance.subTabs.bourse': 'Bourse',
    'finance.subTabs.budget': 'Budget Personnel',
    'finance.subTabs.investissements': 'Investissements Divers',
    'finance.subTabs.smartShopping': 'Smart Shopping',
    'finance.subTabs.planificateur': 'Planificateur',
    'finance.subTabs.calendrier': 'Calendrier',
    'finance.subTabs.synthese': 'Synthèse',
    'finance.subTabs.theorieRealite': 'Théorie vs Réalité',
    
    // Investissements Divers
    'finance.investissements.subTabs.dashboard': 'Dashboard Unifié',
    'finance.investissements.subTabs.or': 'Or Physique',
    'finance.investissements.subTabs.liquidites': 'Liquidités',
    'finance.investissements.subTabs.bourseCrypto': 'Bourse & Crypto',
    
    // Planificateur Financier
    'finance.planificateur.sections.repartition': 'Répartition Salaire',
    'finance.planificateur.sections.loisirs': 'Planification Loisirs',
    'finance.planificateur.sections.3ans': 'Planification 3 Ans',
    'finance.planificateur.sections.sync': 'Synchronisation',
    'finance.planificateur.repartition.title': 'Répartition Salaire',
    'finance.planificateur.repartition.loyer': 'Loyer',
    'finance.planificateur.repartition.or': 'Investissement Or',
    'finance.planificateur.repartition.bourse': 'Investissement Bourse',
    'finance.planificateur.repartition.cash': 'Cash Accumulation',
    'finance.planificateur.loisirs.title': 'Planification Loisirs',
    'finance.planificateur.3ans.title': 'Planification 3 Ans',
    'finance.planificateur.3ans.timeline': 'Timeline Interactive',
    'finance.planificateur.3ans.chargesFixes': 'Charges Fixes Mensuelles',
    'finance.planificateur.3ans.epargne': 'Épargne Loisirs Intelligente',
    'finance.planificateur.sync.title': 'Synchronisation Cross-Modules',
    
    // Budget Personnel
    'finance.budget.subTabs.dashboard': 'Dashboard',
    'finance.budget.subTabs.categories': 'Catégories',
    'finance.budget.subTabs.calendar': 'Calendrier',
    'finance.budget.revenus': 'Revenus',
    'finance.budget.depenses': 'Dépenses',
    'finance.budget.epargne': 'Épargne',
    'finance.budget.restant': 'Restant',
    'finance.budget.statut.maitrise': 'Maîtrisé',
    'finance.budget.statut.attention': 'Attention',
    'finance.budget.statut.depassement': 'Dépassement',
    'finance.budget.statut.critique': 'Critique',
    
    // HomePage
    'home.title.line1': 'N\'attends rien,',
    'home.title.line2': 'apprécie',
    'home.title.line3': 'tout.',
    'home.cta': 'COMMENCER L\'ENTRAÎNEMENT',
    
    // Settings
    'settings.title': 'Paramètres',
    'settings.language': 'Langue',
    'settings.language.description': 'Choisissez la langue de l\'interface',
    
    // Common
    'common.save': 'Enregistrer',
    'common.cancel': 'Annuler',
    'common.delete': 'Supprimer',
    'common.edit': 'Modifier',
    'common.close': 'Fermer',
    'common.loading': 'Chargement...',
    'common.error': 'Erreur',
    'common.success': 'Succès',
    'common.show': 'Afficher',
    'common.hide': 'Masquer',
    
    // Justifications
    'justification.maladie': 'Maladie',
    'justification.flemme': 'Flemme',
    'justification.pas_le_temps': 'Pas le temps',
    'justification.autre': 'Autre',
    'justification.title': 'Justifier l\'absence d\'activité',
    'justification.select_reason': 'Sélectionnez une raison',
    'justification.note': 'Note (optionnel)',
    'justification.note.placeholder': 'Ajoutez des détails...',
    'justification.monthly': 'Justifications du mois',
    
    // Calendar (vue calendrier & heatmap)
    'calendar.stats.reps_endurance': 'reps + endurance',
    'calendar.stats.total_time': 'temps total',
    'calendar.sessions': 'séances',
    // Libellés spécifiques au CalendarHeatmap
    'calendar.heatmap.viewModes.month': 'Mois',
    'calendar.heatmap.viewModes.year': 'Année',
    'calendar.heatmap.viewModes.streaks': 'Streaks',
    'calendar.heatmap.intensity': 'Intensité',
    'calendar.heatmap.showStats': 'Afficher les stats',
    'calendar.heatmap.hideStats': 'Masquer les stats',
    'calendar.heatmap.streaksAnalysis': 'Analyse des Streaks',
    'calendar.heatmap.monthlyJustifications': 'Justifications du mois :',
    'calendar.heatmap.yearSummary': 'Résumé {{year}}',
    'calendar.heatmap.bestMonth': 'Meilleur mois',
    'calendar.heatmap.bestDay': 'Meilleur jour',
    'calendar.heatmap.avgPerSession': 'Moyenne/séance',
    'calendar.heatmap.repsPerSession': 'reps par séance',
    'calendar.heatmap.intensityLabels.extreme': 'Extrême',
    'calendar.heatmap.intensityLabels.intense': 'Intense',
    'calendar.heatmap.intensityLabels.moderate': 'Modéré',
    'calendar.heatmap.intensityLabels.light': 'Léger',
    'calendar.heatmap.intensityLabels.rest': 'Repos',
    'calendar.heatmap.monthNames.january': 'Janvier',
    'calendar.heatmap.monthNames.february': 'Février',
    'calendar.heatmap.monthNames.march': 'Mars',
    'calendar.heatmap.monthNames.april': 'Avril',
    'calendar.heatmap.monthNames.may': 'Mai',
    'calendar.heatmap.monthNames.june': 'Juin',
    'calendar.heatmap.monthNames.july': 'Juillet',
    'calendar.heatmap.monthNames.august': 'Août',
    'calendar.heatmap.monthNames.september': 'Septembre',
    'calendar.heatmap.monthNames.october': 'Octobre',
    'calendar.heatmap.monthNames.november': 'Novembre',
    'calendar.heatmap.monthNames.december': 'Décembre',
    'calendar.heatmap.streaks.currentStreak': 'Streak actuel',
    'calendar.heatmap.streaks.longestStreak': 'Record personnel',
    'calendar.heatmap.streaks.longestStreakDesc': 'Plus long streak',
    'calendar.heatmap.streaks.consecutiveDays': 'Jours consécutifs',
    'calendar.heatmap.streaks.noStreak': 'Aucun streak en cours',
    
    // Stats
    'stats.current_streak': 'Streak actuel',
    'stats.longest_streak': 'Record personnel',
    'stats.justified_days': 'Jours justifiés',
    
    // Today
    'today.no_activity': 'Aucune activité enregistrée',
    'today.justify': 'Justifier l\'absence',
    
    // General
    'general.days': 'jours',
    'general.minutes': 'minutes',
    'general.reps': 'répétitions',

    // Books (fallback ancien système pour compatibilité / validation)
    'books.subtitle': 'Gère ta bibliothèque personnelle, tes sessions de lecture et tes sauvegardes — tout est stocké localement dans ton navigateur.',
    'books.pages': 'pages',
    'books.form.title': 'Titre du livre',
    'books.form.author': 'Auteur',
    'books.form.year': 'Année',
    'books.form.genre': 'Genre',
    'books.form.genre.placeholder': 'Ex : Science-Fiction, Essai...',
    'books.form.pages': 'Nombre de pages',
    'books.form.status': 'Statut',
    'books.form.coverUpload': 'Image de couverture (upload)',
    'books.form.shortSummary': 'Résumé court',
    'books.form.longSummary': 'Résumé détaillé',
    'books.form.score': 'Note perso (0–5 étoiles)',
    'books.form.score.help': 'Cette note est purement indicative et reste locale.',
    'books.status.inProgress': 'En cours',
    'books.status.completed': 'Terminé',
    'books.status.toRead': 'À lire',
    'books.status.abandoned': 'Abandonné',
    'books.status.paused': 'En pause',
    'books.actions.title': 'Actions',
    'books.actions.addBook': 'Ajouter le livre',
    'books.actions.updateBook': 'Mettre à jour le livre',
    'books.actions.cancelEdit': 'Annuler la modification',
    'books.actions.export': 'Exporter JSON',
    'books.actions.import': 'Importer JSON',
    'books.actions.editBook': 'Éditer',
    'books.actions.deleteBook': 'Supprimer',
    'books.actions.addSession': 'Ajouter session',
    'books.search.label': 'Recherche',
    'books.search.placeholder': 'Filtrer par titre ou auteur...',
    'books.hint.localStorage': 'Toutes les données sont stockées localement (localStorage). Tu peux les sauvegarder ou les restaurer via les boutons ci-dessus.',
    'books.sections.inProgress': 'Livres en cours',
    'books.sections.completed': 'Livres terminés',
    'books.sections.toRead': 'Livres à lire',
    'books.empty.inProgress': 'Aucun livre en cours pour le moment. Ajoute un livre avec le formulaire ci-dessus.',
    'books.empty.completed': 'Tu n’as pas encore marqué de livre comme terminé.',
    'books.empty.toRead': 'Tu n’as pas encore de livres marqués comme "À lire".',
    'books.detail.noTitle': 'Livre sans titre',
    'books.detail.noSelection': 'Aucun livre sélectionné',
    'books.detail.subtitle': 'Historique de lecture et statistiques pour ce livre.',
    'books.detail.subtitle.empty': 'Clique sur un livre dans les carrousels pour voir son détail et ajouter des sessions de lecture.',
    'books.detail.author': 'Auteur',
    'books.detail.genre': 'Genre',
    'books.detail.year': 'Année',
    'books.detail.pages': 'Pages',
    'books.detail.status': 'Statut',
    'books.detail.shortSummary': 'Résumé court',
    'books.detail.longSummary': 'Résumé détaillé',
    'books.detail.notes': 'Notes',
    'books.detail.noSelectionLong': 'Sélectionne un livre dans les listes ci-dessus pour voir ses détails, son historique de lecture et ajouter des sessions.',
    'books.stats.totalTime': 'Temps total de lecture',
    'books.stats.minutes': 'minutes',
    'books.stats.totalPages': 'Pages lues au total',
    'books.stats.sessionsCount': 'Nombre de sessions',
    'books.stats.avgPagesPerSession': 'Pages moyennes par session',
    'books.stats.avgDurationPerSession': 'Durée moyenne par session (minutes)',
    'books.stats.progress': 'Progression estimée du livre (%)',
    'books.stats.estimatedRemaining': 'Temps estimé restant',
    'books.sessions.listTitle': 'Sessions de lecture',
    'books.sessions.empty': 'Aucune session enregistrée pour le moment.',
    'books.sessions.addTitle': 'Ajouter une session de lecture',
    'books.sessions.date': 'Date',
    'books.sessions.duration': 'Durée (minutes)',
    'books.sessions.pages': 'Pages lues pendant la session',
    'books.sessions.note': 'Note (optionnel)',
    'books.sessions.addButton': 'Ajouter la session de lecture',
    'books.footer.info': 'Cette première version de l’onglet Livres implémente la gestion locale des livres et des sessions de lecture. Les fonctionnalités avancées décrites dans la documentation (sphère 3D, PDFs en IndexedDB, sauvegardes multi‑formats) pourront être ajoutées progressivement sans impacter le reste du site.',
    'books.assets.pdfAttached': 'PDF associé',
    'books.assets.noPdf': 'Aucun PDF associé',
    'books.assets.attachPdf': 'Joindre un PDF',
    'books.assets.removePdf': 'Supprimer le PDF',
    'books.assets.coverAttached': 'Couverture associée',
    'books.assets.noCover': 'Aucune couverture associée',
    'books.assets.attachCover': 'Ajouter une couverture',
    'books.assets.changeCover': 'Changer la couverture',
    'books.assets.removeCover': 'Supprimer la couverture',
    'books.assets.viewCover': 'Voir la couverture',
    'books.dome.show': 'Activer la vue 3D',
    'books.dome.hide': 'Masquer la vue 3D',
    'books.dome.loading': 'Chargement de la vue 3D...',
    'books.filters.title': 'Filtres avancés',
    'books.filters.genre': 'Filtrer par genre',
    'books.filters.minYear': 'Année min',
    'books.filters.maxYear': 'Année max',
    'books.filters.minScore': 'Note minimale',
    'books.filters.sortTitle': 'Tri',
    'books.filters.sortBy': 'Trier par',
    'books.filters.sort.recent': 'Plus récents d’abord',
    'books.filters.sort.title': 'Titre (A → Z)',
    'books.filters.sort.author': 'Auteur (A → Z)',
    'books.filters.sort.pages': 'Nombre de pages (décroissant)',
    'books.filters.sort.score': 'Note perso (décroissante)',
    
    // Books - Sub-tabs
    'books.subtabs.library': 'Bibliothèque',
    'books.subtabs.statistics': 'Statistiques',
    
    // Books - Statistics
    'books.statistics.title': 'Statistiques de Lecture',
    'books.statistics.subtitle': 'Analyse de tes habitudes et progression de lecture',
    'books.statistics.comparison': 'Comparaison',
    'books.statistics.filters': 'Filtres',
    'books.statistics.period': 'Période',
    'books.statistics.allGenres': 'Tous les genres',
    'books.statistics.allStatuses': 'Tous les statuts',
    'books.statistics.allAuthors': 'Tous les auteurs',
    'books.statistics.noData.title': 'Aucune donnée de lecture',
    'books.statistics.noData.description': 'Commence à enregistrer des sessions de lecture pour voir tes statistiques apparaître ici.',
    'books.statistics.noData.suggestions.title': 'Pour commencer:',
    'books.statistics.noData.suggestions.addBook': 'Ajoute un livre à ta bibliothèque',
    'books.statistics.noData.suggestions.addSession': 'Enregistre une session de lecture',
    'books.statistics.noData.suggestions.viewStats': 'Reviens ici pour voir tes statistiques',
    
    // Books - Status translations
    'books.status.in-progress': 'En cours',
    'books.status.completed': 'Terminé',
    'books.status.to-read': 'À lire',
    'books.status.paused': 'En pause',
    'books.status.abandoned': 'Abandonné',
    
    // Charts
    'charts.empty.title': 'Aucune donnée disponible',
    'charts.empty.message': 'Commencez à enregistrer vos entraînements pour voir vos graphiques ici.'
  },
  
  [LANGUAGES.EN]: {
    // Navigation
    'nav.home': 'Home',
    'nav.dashboard': 'Dashboard',
    'nav.today': 'Today',
    'nav.sport': 'Sport',
    'nav.quests': 'Quests',
    'nav.apprentissage': 'Learning',
    'nav.rubiks': "Rubik's cube",
    'rubiks.subTabs.solve': 'Solve',
    'rubiks.subTabs.timer': 'Timer',
    'rubiks.subTabs.methods': 'Methods',
    'rubiks.subTabs.settings': 'Settings',
    'apprentissage.subTabs.matieres': 'Subjects',
    'apprentissage.subTabs.sessions': 'Sessions',
    'apprentissage.subTabs.trophees': 'Trophies',
    'apprentissage.subTabs.calendrier': 'Calendar',
    'apprentissage.subTabs.rubiks': "Rubik's cube",
    'nav.books': 'Books',
    'nav.knowledge': 'TikTop',

    'knowledge.title': 'TikTop',
    'knowledge.subtitle': 'Videos stored locally on this device (IndexedDB).',
    'knowledge.breadcrumb': 'TikTop',
    'knowledge.adminBadge': 'Editor',
    'knowledge.readOnlyBadge': 'Read only',
    'knowledge.navLabel': 'Sections',
    'knowledge.views.videos': 'Videos',
    'knowledge.views.articles': 'Articles',
    'knowledge.views.notes': 'Notes',
    'knowledge.authRequiredTitle': 'Sign in required',
    'knowledge.authRequiredHint': 'Sign in to browse TikTop.',
    'knowledge.allCategories': 'All',
    'knowledge.searchVideos': 'Search videos…',
    'knowledge.searchArticles': 'Search articles…',
    'knowledge.searchNotes': 'Search notes…',
    'knowledge.uploadVideo': 'Add video',
    'knowledge.videoTitle': 'Video title',
    'knowledge.pickCategories': 'Categories',
    'knowledge.newCategory': 'New category',
    'knowledge.upload': 'Publish',
    'knowledge.uploading': 'Uploading…',
    'knowledge.r2NotConfigured': 'Cloud video storage not configured (future option).',
    'knowledge.storageUnavailable': 'IndexedDB is unavailable in this browser.',
    'knowledge.emptyVideos': 'No videos yet.',
    'knowledge.delete': 'Delete',
    'knowledge.confirmDeleteVideo': 'Delete « {{title}} »?',
    'knowledge.confirmDelete': 'Delete this item?',
    'knowledge.hideCategories': 'Hide categories (personal filter)',
    'knowledge.newArticle': 'New article',
    'knowledge.articleTitle': 'Title',
    'knowledge.articleUrl': 'Link to article (optional)',
    'knowledge.articleBody': 'Content',
    'knowledge.openSource': 'Open source',
    'knowledge.newNote': 'New note',
    'knowledge.noteTitle': 'Title',
    'knowledge.noteSources': 'Source links (one per line)',
    'knowledge.noteBody': 'Summary / notes',
    'knowledge.close': 'Close',
    'knowledge.save': 'Save',
    'knowledge.sectionNav': 'Section navigation',
    'knowledge.sections.feed': 'Feed',
    'knowledge.sections.library': 'Library',
    'knowledge.sections.categories': 'Categories',
    'knowledge.storageStats': '{{videos}} video(s) · {{size}}',
    'knowledge.storagePersistent': 'Persistent on this device',
    'knowledge.recentlyWatched': 'Recently watched',
    'knowledge.emptyLibrary': 'No content in the library.',
    'knowledge.emptyVideosHint': 'Add a video (admin) — it persists after refresh.',
    'knowledge.emptyArticles': 'No articles yet.',
    'knowledge.emptyArticlesHint': 'Create an article (admin) — stored locally.',
    'knowledge.emptyNotes': 'No notes yet.',
    'knowledge.emptyNotesHint': 'Create a note (admin) — stored locally.',
    'knowledge.uncategorized': 'Uncategorized',
    'knowledge.emptyCategories': 'No categories.',
    'knowledge.emptyCategoriesHint': 'Create a category to organize your content.',
    'knowledge.addCategory': 'Add',
    'knowledge.confirmDeleteCategory': 'Delete category « {{name}} »?',
    'knowledge.categoryItemCount': '{{count}} item(s)',
    'knowledge.hideCategory': 'Hide',
    'knowledge.showCategory': 'Show',
    'knowledge.uploadHint': 'File stored in IndexedDB — persists after restart.',
    'knowledge.pickVideoFile': 'Choose a video file (MP4, WebM…)',
    'knowledge.pickVideoFiles': 'Choose one or more videos (MP4, WebM…)',
    'knowledge.pickVideoFilesHint': 'Multi-select in the file picker — Ctrl+click or Shift+click.',
    'knowledge.uploadQueueCount': '{{count}} video(s) queued',
    'knowledge.uploadQueueEmpty': 'No videos selected — pick files above.',
    'knowledge.uploadQueueSelected': '{{count}} video(s) selected',
    'knowledge.selectAll': 'Select all',
    'knowledge.deselectAll': 'Deselect all',
    'knowledge.removeFromQueue': 'Remove from list',
    'knowledge.applyCategoriesHint': 'Click a category to add or remove it on the selection.',
    'knowledge.pickCategoriesDefaultHint': 'Default categories for newly added videos. Select videos to edit several at once.',
    'knowledge.publishCount': 'Publish {{count}} videos',
    'knowledge.uploadProgress': 'Uploading {{current}}/{{total}}…',
    'knowledge.fullscreen': 'Fullscreen',
    'knowledge.exitFullscreen': 'Exit fullscreen',
    'knowledge.mute': 'Mute',
    'knowledge.unmute': 'Unmute',
    'knowledge.librarySortLabel': 'Sort by',
    'knowledge.librarySortNewest': 'Newest first',
    'knowledge.librarySortOldest': 'Oldest first',
    'knowledge.editCategories': 'Categories',
    'knowledge.savingCategories': 'Saving…',
    'knowledge.pickCategoriesHint': 'Select a category (or create one below — it will be linked to the video).',
    'knowledge.noCategoriesYet': 'No categories — create one below.',
    'knowledge.uploadFailed': 'Upload failed. Try again or use a smaller file.',
    'knowledge.shortsFeed': 'Vertical video feed',
    'knowledge.shortsScrollHint': 'Scroll for more',
    'knowledge.feedFilterTitle': 'Filter feed',
    'knowledge.feedFilterHint': 'Click: include only → exclude → all',
    'knowledge.feedFilterCycle': 'Change filter for this category',
    'knowledge.feedFilterReset': 'Reset',
    'knowledge.feedFilterIncludeCount': '{{count}} category(ies) included',
    'knowledge.feedFilterExcludeCount': '{{count}} excluded',
    'knowledge.feedFilterAllCategories': 'All categories',
    'knowledge.emptyVideosFiltered': 'No videos for this filter.',
    'knowledge.emptyVideosFilteredHint': 'Include other categories or reset filters.',
    'nav.code': 'Code',
    'nav.codeCalendar': 'Calendar',
    'nav.codeJournal': 'Journal & tasks',
    'nav.codeStats': 'Statistics',
    'nav.codeTabs': 'Code tabs',
    'nav.calendar': 'Calendar',
    'nav.stats': 'Statistics',
    'nav.sportAnalytics': 'Analytics & forecasts',
    'nav.program': 'Program',
    'nav.addictionQuit': 'Quit addictions',
    'nav.exercises': 'Exercises',
    'nav.history': 'History',
    'nav.settings': 'Settings',
    'nav.finance': 'Finance',
    'nav.intelligence': 'Momentum Intelligence',
    'nav.mainTabs': 'Main tabs',
    'nav.sportTabs': 'Sport tabs',
    'nav.dataEntry': 'Data entry',
    'nav.nutrition': 'Nutrition',
    'nav.progress': 'Progress',
    'nav.endurance': 'Endurance',
    'nav.charts': 'Charts',
    'nav.predictions': 'Predictions',
    'nav.smartBalancing': 'Smart Balancing',
    'nav.garmin': 'Garmin',
    'nav.anatomy': 'Anatomy',
    'nav.recap': 'Recap',
    'anatomy.title': 'Anatomy',
    'anatomy.subtitle': 'Interactive sports anatomy — muscles, biomechanics, and Momentum exercises.',
    'anatomy.searchPlaceholder': 'Muscle, exercise, goal (e.g. upper chest, bench press…)',
    'anatomy.modelHint': 'Click a muscle on the model or rotate / zoom like in Recap.',
    'anatomy.familiesTitle': 'Muscle families',
    'anatomy.muscleCount': 'muscles',
    'anatomy.fichesReady': 'full sheet(s)',
    'anatomy.backHome': 'Anatomy home',
    'anatomy.hitMuscle': 'Muscle',
    'anatomy.hitFamily': 'Family',
    'anatomy.hitExercise': 'Exercise',
    'anatomy.func': 'Function',
    'anatomy.aesthetic': 'Aesthetic',
    'anatomy.fullSheet': 'Full sheet',
    'anatomy.contentSoon': 'Detailed content coming soon.',
    'anatomy.linkedExercises': 'Exercises in Momentum',
    'anatomy.muscleNotFound': 'Muscle not found.',
    'anatomy.momentumLink': 'Your training (7 days)',
    'anatomy.momentumShare': 'Strength reps on linked Recap zone (7d): ~{{pct}} — {{start}} → {{end}}.',
    'anatomy.repsShare': 'rep share',
    'anatomy.noRecentVolume': 'Little or no recent volume on this zone.',
    'anatomy.openRecap': 'Open body Recap →',
    'anatomy.backShort': 'Back',
    'anatomy.hoverPrompt': 'Hover a body area',
    'anatomy.clickToOpen': 'click to open',
    'anatomy.momentumShareShort': 'Strength reps (Recap zone) · {{start}} → {{end}}',
    'anatomy.endurancePushupsLabel': 'Push-ups (Endurance tab)',
    'anatomy.syntheticExercise': 'Aggregated volume',
    'anatomy.familyContext': 'Family {{name}}',
    'anatomy.modelPickHint':
      'Hover to highlight · click to open the sheet · drag to rotate · scroll to zoom.',
    'anatomy.modelPickHintShort': 'Hover · click · drag · scroll',
    'sportAnalyticsHub.title': 'Analytics & forecasts',
    'sportAnalyticsHub.subtitle':
      'Statistics, predictions, smart balancing, and full session history in one place.',
    'sportAnalyticsHub.historyHint': 'Full history of your recorded data.',
    'sportAnalyticsHub.loading': 'Loading…',

    // Addiction quit (Sport)
    'addictionQuit.title': 'Quit addictions',
    'addictionQuit.subtitle':
      'Two trackers (tobacco & THC), 20-year milestones, craving log — data stays on your device.',
    'addictionQuit.sub.timers': 'Timers & benefits',
    'addictionQuit.sub.cravings': 'Craving journal',
    'addictionQuit.benefits20y': 'Benefits over 20 years',
    'addictionQuit.gaugePct': 'Gauge: {{pct}} % along the journey',
    'addictionQuit.nextMilestone': 'Next milestone: {{label}} — {{when}}',
    'addictionQuit.allMilestonesDone': 'All milestones on this timeline are reached.',
    'addictionQuit.progressAria': '20-year journey: {{pct}} percent complete.',
    'addictionQuit.progressAriaTobacco': 'Tobacco-free journey over 20 years: {{pct}} percent complete.',
    'addictionQuit.progressAriaThc': 'Cannabis-free journey over 20 years: {{pct}} percent complete.',
    'addictionQuit.gaugeValueText': '{{pct}} % along the 20-year journey.{{nextPart}}',
    'addictionQuit.gaugeNextPart': ' Next milestone: {{label}}.',
    'addictionQuit.estimateTitle': 'Estimate (optional)',
    'addictionQuit.packsPerDay': 'Packs per day (before quitting)',
    'addictionQuit.packPrice': 'Pack price (€)',
    'addictionQuit.jointsPerWeek': 'Joints per week (before quitting)',
    'addictionQuit.estimateDisclaimer':
      'Indicative estimate, not a medical measure. Real habits vary.',
    'addictionQuit.packsAvoided': '~{{n}} packs not smoked',
    'addictionQuit.jointsAvoided': '~{{n}} joints not consumed',
    'addictionQuit.moneySaved': '~{{n}} € saved (tobacco)',
    'addictionQuit.defineQuit': 'Set your exact quit date and time above to start the live counter.',
    'addictionQuit.clearQuit': 'Clear',
    'addictionQuit.clearQuitConfirm': 'Clear the quit date for this tracker?',
    'addictionQuit.years': 'Years',
    'addictionQuit.days': 'Days',
    'addictionQuit.hours': 'Hours',
    'addictionQuit.minutes': 'Minutes',
    'addictionQuit.seconds': 'Seconds',
    'addictionQuit.trackNameAria': 'Tracker name',
    'addictionQuit.recordCraving': 'Log a craving wave',
    'addictionQuit.recordHelp':
      'Data saved locally. The table widens if one day has more entries than others.',
    'addictionQuit.addCraving': 'Add craving',
    'addictionQuit.quickAdd': '+ Craving now',
    'addictionQuit.historyByDay': 'History by day',
    'addictionQuit.cravingsOnDay': '{{n}} craving(s)',
    'addictionQuit.dayNoCravings': 'No cravings logged this day.',
    'addictionQuit.slotsSummary': '{{slots}} slot(s) per day · {{total}} craving(s) total',
    'addictionQuit.filterAll': 'All',
    'addictionQuit.filterCig': 'Tobacco',
    'addictionQuit.filterThc': 'THC',
    'addictionQuit.summaryTitle': 'Summary',
    'addictionQuit.avg7': 'Avg. intensity (7d): {{v}}',
    'addictionQuit.avg30': 'Avg. intensity (30d): {{v}}',
    'addictionQuit.weekCount': 'Cravings (last 7d): {{n}}',
    'addictionQuit.trend': 'Trend vs previous week: {{t}}',
    'addictionQuit.trendUp': 'up',
    'addictionQuit.trendDown': 'down',
    'addictionQuit.trendFlat': 'flat',
    'addictionQuit.chartTitle': 'Cravings per day (last 30 days)',
    'addictionQuit.exportCsv': 'Export CSV',
    'addictionQuit.copySummary': 'Copy summary',
    'addictionQuit.copied': 'Copied to clipboard',
    'addictionQuit.editTitle': 'Edit craving',
    'addictionQuit.save': 'Save',
    'addictionQuit.cancel': 'Cancel',
    'addictionQuit.day': 'Day',
    'addictionQuit.quitDateTime': 'Quit date and time',
    'addictionQuit.timeOptional': 'Time (optional)',
    'addictionQuit.track': 'Tracker',
    'addictionQuit.intensity': 'Strength (1–10)',
    'addictionQuit.durationMin': 'Duration (minutes, optional)',
    'addictionQuit.notes': 'Notes',
    'addictionQuit.trigger': 'Trigger',
    'addictionQuit.outcome': 'Outcome',
    'addictionQuit.place': 'Place (optional)',
    'addictionQuit.mobileCards': 'Mobile view',
    'addictionQuit.deleteConfirm': 'Delete this entry?',
    'addictionQuit.trigger.none': '—',
    'addictionQuit.trigger.stress': 'Stress',
    'addictionQuit.trigger.boredom': 'Boredom',
    'addictionQuit.trigger.alcohol': 'Alcohol',
    'addictionQuit.trigger.social': 'Social setting',
    'addictionQuit.trigger.sleep': 'Sleep',
    'addictionQuit.trigger.afterMeal': 'After meal',
    'addictionQuit.trigger.work': 'Work',
    'addictionQuit.trigger.other': 'Other',
    'addictionQuit.outcome.none': '—',
    'addictionQuit.outcome.held': 'Held',
    'addictionQuit.outcome.slipped': 'Slipped',
    'addictionQuit.milestoneCurrent': 'Reached this streak',
    'addictionQuit.milestonePastSession': 'Already reached in a session started on {{date}}',
    'addictionQuit.xpModuleTitle': 'Quit-addictions XP',
    'addictionQuit.xpModuleHint':
      'XP counts toward the dashboard total: milestones, abstinent days, and a small bonus for reflective acts (day line, weekly review, craving note quality).',
    'addictionQuit.relapseTitle': 'Relapse',
    'addictionQuit.relapseHelp':
      'Log a relapse: the timer resets, the streak is archived; milestones already hit stay visible with the session start date.',
    'addictionQuit.relapseButton': 'Log a relapse',
    'addictionQuit.relapseHistory': 'Relapse history',
    'addictionQuit.relapseModalTitle': 'Log a relapse',
    'addictionQuit.relapseModalBody':
      'Pick the tracker, date and time. You can set a new quit right after.',
    'addictionQuit.relapseBoth': 'Tobacco + THC',
    'addictionQuit.relapseAt': 'Relapse date & time',
    'addictionQuit.relapseNote': 'Note (optional)',
    'addictionQuit.relapseConfirm': 'Save relapse',
    'addictionQuit.subTabJournal': 'Journal',
    'addictionQuit.subTabRecap': 'Overview',
    'addictionQuit.scopeLabel': 'Summary period',
    'addictionQuit.scopeCurrent': 'Current streak',
    'addictionQuit.scopeMonth': 'This month',
    'addictionQuit.scopeYear': 'This year',
    'addictionQuit.scopeAll': 'All time',
    'addictionQuit.abstinenceChartTitle': '“20-year” progress (tobacco, THC, combined)',
    'addictionQuit.abstinenceChartDesc':
      'Curve = share of the “20-year” milestone reached at end of day for the active session. Days with a logged craving drop to 0% (true value in parentheses on hover).',
    'addictionQuit.abstinenceChartLegendDots':
      'Circle = new health milestone that day; amber diamond = time checkpoint (1st day, 7d, 20d, each month up to 20 years).',
    'addictionQuit.abstinenceTooltipPeriodMilestones': 'Time checkpoints crossed that day',
    'addictionQuit.abstinenceDotHealth': 'Health milestone (that day)',
    'addictionQuit.abstinenceDotPeriod': 'Time checkpoint (that day)',
    'addictionQuit.period.day1': '1st day',
    'addictionQuit.period.day7': 'First 7 days',
    'addictionQuit.period.day20': 'First 20 days',
    'addictionQuit.period.month1': '1st month',
    'addictionQuit.period.monthN': 'Month {{n}}',
    'addictionQuit.period.twentyYears': '20 years — full gauge horizon',
    'addictionQuit.periodMilestonesTitle': 'Calendar checkpoints (day / month)',
    'addictionQuit.periodMilestonesHint': 'expand',
    'addictionQuit.nextPeriodMilestone': 'Next time checkpoint: {{label}} — {{when}}',
    'addictionQuit.abstinenceLegendCig': 'Tobacco',
    'addictionQuit.abstinenceLegendThc': 'THC',
    'addictionQuit.abstinenceLegendMix': 'Combined (average)',
    'addictionQuit.abstinenceTooltipMilestones': 'Milestones crossed that day',
    'addictionQuit.abstinenceTooltipNotes': 'Craving notes',
    'addictionQuit.abstinenceEmpty': 'No quit session in this range yet; the chart appears once tracking starts.',
    'addictionQuit.avgScope': 'Avg. intensity (period): {{v}}',
    'addictionQuit.countScope': 'Cravings (period): {{n}}',
    'addictionQuit.heldScope': 'Held (period): {{n}}',
    'addictionQuit.slippedScope': 'Slipped logged (period): {{n}}',
    'addictionQuit.recapXp': 'XP (this module)',
    'addictionQuit.recapXpDetail': 'Milestones: {{m}} XP · Days: {{d}} XP · Reflective: {{r}} XP',
    'addictionQuit.recapPrint': 'Print / PDF',
    'addictionQuit.recapPrintHint':
      'In the browser print dialog, choose “Save as PDF” for a one-page handout for a clinician.',
    'addictionQuit.recapNarrativeTitle': 'Action-oriented read (last 30 days vs previous 30)',
    'addictionQuit.recapNarrativeFoot':
      'Compared to your own logs only — not a norm or a medical diagnosis.',
    'addictionQuit.recapNarrativeNeedData':
      'Not enough comparable entries yet: keep logging outcome and context for richer sentences.',
    'addictionQuit.recapNarrativeMoreHeld':
      'In the last 30 days you logged “held” more often than before, when you record an outcome.',
    'addictionQuit.recapNarrativeLessHeld':
      'The share of “held” outcomes is a bit lower than the previous month — data only, no blame.',
    'addictionQuit.recapNarrativeMoreWeekend':
      'Logged cravings fall slightly more often on weekends than the month before (still just your data).',
    'addictionQuit.recapNarrativeLessWeekend':
      'The weekend share of logged cravings dropped a bit versus the previous month.',
    'addictionQuit.recapNarrativeStable':
      'Recent trends are close to the previous month — keep leaning on what already helps.',
    'addictionQuit.recapGapTitle': 'Gaps between logged relapses',
    'addictionQuit.recapGapAvg': 'Average days between two relapses: {{n}} (pace signal, not “perfection”).',
    'addictionQuit.recapGapEmpty': 'Not enough logged relapses to estimate an average gap.',
    'addictionQuit.recapThcCorrelation':
      'In your data, days with several THC cravings often line up with trigger “{{trigger}}” — correlation only.',
    'addictionQuit.recapCorrelationDisclaimer':
      'Pattern in your journal, not a universal rule or medical advice.',
    'addictionQuit.recapPrivacyWeekend':
      'Show weekend hint (opt-in): share of cravings logged on Sat/Sun (last 42 days).',
    'addictionQuit.recapWeekendShare': 'Weekend share of logged cravings: {{pct}}%.',
    'addictionQuit.copilotTodayTitle': 'Today — copilot',
    'addictionQuit.copilotDisclaimer':
      'Patterns from your history as hypotheses — never a diagnosis or medical truth.',
    'addictionQuit.copilotRiskTitle': 'What might weigh on you lately',
    'addictionQuit.copilotRiskEmpty': 'Not enough repeated patterns for a hypothesis yet.',
    'addictionQuit.copilotHypothesis': 'Often:',
    'addictionQuit.copilotWithPlace': 'place noted',
    'addictionQuit.copilotSeenTimes': 'seen {{n}} times',
    'addictionQuit.copilotHeldTitle': 'When you hold, what does it look like?',
    'addictionQuit.copilotHeldEmpty': 'Log a few “held” entries with trigger and time to surface levers.',
    'addictionQuit.copilotHeldCount': '{{n}} held',
    'addictionQuit.copilotCalmTitle': 'If you feel it building',
    'addictionQuit.copilotAct.water': 'Glass of water',
    'addictionQuit.copilotAct.air': 'Fresh air — window or outside for 2 minutes',
    'addictionQuit.copilotAct.message': 'Short message to someone you trust',
    'addictionQuit.copilotAct.room': 'Change room or posture',
    'addictionQuit.copilotAct.walk': 'A few steps or discreet stretches',
    'addictionQuit.copilotCustomPlaceholder': 'One micro-action per line (free text)',
    'addictionQuit.copilotEditActions': 'Customize the list',
    'addictionQuit.copilotTriggerUnknown': 'Trigger not specified',
    'addictionQuit.bucket.morning': 'morning',
    'addictionQuit.bucket.midday': 'midday',
    'addictionQuit.bucket.afternoon': 'afternoon',
    'addictionQuit.bucket.evening': 'evening',
    'addictionQuit.bucket.night': 'night',
    'addictionQuit.bucket.unknown': 'time not set',
    'addictionQuit.reflectionDayTitle': 'End-of-day line (1–2 lines)',
    'addictionQuit.reflectionDayPlaceholder': 'e.g. Rough day but I held in the evening.',
    'addictionQuit.reflectionDayXpHint': 'A short line counts toward a little “reflective” XP (with the rest of the module).',
    'addictionQuit.weeklyReviewTitle': 'Weekly check-in (~2 min)',
    'addictionQuit.weeklyReviewHint': 'Check when you’ve reviewed the week — small XP bump.',
    'addictionQuit.weeklyReviewDone': 'Week marked',
    'addictionQuit.weeklyReviewButton': 'I did my mini review',
    'addictionQuit.trackFocusTitle': 'Optional focus for this tracker',
    'addictionQuit.focusRoutine': 'Routine & cues (tobacco)',
    'addictionQuit.focusSleep': 'Sleep (THC)',
    'addictionQuit.focusMood': 'Next-day mood (THC)',
    'addictionQuit.trackFocusHelp':
      'Indicative checkboxes only: tick what matters to you without extra required fields in the journal.',
    'addictionQuit.sessionTitleLabel': 'Current session title (optional)',
    'addictionQuit.sessionTitlePlaceholder': 'e.g. Second try after work stress',
    'addictionQuit.relapseSessionTitle': 'Session title (optional)',
    'addictionQuit.relapseSessionTitlePlaceholder': 'Name this chapter of your story',
    'addictionQuit.relapseReflection': 'What I take away (one line)',
    'addictionQuit.relapseReflectionPlaceholder': 'One line for next time or to share with a clinician',
    'addictionQuit.relapseSessionLine': 'Session: “{{title}}”',
    'addictionQuit.relapseReflectionLine': 'Takeaway: {{text}}',
    'addictionQuit.recapRelapses': 'Relapses logged',
    'addictionQuit.recapRelapsesBy': 'Tobacco: {{c}} · THC: {{th}}',
    'addictionQuit.recapLongestCig': 'Longest tobacco quit',
    'addictionQuit.recapLongestThc': 'Longest THC quit',
    'addictionQuit.recapAbstinentDaysCig': 'Calendar days tracked (tobacco sessions)',
    'addictionQuit.recapAbstinentDaysThc': 'Calendar days tracked (THC sessions)',
    'addictionQuit.recapCravingsTotal': 'Cravings logged (all time)',
    'addictionQuit.recapHeldSlipped': 'Held / slipped (outcome)',
    'addictionQuit.recapSessions': 'Quit sessions',
    'addictionQuit.recapSessionsBy': 'Tobacco: {{c}} · THC: {{th}}',
    'addictionQuit.sessionTimelineTitle': 'Timeline by session',
    'addictionQuit.sessionTimelineHelp':
      'Separators group cravings across relapses (newest to oldest).',
    'addictionQuit.sessionDivider': 'Session {{start}} → {{end}}',
    'addictionQuit.sessionOngoing': 'ongoing',

    // Sport — muscle recap tab
    'recap.title': 'Muscle recap',
    'recap.subtitle':
      '3D map, per-zone scores (same engine as colors), endurance and challenges for the selected period.',
    'recap.bodyMapHeading': 'Body map',
    'recap.bodyMapStats.reps': '{{n}} strength reps (checked)',
    'recap.bodyMapStats.iso': '{{s}} s planks / holds',
    'recap.bodyMapStats.minutes': '{{m}} min (endurance + holds)',
    'recap.bodyMapHoverLine': '{{label}} — {{reps}} checked reps · {{recovery}}',
    'recap.bodyMapClickHint': 'Click to jump to exercises for this zone',
    'recap.legendHeading': 'Legend & details',
    'recap.legendPlaceholder':
      'Per-muscle colors, balance score and suggestions will show here once the aggregation engine is wired.',
    'recap.period.today': 'Today',
    'recap.period.7d': '7 days',
    'recap.period.30d': '30 days',
    'recap.period.3m': '3 months',
    'recap.period.6m': '6 months',
    'recap.period.1y': '1 year',
    'recap.period.2y': '2 years',
    'recap.period.all': 'All time',
    'recap.periodNote': 'Period: {{label}}',
    'recap.enrichment.completionGlobal': 'Program (daily avg)',
    'recap.enrichment.completionExos': 'Exercises (daily avg)',
    'recap.enrichment.completionStretch': 'Stretches (daily avg)',
    'recap.enrichment.streakBest': 'Best: {{n}} d',
    'recap.enrichment.sleepAvg': 'Sleep {{h}} h',
    'recap.enrichment.completionDaysLine':
      '{{full}} d at 100% · {{active}} training d / {{planned}} planned · day adherence {{legacy}}%',
    'recap.enrichment.leastChecked': 'Least checked exercises',
    'recap.snapshot.repsPeriod': 'Reps (period)',
    'recap.breadcrumbSport': 'Sport',
    'recap.nav.snapshot': 'Snapshot',
    'recap.nav.analyse': 'Analysis',
    'recap.nav.corps': 'Body',
    'recap.nav.tendances': 'Trends',
    'recap.nav.sessions': 'Sessions',
    'recap.nav.grades': 'Grades',
    'recap.nav.mobile': 'Recap navigation',
    'recap.nav.data': 'Data',
    'recap.nav.thisPage': 'This page',
    'recap.color': 'Color',
    'recap.grades.title': 'Grades & progression',
    'recap.grades.currentGrade': 'Current grade',
    'recap.grades.nextSection': 'Next grade',
    'recap.grades.nextObjective': 'Objective',
    'recap.grades.intro':
      'Level rises with all Sport XP. Tiers I / II / III follow level alone. Moving up a grade also requires proof of activity (mastery, sessions, reps, or kcal).',
    'recap.grades.xpBlock': 'XP & level',
    'recap.grades.levelLine': 'Level {{level}} — {{current}} / {{max}} XP on this tier',
    'recap.grades.masteryLine': 'Mastery score: {{score}}',
    'recap.grades.nextGate': 'Next grade: {{grade}}',
    'recap.grades.nextGateLevel': 'Minimum level: {{n}} (current: {{level}})',
    'recap.grades.pathEHint': 'Path E (well-rounded): reach 70% on A, B, C, and D at once.',
    'recap.grades.history': 'Unlocked grades',
    'recap.grades.gateOk': 'Unlocked (path {{path}})',
    'recap.grades.gatePending': 'Level OK — activity proof missing',
    'recap.grades.gateLocked': 'Locked',
    'recap.grades.tierLadder': 'Tier ladder (level)',
    'recap.grades.colGrade': 'Grade',
    'recap.grades.colPalier': 'Tier',
    'recap.grades.colLevel': 'Min lvl',
    'recap.grades.colXp': 'Cumulative XP',
    'recap.grades.tierNote': 'Level {{level}} XP reference: {{cumul}} cumulative.',
    'recap.grades.timelineTitle': 'Grade history',
    'recap.grades.timelineIntro':
      'Path reconstructed from your level {{level}}: from the first tier to where you are now. Dates will be recorded for upcoming tiers.',
    'recap.grades.timelineYouAreHere': 'Current',
    'recap.grades.timelineGate': 'Reached grade {{grade}}',
    'recap.grades.timelineTier': 'Tier {{palier}} — {{grade}}',
    'recap.grades.timelinePath': 'Path {{path}}',
    'recap.grades.timelineNoDate': 'Date not recorded',
    'recap.grades.timelineEmpty': 'No events recorded yet.',
    'recap.grades.openGradesHint': 'See details in Recap → Grades',
    'recap.grades.subTabSport': 'Sport grades (XP)',
    'recap.grades.subTabExercises': 'Exercise grades',
    'recap.grades.dailyXpTitle': 'Average daily XP',
    'recap.grades.dailyXpPerActiveDay': 'active day',
    'recap.grades.dailyXpExplain':
      '{{total}} XP total ÷ {{days}} calendar days where you earned XP (reps, kcal, steps, challenges, etc.).',
    'recap.grades.dailyXpNoDays':
      'No day with recorded XP yet — the average will show once you check sessions or sync Garmin.',
    'recap.grades.xpBreakdownTitle': 'Where your Sport XP comes from',
    'sport.xpInsight.repsWeighted': 'Weighted reps',
    'sport.xpInsight.volumeKg': 'Volume kg×reps',
    'sport.xpInsight.exercises': 'Checked exercises',
    'sport.xpInsight.stretches': 'Stretches',
    'sport.xpInsight.circuits': 'Circuits',
    'sport.xpInsight.calories': 'Active kcal (Garmin)',
    'sport.xpInsight.steps': 'Steps',
    'sport.xpInsight.nutrition': 'Nutrition log',
    'sport.xpInsight.challenges': 'Endurance challenges',
    'sport.xpInsight.sessionFeedback': 'Session feedback',
    'sport.xpInsight.gtg': 'GTG',
    'sport.xpInsight.interval': 'Intervals',
    'sport.xpInsight.programBonus': 'Program completion bonus',
    'sport.xpInsight.runningTrophies': 'Running trophies',
    'sport.xpInsight.jumpRopeTrophies': 'Jump rope trophies',
    'sport.xpInsight.gainageTrophies': 'Plank trophies',
    'sport.xpInsight.pushupTrophies': 'Push-up trophies',
    'recap.exerciseGrades.introShort':
      'Per-exercise grades (Wood → Platinum): set peak, daily volume and consistency, adjusted to your profile.',
    'recap.exerciseGrades.loading': 'Computing exercise grades…',
    'recap.exerciseGrades.listTitle': 'Ranking',
    'recap.exerciseGrades.withData': 'tracked exercises',
    'recap.exerciseGrades.updating': 'updating…',
    'recap.exerciseGrades.sort': 'Sort',
    'recap.exerciseGrades.sortGrade': 'Best → worst grade',
    'recap.exerciseGrades.sortReps': 'Most → least reps',
    'recap.exerciseGrades.sortMuscle': 'Muscle group',
    'recap.exerciseGrades.sortAlpha': 'Alphabetical',
    'recap.exerciseGrades.levelShort': 'Lvl {{n}}',
    'recap.exerciseGrades.checkedShort': 'checked',
    'recap.exerciseGrades.nextGrade': 'Next: {{grade}}',
    'recap.exerciseGrades.parallelLevel': 'Level {{n}}',
    'recap.exerciseGrades.repEqShort': 'rep eq.',
    'recap.exerciseGrades.parallelRepEq': 'Rep eq. (level)',
    'recap.exerciseGrades.levelGate': 'Required level (grade)',
    'recap.exerciseGrades.voieE': 'Path E — balance {{pct}}%',
    'recap.exerciseGrades.voieEHintStrict':
      'Platinum: {{required}} paths at 100% or balance ≥ {{pct}}% (peak, volume, checks)',
    'recap.exerciseGrades.voieEHint': 'Reach ≥ {{pct}}% on peak, volume and checks (versatility path)',
    'recap.exerciseGrades.voieEPathsFull': 'Complete paths: {{n}} / {{required}}',
    'recap.exerciseGrades.detailMissing': 'Exercise not found.',
    'recap.exerciseGrades.backToList': 'Back to ranking',
    'recap.exerciseGrades.detailTitle': 'Exercise sheet',
    'recap.exerciseGrades.activitySpan': 'From {{from}} to {{to}}',
    'recap.exerciseGrades.parallelLevelLine': 'Level {{n}} · {{eq}} push-up equivalent reps (×{{w}})',
    'recap.exerciseGrades.gradePaths': 'Active paths: {{paths}}',
    'recap.exerciseGrades.levelEvolutionTitle': 'Level progression',
    'recap.exerciseGrades.levelEvolutionLine': 'Level {{cur}} → {{next}} · {{eq}} rep eq.',
    'recap.exerciseGrades.levelRepEqNeeded': '{{n}} more rep eq. for level {{next}}',
    'recap.exerciseGrades.nextGradeTargets': 'Next tier {{grade}}: peak {{peak}} · vol. {{life}} · {{checks}} checks',
    'recap.exerciseGrades.performanceMaxTitle': 'Performance max (challenges)',
    'recap.exerciseGrades.secondsShort': 's',
    'recap.exerciseGrades.repsShort': 'reps',
    'recap.exerciseGrades.performanceMaxHint': 'Synced with Performances / challenges tab',
    'recap.exerciseGrades.pushupSplitTitle': 'Push-up breakdown (total)',
    'recap.exerciseGrades.recordsTitle': 'Personal records',
    'recap.exerciseGrades.recordTop': 'Record',
    'recap.exerciseGrades.statBestDay': 'Best day',
    'recap.exerciseGrades.statBestWeek': 'Best week',
    'recap.exerciseGrades.weekTotalHint': 'Total over 7 days (Mon → Sun)',
    'recap.exerciseGrades.statBestMonth': 'Best month',
    'recap.exerciseGrades.monthTotalHint': 'Total for calendar month',
    'recap.exerciseGrades.statChecks': 'Checked sessions',
    'recap.exerciseGrades.statChecksSub': 'Program + linked challenges',
    'recap.exerciseGrades.statAvgDay': 'Average / active day',
    'recap.exerciseGrades.statAvgDaySub': '{{n}} days with activity',
    'recap.exerciseGrades.statYear': 'In {{year}}',
    'recap.exerciseGrades.statYearChecks': '{{n}} checks',
    'recap.exerciseGrades.statRegularity': 'Regularity (planned days)',
    'recap.exerciseGrades.statRegularitySub': '{{ok}} / {{total}} planned days checked',
    'recap.exerciseGrades.statRegularityNa': 'Active program required for this metric',
    'recap.exerciseGrades.statLifetime': 'Total volume',
    'recap.exerciseGrades.checkHistoryTitle': 'Check history',
    'recap.exerciseGrades.checkHistoryHint':
      'Each row = a checked session or logged challenge. Removing a check recalculates the grade.',
    'recap.exerciseGrades.openCheckInCalendar': 'View this check in calendar',
    'recap.exerciseGrades.openInCalendarShort': 'Calendar',
    'recap.exerciseGrades.badgeBestDay': 'Best day',
    'recap.exerciseGrades.badgePeakSession': 'Best session',
    'recap.exerciseGrades.sourceEndurance': 'Push-up challenges',
    'recap.exerciseGrades.deleteCheck': 'Remove this check',
    'recap.exerciseGrades.deleteCheckTitle': 'Remove this check?',
    'recap.exerciseGrades.deleteCheckBody':
      'This removes the session from grade history. Grade may drop; earned trophies stay recorded.',
    'recap.exerciseGrades.deleteCheckConfirm': 'Remove',
    'recap.exerciseGrades.timelineTitle': 'Grade history',
    'recap.exerciseGrades.timelineNoDate': 'Date not recorded (level already reached)',
    'recap.exerciseGrades.vitalsTitle': 'Physical profile',
    'recap.exerciseGrades.vitalsIntro':
      'Weight, height and age adjust thresholds. Priority: local entry, impedance, profile questionnaire.',
    'recap.exerciseGrades.vitalsSource': 'Current source: {{source}}',
    'recap.exerciseGrades.vitalsSex': 'Sex',
    'recap.exerciseGrades.vitalsSexMissing': 'Sex: profile questionnaire (male default for push-up thresholds)',
    'recap.exerciseGrades.vitalsDefaults': 'complete fields for accurate calculation',
    'recap.exerciseGrades.weight': 'Weight (kg)',
    'recap.exerciseGrades.height': 'Height (cm)',
    'recap.exerciseGrades.age': 'Age',
    'recap.exerciseGrades.vitalsSave': 'Save for grades',
    'recap.exerciseGrades.ladderGalleryTitle': 'Exercise grade journey',
    'recap.exerciseGrades.ladderGalleryIntro':
      'Each material has three tiers. Tap for details and your exercises per tier.',
    'recap.exerciseGrades.ladderPalierShort': 'Tier {{n}}',
    'recap.exerciseGrades.ladderTierReached': 'Tier reached: {{label}}',
    'recap.exerciseGrades.ladderDetailBack': 'Back to exercise grade journey',
    'recap.exerciseGrades.ladderDetailStatus': 'Exercise grades',
    'recap.exerciseGrades.ladderDetailHint':
      'Indicative thresholds per tier — your profile (age, sex, weight) may adjust them.',
    'recap.exerciseGrades.ladderDetailTiersTitle': 'Tiers (indicative thresholds)',
    'recap.exerciseGrades.ladderGateShort': 'peak {{p}} · vol. {{v}} · {{c}} checks',
    'recap.exerciseGrades.ladderRecapTitle': 'Recap — your exercises by tier',
    'recap.exerciseGrades.ladderRecapHint': 'Exercises where you reached at least this tier on the sheet.',
    'recap.exerciseGrades.checksShort': 'checks',
    'recap.exerciseGrades.ladderNoExercisesPalier': 'No exercises at this tier yet.',
    'sport.exerciseGrade.progressPeak': 'Peak / max set',
    'sport.exerciseGrade.progressLife': 'Volume',
    'sport.exerciseGrade.progressChecks': 'Checked sessions',
    'recap.grades.meritedLine': '{{grade}} · {{palier}}',
    'recap.grades.meritedSameAsProgression':
      'Same as your progression — all grade conditions are met for this tier.',
    'recap.grades.ladderGalleryTitle': 'Grade journey',
    'recap.grades.ladderGalleryIntro':
      'Each grade has three tiers (I, II, III), unlocked by level. Artwork appears as you add images.',
    'recap.grades.ladderYouAreHere': 'You are here',
    'recap.grades.ladderLevelFrom': 'From level {{n}}',
    'recap.grades.ladderTierProgress': 'Tier reached: {{palier}}',
    'recap.grades.ladderTapDetail': 'Tap for details',
    'recap.grades.detailBack': 'Back to grade journey',
    'recap.grades.detailPathsTitle': 'Your paths — where you stand',
    'recap.grades.detailPathRemaining': '{{n}} remaining',
    'recap.grades.detailPathE': 'Versatility (≥ 70% on A, B, C and D)',
    'recap.grades.detailPathEProgress':
      'Slowest axis: {{pct}}% (70% required on each path)',
    'recap.grades.detailGateNextTitle': 'Next boundary: {{grade}}',
    'sport.grades.novice': 'Novice',
    'sport.grades.adepte': 'Adept',
    'sport.grades.disciple': 'Disciple',
    'sport.grades.athlete': 'Athlete',
    'sport.grades.champion': 'Champion',
    'sport.grades.elite': 'Elite',
    'sport.grades.maitre': 'Master',
    'sport.grades.grand_maitre': 'Grand Master',
    'sport.grades.olympien': 'Olympian',
    'sport.grades.parangon': 'Paragon',
    'sport.grades.palier': 'Tier {{roman}}',
    'sport.grades.levelShort': 'Level {{level}}',
    'sport.grades.levelWord': 'Level',
    'sport.grades.progressionLabel': 'Progression',
    'sport.grades.meritedLabel': 'Earned rank',
    'sport.grades.meritedSameShort': 'same as progression',
    'recap.tendances.records': 'Running records',
    'recap.tendances.peak': 'peak',
    'recap.tendances.noRecords': 'No running records logged.',
    'recap.snapshot.regularity': 'Consistency',
    'recap.snapshot.running': 'Running',
    'recap.snapshot.volume': 'Volume kg×reps',
    'recap.snapshot.status': 'Status',
    'recap.snapshot.editQuiz': 'Update',
    'recap.snapshot.topZones': 'Most stressed areas',
    'recap.snapshot.quizIncompleteHint':
      'Complete the questionnaire to refine programs and advice.',
    'recap.sessions.journalTitle': 'Session journal',
    'recap.sessions.journalSubtitle': 'Chronological history for the selected period.',
    'recap.bodyView.frontLow': 'Front ¾ · low angle (torso)',
    'recap.bodyView.front': 'Front',
    'recap.bodyView.frontHighWide': 'Front · pulled back',
    'recap.bodyView.frontWideHang': 'Front · hollow line',
    'recap.bodyView.backLower': 'Back · calves & hamstrings',
    'recap.bodyView.side': 'Side',
    'recap.bodyView.top': 'Top',
    'recap.bodyView.back': 'Back',
    'recap.bodyHint':
      'View: buttons above · drag to rotate · scroll or pinch to zoom · auto rotation',
    'recap.legendIntro':
      'Period-relative scale: colors are distributed from your real gaps (not fixed thresholds). Displayed load = strength (weighted reps, decay) + blended cardio.',
    'recap.legendSpectrumTitle': 'Load continuum (fine steps)',
    'recap.legendSpectrumCaption':
      'This gradient matches the 3D body: many in-between hues so nearby scores do not look identical.',
    'recap.legendSpectrumEnds': 'Left: low — right: high (always relative to your period). Beyond: relative overload (purple / dark).',
    'recap.legendSpectrumAria': 'Gradient of period-relative muscle load',
    'recap.legend.level.midTransition': '↔ In-between tint vs next tier',
    'recap.legend.level.rest': 'Light grey — rest / no stimulus',
    'recap.legend.level.veryLow': 'Cold blue — very low stimulus',
    'recap.legend.level.undertrained': 'Blue — undertrained',
    'recap.legend.level.light': 'Light green — light activation',
    'recap.legend.level.optimal': 'Green — optimal stimulus',
    'recap.legend.level.moderateHigh': 'Yellow — elevated moderate volume',
    'recap.legend.level.high': 'Light orange — high demand',
    'recap.legend.level.nearOverload': 'Orange — near overload',
    'recap.legend.level.overload': 'Light red — overload',
    'recap.legend.level.severe': 'Red — very high overload',
    'recap.legend.level.overtraining': 'Violet — likely overtraining',
    'recap.legend.level.critical': 'Very dark red — critical zone (caution)',
    'recap.legendRecoveryTitle': 'Recovery (per zone)',
    'recap.legendRecovery.ready': 'Ready to train',
    'recap.legendRecovery.inProgress': 'Recovering',
    'recap.legendRecovery.fatigued': 'High fatigue — avoid intense volume',
    'recap.loadSummary':
      'Displayed load = strength (weighted, decay {{lambda}}/day) + {{cardioPct}}% capped cardio per zone.',
    'recap.dominant': 'Top zone by checked training volume (rep shares): {{label}}',
    'recap.assessment.title': 'Profile, level & habits',
    'recap.assessment.subtitle':
      'One place for training, body, nutrition (when logged), and your indicative score; charts span 84d. Remarks are heuristic hints from your data — not medical advice.',
    'recap.assessment.badge': 'Profile',
    'recap.assessment.maturity': 'Rich history (~{{pct}}% of data “ceiling”)',
    'recap.assessment.userFallback': 'User',
    'recap.assessment.identity': 'Identity',
    'recap.assessment.latestWeight': 'Latest weight',
    'recap.assessment.bodyFat': 'Body fat',
    'recap.assessment.quizEstimate': 'quiz est.',
    'recap.assessment.lifetimeReps': 'Lifetime reps (app)',
    'recap.assessment.scoreHint':
      'Main driver: recent consistency; diminishing returns after very large cumulative volume.',
    'recap.assessment.chartWeight': 'Weight trend (impedance / measurements)',
    'recap.assessment.chartWeightAxis': 'Weight',
    'recap.assessment.chartEmptyWeight':
      'No weigh-ins in this window — add a measurement (Body tracking).',
    'recap.assessment.chartWeightFoot':
      'Between weigh-ins the line carries the last known value.',
    'recap.assessment.chartReps': 'Strength reps per day',
    'recap.assessment.chartRepsAxis': 'Reps / day',
    'recap.assessment.chartEmptyReps': 'No reps logged yet.',
    'recap.assessment.chartRepsFoot':
      'Checked reps (+ endurance pushups) per calendar day · last {{d}} days.',
    'recap.assessment.horizonShort': 'What you did',
    'recap.assessment.horizonMedium': 'What it changes',
    'recap.assessment.horizonLong': 'What has evolved',
    'recap.assessment.journey': 'Tracking start',
    'recap.assessment.tenure': '{{days}} days since first logged activity (or frozen start date).',
    'recap.assessment.window': 'Recent window',
    'recap.assessment.activeDays':
      '{{n}} active days · indicative target ~{{exp}} sessions (quiz & recent window)',
    'recap.assessment.regularity': 'Consistency vs target: {{pct}}%',
    'recap.assessment.program': 'Program',
    'recap.assessment.sessionAlignTitle': 'Planned vs logged (sessions & today’s sets/reps)',
    'recap.assessment.sessionAlignLineAvg':
      'Avg planned vs completed load: {{score}}% · {{scored}} day(s) scored out of {{plan}} planned session day(s) (today’s sets/reps included).',
    'recap.assessment.sessionAlignPartial':
      'At least {{plan}} planned session day(s) in the window: not enough logged data for a reliable average (weights / reps).',
    'recap.assessment.sessionOverrides': '{{d}} day(s) with set/rep tweaks · {{t}} exercise(s).',
    'recap.assessment.sessionOverridesNone': 'No “today’s sets/reps” tweaks in this window.',
    'recap.assessment.loadBlock': 'Load (kg × reps)',
    'recap.assessment.weightedDays': '{{n}} days with at least one logged weight',
    'recap.assessment.volumeSum': 'Total volume on those days: {{v}} (kg×reps)',
    'recap.assessment.avgVolume': 'Average on “with weight” days: {{v}}',
    'recap.assessment.loadOnlyWeightedDays':
      'Days without logged load are excluded from these volume averages.',
    'recap.assessment.repsBlock': 'Reps & difficulty',
    'recap.assessment.totalReps': '{{n}} strength reps (checked) in window',
    'recap.assessment.avgRepsPerDay': 'Average on days with reps: {{n}}',
    'recap.assessment.avgDifficulty': 'Mean difficulty (catalog): {{d}} / 5',
    'recap.assessment.noDifficulty': 'Few exercises with a difficulty tag in the database.',
    'recap.assessment.quizHeading': 'Profile quiz ({{done}} / {{total}})',
    'recap.assessment.suggestions': 'Suggestions',
    'recap.assessment.predictions': 'Outlook',

    'recap.analyse.cardioLineKm': '{{km}} km · {{n}} run(s) merged.',
    'recap.analyse.cardioLineJump': 'Jump rope: {{n}} jumps in period.',
    'recap.analyse.calJustified': '{{n}} justified day(s) in period.',
    'recap.analyse.calFullDays': '{{n}} day(s) at 100% completion.',
    'recap.analyse.calChallenge': 'Active challenge: {{title}}.',
    'recap.analyse.kpiRunning': 'Running (period)',
    'recap.analyse.kpiStreak': 'Training streak',
    'recap.analyse.kpiStreakBest': 'Best {{n}} d',
    'recap.analyse.kpiChallenges': 'Active challenges',
    'recap.analyse.kpiGtg': 'GTG',
    'recap.analyse.kpiActiveKcal': 'Active kcal',
    'recap.analyse.alerts': 'Attention points',
    'recap.analyse.quizIncomplete': 'Profile questionnaire incomplete — finish it to refine advice.',
    'recap.analyse.pillarCardio': 'Cardio & challenges',
    'recap.analyse.pillarCalendar': 'Calendar & challenges',
    'recap.analyse.noCardioData': 'Little cardio logged in this period.',
    'recap.analyse.noCalendarData': 'Check off sessions to feed the calendar.',
    'recap.analyse.filterAll': 'All',
    'recap.analyse.loadingInsights': 'Preparing insights…',
    'recap.analyse.emptyWindow': 'Not enough reliable signal for this window.',
    'recap.analyse.cardioBlock': 'Running & cardio',
    'recap.analyse.bestRuns': 'Best runs (distance)',
    'recap.analyse.unnamedExercise': 'Unidentified movement',
    'recap.analyse.periodStats': 'Period statistics',
    'recap.analyse.bestMonths': 'Best months (in period)',
    'recap.analyse.topExercises': 'Most trained exercises (reps)',
    'recap.analyse.bestStreak': 'Best streak',
    'recap.analyse.topMuscles': 'Most stressed zones',
    'recap.analyse.periodHighlights.title': 'Period recap',
    'recap.analyse.periodHighlights.empty': 'Not enough data for this period.',
    'recap.analyse.noWeight': 'Add a weigh-in (Body tracking) to anchor the weight trend.',
    'recap.benchmark.title': 'Benchmarks & comparisons',
    'recap.benchmark.subtitle':
      'Your profile compared with running, street workout and population standards — not just raw numbers.',
    'recap.benchmark.hint':
      'Local estimates from your Momentum data and public sport benchmarks. Click a card for detail.',
    'recap.programCoach.signalsExtra': 'Detailed program signals',
    'recap.enrichment.pushPull': 'Push / Pull (reps)',
    'recap.enrichment.adherenceItems': 'Item adherence',
    'recap.enrichment.weightDelta': 'Weight change',
    'recap.enrichment.weightLatest': 'Latest: {{v}} kg',
    'recap.enrichment.dowAdherence': 'Completion by weekday',
    'recap.enrichment.muscleShare': 'Muscle share (reps)',
    'recap.enrichment.feedbackAggregate': 'Session feedback (averages)',
    'recap.enrichment.feedbackCount': '{{n}} sessions logged',
    'recap.enrichment.feedback.ressenti': 'Feel',
    'recap.enrichment.feedback.difficulte': 'Difficulty',
    'recap.enrichment.feedback.motivation': 'Motivation',
    'recap.enrichment.feedback.sommeil': 'Sleep (feedback)',

    'recap.programCoach.title': 'Program analysis',
    'recap.programCoach.vision': 'Coach view',
    'recap.programCoach.musclePlan': 'Muscle distribution (weekly plan)',
    'recap.programCoach.pushPullRatio': 'Planned push/pull ratio: {{ratio}}',
    'recap.programCoach.levelStructural': 'Structure & balance',
    'recap.programCoach.levelProgression': 'Actual progression',
    'recap.programCoach.levelRecovery': 'Recovery',
    'recap.programCoach.levelTrends': 'Detected trends',
    'recap.programCoach.levelCompliments': 'Positive points',
    'recap.programCoach.levelRecommendations': 'Recommendations',
    'recap.programCoach.noProgram': 'Activate a program for this analysis.',
    'recap.programCoach.noProgression': 'Check off sessions to compare plan vs actual.',
    'recap.programCoach.noRecovery': 'Connect Garmin or log feedback to enrich.',
    'recap.programCoach.noTrends': 'Not enough cross-data in this period.',
    'recap.programCoach.noCompliments': 'Keep training — compliments come with consistency.',
    'recap.programCoach.noRecommendations': 'Program already well calibrated on current data.',

    'recap.crossCoach.badge': 'Coach',
    'recap.crossCoach.title': 'Body · training · nutrition snapshot',
    'recap.crossCoach.subtitle':
      'Cross-pillar recap and prioritized nudges from your local logs (not medical advice).',
    'recap.crossCoach.loadingChip': 'Nutrition loading…',
    'recap.crossCoach.loadingGarminChip': 'Garmin loading…',
    'recap.crossCoach.pillar.training': 'Training',
    'recap.crossCoach.pillar.body': 'Body',
    'recap.crossCoach.pillar.nutrition': 'Nutrition',
    'recap.crossCoach.pillar.trainingLine':
      '{{days}} active days · {{reps}} reps this window · total load (kg×reps): {{vol}}',
    'recap.crossCoach.pillar.distinctExercisesLine':
      'Distinct program exercises checked in the recent window: ~{{n}}',
    'recap.crossCoach.pillar.bodyLine.weight': 'Latest weigh-in this window: {{w}} kg',
    'recap.crossCoach.pillar.bodyLine.none': 'No weigh-in logged in this window.',
    'recap.crossCoach.pillar.nutritionLine.loading': 'Loading nutrition journal…',
    'recap.crossCoach.pillar.nutritionLine.days': '{{n}} day(s) with at least one meal logged in this window',
    'recap.crossCoach.pillar.nutritionLine.empty': 'No meals logged in this window.',
    'recap.crossCoach.gapsTitle': 'To sharpen the recap',
    'recap.crossCoach.gap.quiz': 'Finish the profile quiz to align consistency targets and tips.',
    'recap.crossCoach.gap.nutrition_empty': 'Nutrition plan active but no meals logged across 28d.',
    'recap.crossCoach.gap.body_weight': 'Add a weigh-in (body tracking) to anchor weight trends.',
    'recap.crossCoach.disclaimer':
      'Computed locally from your logs; diet or health advice still belongs with a trusted professional.',
    'recap.crossCoach.remarksHeading': 'Notes',
    'recap.crossCoach.insight.quizIncomplete':
      'Profile quiz still incomplete ({{done}} / {{total}}): when you have five minutes it tunes targets and wording.',
    'recap.crossCoach.insight.logMealsWhenProgram':
      'Nutrition plan active — a handful of logged days quickly shows gaps vs targets.',
    'recap.crossCoach.insight.logMealsWhenProgramWithTraining':
      'Strong training streak but no meals logged: even 2–3 logged days clarify whether intake matches workload.',
    'recap.crossCoach.insight.tryMealsForTrainingContext':
      'No nutrition plan? Occasional meal notes still pair nicely with workouts for context.',
    'recap.crossCoach.insight.weekMoreActive':
      'Strong week — {{current}} active days, a notch above your usual trailing-week average (~{{priorAvg}}).',
    'recap.crossCoach.insight.weekLessActive':
      'Quieter week — {{current}} active days vs your recent trailing average (~{{priorAvg}}). Could be deliberate recovery or life load; skip the guilt loop.',
    'recap.crossCoach.insight.weekLiftVolumeModerate':
      'Loaded volume is a touch higher than usual over the past 7 days — keep fatigue and sleep in view.',
    'recap.crossCoach.insight.weekLiftVolumeStrong':
      'Loaded volume is clearly above prior weeks — if it keeps stacking, budget easy days or mobility.',
    'recap.crossCoach.insight.weekLiftVolumeVeryStrong':
      'Major loaded-volume spike versus prior weeks — prioritize recovery staples (sleep, food, hydration) before piling more on.',
    'recap.crossCoach.insight.repsWeekStrongerVsRecentWeeks':
      'This week lifts more logged strength reps than the earlier blocks inside the window — good if soreness stays manageable.',
    'recap.crossCoach.insight.repsWeekQuieterVsRecentWeeks':
      'Fewer reps this week versus prior windows — might be tapering or schedule noise; sanity-check versus how you felt.',
    'recap.crossCoach.insight.sportUpNutritionAligned':
      'At the same time: higher activity alongside calories drifting near targets (~{{meanPct}} % of target on avg).',
    'recap.crossCoach.insight.planCheckStreak':
      'Plan check streak: {{days}} day(s) ending today — nice alignment with the planned foods.',
    'recap.crossCoach.insight.planChecksBuilding':
      '{{leaves}} plan checks across {{days}} day(s) — useful without journaling every gram.',
    'recap.crossCoach.insight.regularityLow':
      'Consistency is under the quiz’s indicative pacing ({{pct}} %) — repeatable weekly slots outperform sporadic grind.',
    'recap.crossCoach.insight.sessionLoadGap':
      'Where planned vs logged load is comparable you’re drifting from the blueprint (think ~{{score}} % on average lately) — accurate sets/reps make this read trustworthy.',
    'recap.crossCoach.insight.sessionLoadGood':
      'Solid planned-vs-logged load (~{{score}} %) lately — adaptations are reflecting what you train.',
    'recap.crossCoach.insight.weightDown28':
      'Weight trending down ~{{delta}} kg on recent weigh-ins — cross-check intake and workload without overstating causality.',
    'recap.crossCoach.insight.weightUp28':
      'Weight up ~{{delta}} kg on recent weigh-ins — normal in surplus; contextualize vs your stated goal.',
    'recap.crossCoach.insight.addWeighIn':
      'No weigh-in on this window: one weekly-ish point often reveals the trend.',
    'recap.crossCoach.insight.firstMealsLogged':
      '{{days}} day(s) logged in 28d — momentum builds faster with short streaks than with rare “perfect”.',
    'recap.crossCoach.insight.nutritionProgramBuilding':
      'Nutrition program + journaling that grows: favor micro-adjustments you can repeat.',
    'recap.crossCoach.insight.complianceStrong':
      'Average compliance trending solid (~{{score}} / 100) on tracked days lately.',
    'recap.crossCoach.insight.complianceLow':
      'Average compliance softer (~{{score}} / 100) on tracked days — timing/portions/program fit may merit a tweak.',
    'recap.crossCoach.insight.calorieVariance':
      'Daily calorie swings are noticeable lately — repeatable meal templates tame yo-yos without rigidity.',
    'recap.crossCoach.insight.gtgBeneficialRhythm':
      'Grease the Groove showing up ({{days}} days in 28, ~{{reps}} reps total): neural practice without heavy fatigue — a solid add-on for pull-ups/dips/push-ups alongside running.',
    'recap.crossCoach.insight.gtgPlanHalfPlus':
      '{{days}} days at least halfway through your GTG plan: smart frequency without needing a perfect score every day.',
    'recap.crossCoach.insight.gtgFullDays':
      '{{days}} full GTG days lately — nice consistency. If sets feel trivial for several days, consider +1 rep per set.',
    'recap.crossCoach.insight.gtgLightTouch':
      'A light GTG touch this period ({{days}} days): already useful, and not mandatory daily — quality beats volume.',
    'recap.crossCoach.insight.gtgRecoveryFriendly':
      'Active GTG this week alongside solid cardio: easy mini-sets tend to sit well if you avoid failure.',
    'recap.crossCoach.insight.gtgOptionalExplore':
      'Grease the Groove (Challenges tab) can nudge pull-ups/dips/push-ups with minimal fatigue — worth a look if curious, zero pressure.',
    'recap.crossCoach.insight.gtgAdjustVolume':
      'GTG check-ins are sporadic and rarely past half the daily plan — maybe too many slots or exercises; aim for 4–6 easy mini-sets instead of catching up in one go.',
    'recap.crossCoach.insight.trainingProgramAnchored':
      'You are hitting planned training days (~{{pct}} %) more often lately — anchors progression.',
    'recap.crossCoach.insight.keepLogging':
      'Keep topping up lifts, weigh-ins or meals; richer logs make recap insights sharper.',
    'recap.crossCoach.insight.startAnyPillar':
      'Log a session, weigh-in or meal — once any pillar fills in, recap messages get more specific.',

    'recap.crossCoach.insight.firstNutritionJournalDay':
      'First logged meal day alongside your nutrition program — nice milestone; momentum beats perfection.',
    'recap.crossCoach.insight.weekStepsUpModerate':
      'Garmin steps are mildly above recent weekly norms — complements gym work nicely.',
    'recap.crossCoach.insight.weekStepsUpStrong':
      'Walking volume is noticeably up versus prior Garmin weeks — awesome if intentional; mindful if stacking with heavy lifting.',
    'recap.crossCoach.insight.weekFewerSteps':
      'Fewer Garmin steps lately — often commute, weather, or recovery weeks; metrics aren’t a verdict.',
    'recap.crossCoach.insight.stepsAndTrainingUp':
      'At the same time: higher Garmin steps and more active days in Momentum lately — complementary movement, not necessarily one cause.',
    'recap.crossCoach.insight.garminStressSleepLoad':
      'On sampled Garmin days: average stress ~{{stress}} and sleep ~{{sleep}} h — a broad “load” hint; cross-check with how you feel (indicative).',
    'recap.crossCoach.insight.seriesOverridesMany':
      '{{days}} day(s) with “today’s sets/reps” tweaks in-window · {{touches}} exercise line(s) touched: your planned load tracks your adjustments.',
    'recap.crossCoach.insight.distinctExercisesRich':
      '~{{n}} program exercises touched recently: healthy variety if recovery keeps up.',
    'recap.crossCoach.insight.weightTrendMatchesLeanGoal':
      'Your “lean / toned” goal aligns with a measured weight drift down (~{{delta}} kg this window) — still balance energy intake and fatigue before big changes.',
    'recap.crossCoach.insight.weightTrendMassGoal':
      'A “more muscular” goal meshes better with a modest rise (~{{delta}} kg) if training and intake match intent.',
    'recap.crossCoach.insight.quizCardioPriority':
      'Your quiz flags cardio as a priority: two short, repeatable sessions often lift conditioning without eating into lifting recovery.',
    'recap.crossCoach.insight.quizUpperLowerFocus':
      'Upper- or lower-body emphasis from the quiz: alternating focused blocks with full-body days often keeps volume productive.',
    'recap.crossCoach.insight.weightDown7':
      '~{{delta}} kg over the past 7 days on weigh-ins: a short signal—confirm across 2–3 weeks.',
    'recap.crossCoach.insight.weightUp7':
      '~{{delta}} kg over the past 7 days: a snapshot worth tracking with at least a weekly rhythm.',
    'recap.crossCoach.insight.quietSportRecentDays':
      'About {{days}} days since the last tracked session despite prior history — a tiny scheduled slot is often enough to restart.',

    'recap.muscleGroup.chest': 'Chest',
    'recap.muscleGroup.back': 'Back',
    'recap.muscleGroup.shoulders': 'Shoulders',
    'recap.muscleGroup.biceps': 'Biceps',
    'recap.muscleGroup.triceps': 'Triceps',
    'recap.muscleGroup.forearms': 'Forearms',
    'recap.muscleGroup.neck': 'Neck',
    'recap.muscleGroup.adductors': 'Adductors',
    'recap.muscleGroup.glutes': 'Glutes',
    'recap.muscleGroup.legs': 'Legs',
    'recap.muscleGroup.quads': 'Quadriceps',
    'recap.muscleGroup.hamstrings': 'Hamstrings',
    'recap.muscleGroup.calves': 'Calves',
    'recap.muscleGroup.tibialis_anterior': 'Tibialis anterior',
    'recap.muscleGroup.core': 'Core',
    'recap.muscleGroup.full_body': 'Full body',

    'anatomy.bank.sectionTitle': 'Anatomy view',
    'anatomy.bank.noMappedMuscles':
      'No 3D region matches this entry’s muscle labels yet. Refine labels in the database or the fine → group mapping.',
    'anatomy.bank.viewHintExercise':
      'Red: primary zones · orange: secondary. Default camera follows back vs front based on listed muscles.',
    'anatomy.bank.viewHintStretch':
      'Dark blue: primary zones · blue: secondary. Default camera follows back vs front based on listed areas.',
    'anatomy.bank.fallbackBodyHint':
      'No muscle maps to the 3D mesh yet: showing full body in a neutral tint. You can refine labels in the database.',

    'recap.zones.title': 'Per muscle zone',
    'recap.zones.intro':
      'Recap scores + checked reps (same source as calendar / data entry). Legs split into quads / hamstrings / calves / tibialis anterior; running and jump rope spread cardio load by session type, pace and duration. Card colors blend relative volume + relative load (aligned with per-zone 3D colors when meshes are mapped).',
    'recap.zones.section.upper': 'Upper body & trunk',
    'recap.zones.section.arms': 'Arms',
    'recap.zones.section.legs': 'Legs',
    'recap.zones.section.poly': 'Full-body / compound',
    'recap.zones.detail.chest': 'Chest (global) — flyes / incline / close-grip share this score.',
    'recap.zones.detail.back':
      'Back: traps, lats, rhomboids, erectors (one aggregated “back” load + pulls / rows).',
    'recap.zones.detail.shoulders':
      'Shoulders / delts (ant., lat., post.); forearms mainly through pulls and curls.',
    'recap.zones.detail.core': 'Planks, abs, obliques — anything mapped as “core” in the program.',
    'recap.zones.detail.biceps': 'Biceps + brachialis (single load bucket).',
    'recap.zones.detail.triceps': 'Triceps heads grouped together.',
    'recap.zones.detail.forearms': 'Forearms — wrist, grip, flexors / extensors.',
    'recap.zones.detail.neck': 'Neck — SCM, splenius, cervical isometrics.',
    'recap.zones.detail.adductors': 'Adductors — inner thigh, sumo, Copenhagen.',
    'recap.zones.detail.quads':
      'Quadriceps — running, squats, jumps; cardio split varies by session type (e.g. intervals vs easy).',
    'recap.zones.detail.hamstrings':
      'Hamstrings — posterior chain; relatively more on long runs and steady rhythm.',
    'recap.zones.detail.glutes': 'Glutes — hip extension, thrusts, sprint power.',
    'recap.zones.detail.calves':
      'Calves — push-off, jump rope, running stability.',
    'recap.zones.detail.tibialis_anterior':
      'Tibialis anterior — dorsiflexion and foot-strike control; tends to rise with faster/interval running depending on pace and duration.',
    'recap.zones.detail.fullBody':
      'Burpees, circuits, multi-joint moves — poly bucket load; the big number is total checked strength reps (no double-count).',
    'recap.zones.loadDisplay': 'Displayed load',
    'recap.zones.strength': 'Strength (decay)',
    'recap.zones.cardioRaw': 'Raw cardio',
    'recap.zones.recoveryLabel': 'Recovery read',
    'recap.zones.recovery.ready': 'Ready to train',
    'recap.zones.recovery.inProgress': 'Recovering',
    'recap.zones.recovery.fatigued': 'High fatigue',
    'recap.zones.volumeCheckedTitle': 'Checked volume',
    'recap.zones.cardioMinutesTitle': 'Cardio activation',
    'recap.zones.cardioMinutesValue': '{{m}} min ({{pct}}%)',
    'recap.zones.repsChecked': 'Checked volume (rounded)',
    'recap.zones.repsPartsHint':
      'Sum of reps (or plank seconds) from checked sets in the window, split using the Exercises database muscle groups (shared parts when multiple muscles).',
    'recap.zones.topFromProgram': 'Exercises (Exercises tab reference)',
    'recap.zones.exerciseLine': '{{name}} · {{n}} {{unit}}',
    'recap.zones.unitReps': 'reps (share)',
    'recap.zones.unitSeconds': 's plank (share)',
    'recap.zones.fullBodyVolumeTitle':
      'Total checked strength reps in the window (once per set, all muscle zones combined).',
    'recap.zones.fullBodyVolumeFoot':
      'Other cards show shares split from the Exercises muscle map; here = raw rep sum (excludes hold seconds).',
    'recap.zones.endurancePushupsExercise': 'Push-ups (Endurance tab)',
    'recap.zones.endurancePushupsSplitLine':
      '{{total}} push-ups · {{parts}} to this zone ({{pct}}% of Endurance push-up volume)',
    'recap.zones.endurancePushupsSplitTitle':
      'All Endurance push-ups are counted; the recap splits each rep across chest, triceps, shoulders, and core (same model as cardio load). The right-hand detail is this card’s share of that total.',
    'recap.zones.unmappedExerciseName':
      'Exercise (not in current program) — check calendar or Exercises tab',

    'recap.endurance.title': 'Logged endurance & cardio',
    'recap.endurance.intro':
      'Sessions saved in the Endurance tab, filtered to the same period as this recap.',
    'recap.endurance.empty': 'No endurance sessions in this period.',
    'recap.endurance.activity.running': 'Running',
    'recap.endurance.activity.jumprope': 'Jump rope',
    'recap.endurance.activity.pushups': 'Push-ups (sessions)',
    'recap.endurance.activity.swimming': 'Swimming',
    'recap.endurance.activity.boxing': 'Boxing / bag',
    'recap.endurance.sumMinutes': '{{m}} min total',
    'recap.endurance.sumKm': '{{km}} km total',
    'recap.endurance.sumPushups': '{{n}} push-ups total',
    'recap.endurance.sumJumps': '{{n}} jumps total',
    'recap.endurance.sumLoad': 'cal. load ~{{n}}',
    'recap.endurance.row.km': '{{km}} km',
    'recap.endurance.row.min': '{{m}} min',
    'recap.endurance.row.runType': '· profile {{type}}',
    'recap.endurance.row.jumps': '{{n}} jumps',
    'recap.endurance.row.ropeType': '· mode {{type}}',
    'recap.endurance.row.pushups': '{{n}} push-ups',

    'recap.challenges.title': 'Endurance challenges',
    'recap.challenges.empty': 'No relevant challenge in this period (or none created yet).',
    'recap.challenge.unnamed': 'Unnamed challenge',
    'recap.challenge.activity': 'Activity: {{type}}',
    'recap.challenge.status': 'status {{s}}',
    'recap.challenge.goalPushups': '≥ {{n}} push-ups',
    'recap.challenge.goalDuration': '≤ {{min}} min',
    'recap.challenge.goalDistance': '≥ {{km}} km',
    'recap.challenge.goalJumps': '≥ {{n}} jumps',
    'recap.challenge.noNumericGoal': 'Open goal (see challenge notes)',
    'recap.challenge.lastDone': 'Last completion: {{date}}',
    
    // Finance
    'finance.title': 'Finance',
    'finance.subtitle': 'Complete personal finance management',
    'finance.inDevelopment': 'Under development',
    'finance.underDevelopment': 'Under development',
    'finance.comingSoon': 'Coming soon',
    'finance.subTabs.dashboard': 'Dashboard',
    'finance.subTabs.bourse': 'Stock Market',
    'finance.subTabs.budget': 'Personal Budget',
    'finance.subTabs.investissements': 'Diversified Investments',
    'finance.subTabs.smartShopping': 'Smart Shopping',
    'finance.subTabs.planificateur': 'Planner',
    'finance.subTabs.calendrier': 'Calendar',
    
    // Planificateur Financier
    'finance.planificateur.sections.repartition': 'Salary Distribution',
    'finance.planificateur.sections.loisirs': 'Leisure Planning',
    'finance.planificateur.sections.3ans': '3-Year Planning',
    'finance.planificateur.sections.sync': 'Synchronization',
    'finance.planificateur.repartition.title': 'Salary Distribution',
    'finance.planificateur.repartition.loyer': 'Rent',
    'finance.planificateur.repartition.or': 'Gold Investment',
    'finance.planificateur.repartition.bourse': 'Stock Investment',
    'finance.planificateur.repartition.cash': 'Cash Accumulation',
    'finance.planificateur.loisirs.title': 'Leisure Planning',
    'finance.planificateur.3ans.title': '3-Year Planning',
    'finance.planificateur.3ans.timeline': 'Interactive Timeline',
    'finance.planificateur.3ans.chargesFixes': 'Monthly Fixed Charges',
    'finance.planificateur.3ans.epargne': 'Smart Leisure Savings',
    'finance.planificateur.sync.title': 'Cross-Module Synchronization',
    'finance.subTabs.synthese': 'Summary',
    'finance.subTabs.theorieRealite': 'Theory vs Reality',
    
    // Diversified Investments
    'finance.investissements.subTabs.dashboard': 'Unified Dashboard',
    'finance.investissements.subTabs.or': 'Physical Gold',
    'finance.investissements.subTabs.liquidites': 'Liquidity',
    'finance.investissements.subTabs.bourseCrypto': 'Stock & Crypto',
    
    // Budget Personnel
    'finance.budget.subTabs.dashboard': 'Dashboard',
    'finance.budget.subTabs.categories': 'Categories',
    'finance.budget.subTabs.calendar': 'Calendar',
    'finance.budget.revenus': 'Income',
    'finance.budget.depenses': 'Expenses',
    'finance.budget.epargne': 'Savings',
    'finance.budget.restant': 'Remaining',
    'finance.budget.statut.maitrise': 'Under Control',
    'finance.budget.statut.attention': 'Attention',
    'finance.budget.statut.depassement': 'Over Budget',
    'finance.budget.statut.critique': 'Critical',
    
    // HomePage
    'home.title.line1': 'Expect nothing,',
    'home.title.line2': 'appreciate',
    'home.title.line3': 'everything.',
    'home.cta': 'START TRAINING',
    
    // Settings
    'settings.title': 'Settings',
    'settings.language': 'Language',
    'settings.language.description': 'Choose the interface language',
    
    // Common
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.close': 'Close',
    'common.loading': 'Loading...',
    'common.error': 'Error',
    'common.success': 'Success',
    
    // Justifications
    'justification.maladie': 'Sickness',
    'justification.flemme': 'Laziness',
    'justification.pas_le_temps': 'No time',
    'justification.autre': 'Other',
    'justification.title': 'Justify absence of activity',
    'justification.select_reason': 'Select a reason',
    'justification.note': 'Note (optional)',
    'justification.note.placeholder': 'Add details...',
    'justification.monthly': 'Monthly justifications',
    
    // Calendar
    'calendar.stats.reps_endurance': 'reps + endurance',
    'calendar.stats.total_time': 'total time',
    'calendar.sessions': 'sessions',
    'calendar.heatmap.viewModes.month': 'Month',
    'calendar.heatmap.viewModes.year': 'Year',
    'calendar.heatmap.viewModes.streaks': 'Streaks',
    'calendar.heatmap.intensity': 'Intensity',
    'calendar.heatmap.showStats': 'Show stats',
    'calendar.heatmap.hideStats': 'Hide stats',
    'calendar.heatmap.streaksAnalysis': 'Streaks analysis',
    'calendar.heatmap.monthlyJustifications': 'Monthly justifications:',
    'calendar.heatmap.yearSummary': '{{year}} Summary',
    'calendar.heatmap.bestMonth': 'Best month',
    'calendar.heatmap.bestDay': 'Best day',
    'calendar.heatmap.avgPerSession': 'Average/session',
    'calendar.heatmap.repsPerSession': 'reps per session',
    'calendar.heatmap.intensityLabels.extreme': 'Extreme',
    'calendar.heatmap.intensityLabels.intense': 'Intense',
    'calendar.heatmap.intensityLabels.moderate': 'Moderate',
    'calendar.heatmap.intensityLabels.light': 'Light',
    'calendar.heatmap.intensityLabels.rest': 'Rest',
    'calendar.heatmap.monthNames.january': 'January',
    'calendar.heatmap.monthNames.february': 'February',
    'calendar.heatmap.monthNames.march': 'March',
    'calendar.heatmap.monthNames.april': 'April',
    'calendar.heatmap.monthNames.may': 'May',
    'calendar.heatmap.monthNames.june': 'June',
    'calendar.heatmap.monthNames.july': 'July',
    'calendar.heatmap.monthNames.august': 'August',
    'calendar.heatmap.monthNames.september': 'September',
    'calendar.heatmap.monthNames.october': 'October',
    'calendar.heatmap.monthNames.november': 'November',
    'calendar.heatmap.monthNames.december': 'December',
    'calendar.heatmap.streaks.currentStreak': 'Current streak',
    'calendar.heatmap.streaks.longestStreak': 'Personal record',
    'calendar.heatmap.streaks.longestStreakDesc': 'Longest streak',
    'calendar.heatmap.streaks.consecutiveDays': 'Consecutive days',
    'calendar.heatmap.streaks.noStreak': 'No streak in progress',
    
    // Stats
    'stats.current_streak': 'Current streak',
    'stats.longest_streak': 'Personal record',
    'stats.justified_days': 'Justified days',
    
    // Today
    'today.no_activity': 'No activity recorded',
    'today.justify': 'Justify absence',
    
    // General
    'general.days': 'days',
    'general.minutes': 'minutes',
    'general.reps': 'repetitions',

    // Books (fallback old system for compatibility / validation)
    'books.subtitle': 'Manage your personal library, reading sessions and backups — everything is stored locally in your browser.',
    'books.pages': 'pages',
    'books.form.title': 'Book title',
    'books.form.author': 'Author',
    'books.form.year': 'Year',
    'books.form.genre': 'Genre',
    'books.form.genre.placeholder': 'Ex: Science-Fiction, Essay...',
    'books.form.pages': 'Number of pages',
    'books.form.status': 'Status',
    'books.form.coverUpload': 'Cover image (upload)',
    'books.form.shortSummary': 'Short summary',
    'books.form.longSummary': 'Detailed summary',
    'books.form.score': 'Personal rating (0–5 stars)',
    'books.form.score.help': 'This rating is purely indicative and stays local.',
    'books.status.inProgress': 'In progress',
    'books.status.completed': 'Completed',
    'books.status.toRead': 'To read',
    'books.status.abandoned': 'Abandoned',
    'books.status.paused': 'Paused',
    'books.actions.title': 'Actions',
    'books.actions.addBook': 'Add book',
    'books.actions.updateBook': 'Update book',
    'books.actions.cancelEdit': 'Cancel edit',
    'books.actions.export': 'Export JSON',
    'books.actions.import': 'Import JSON',
    'books.actions.editBook': 'Edit',
    'books.actions.deleteBook': 'Delete',
    'books.actions.addSession': 'Add session',
    'books.search.label': 'Search',
    'books.search.placeholder': 'Filter by title or author...',
    'books.hint.localStorage': 'All data is stored locally (localStorage). You can back it up or restore it using the buttons above.',
    'books.sections.inProgress': 'Books in progress',
    'books.sections.completed': 'Completed books',
    'books.sections.toRead': 'Books to read',
    'books.empty.inProgress': 'No books in progress yet. Add a book using the form above.',
    'books.empty.completed': 'You haven’t marked any book as completed yet.',
    'books.empty.toRead': 'You don’t have any books marked as "To read" yet.',
    'books.detail.noTitle': 'Untitled book',
    'books.detail.noSelection': 'No book selected',
    'books.detail.subtitle': 'Reading history and statistics for this book.',
    'books.detail.subtitle.empty': 'Click a book in the carrousels to see its details and add reading sessions.',
    'books.detail.author': 'Author',
    'books.detail.genre': 'Genre',
    'books.detail.year': 'Year',
    'books.detail.pages': 'Pages',
    'books.detail.status': 'Status',
    'books.detail.shortSummary': 'Short summary',
    'books.detail.longSummary': 'Detailed summary',
    'books.detail.notes': 'Notes',
    'books.detail.noSelectionLong': 'Select a book from the lists above to see its details, reading history and to add sessions.',
    'books.stats.totalTime': 'Total reading time',
    'books.stats.minutes': 'minutes',
    'books.stats.totalPages': 'Total pages read',
    'books.stats.sessionsCount': 'Number of sessions',
    'books.stats.estimatedRemaining': 'Estimated remaining time',
    'books.sessions.listTitle': 'Reading sessions',
    'books.sessions.empty': 'No sessions recorded yet.',
    'books.sessions.addTitle': 'Add a reading session',
    'books.sessions.date': 'Date',
    'books.sessions.duration': 'Duration (minutes)',
    'books.sessions.pages': 'Pages read during the session',
    'books.sessions.note': 'Note (optional)',
    'books.sessions.addButton': 'Add reading session',
    'books.footer.info': 'This first version of the Books tab implements local management of books and reading sessions. The advanced features described in the documentation (3D sphere, PDFs in IndexedDB, multi‑format backups) can be added progressively without impacting the rest of the site.',
    'books.assets.pdfAttached': 'PDF attached',
    'books.assets.noPdf': 'No PDF attached',
    'books.assets.attachPdf': 'Attach PDF',
    'books.assets.removePdf': 'Remove PDF',
    'books.assets.coverAttached': 'Cover attached',
    'books.assets.noCover': 'No cover attached',
    'books.assets.attachCover': 'Add cover',
    'books.assets.changeCover': 'Change cover',
    'books.assets.removeCover': 'Remove cover',
    'books.assets.viewCover': 'View cover',
    'books.dome.show': 'Enable 3D view',
    'books.dome.hide': 'Hide 3D view',
    'books.dome.loading': 'Loading 3D view...',
    'books.filters.title': 'Advanced filters',
    'books.filters.genre': 'Filter by genre',
    'books.filters.minYear': 'Min year',
    'books.filters.maxYear': 'Max year',
    'books.filters.minScore': 'Minimum rating',
    'books.filters.sortTitle': 'Sorting',
    'books.filters.sortBy': 'Sort by',
    'books.filters.sort.recent': 'Most recent first',
    'books.filters.sort.title': 'Title (A → Z)',
    'books.filters.sort.author': 'Author (A → Z)',
    'books.filters.sort.pages': 'Number of pages (descending)',
    'books.filters.sort.score': 'Personal rating (descending)',
    
    // Books - Sub-tabs
    'books.subtabs.library': 'Library',
    'books.subtabs.statistics': 'Statistics',
    
    // Books - Statistics
    'books.statistics.title': 'Reading Statistics',
    'books.statistics.subtitle': 'Analysis of your reading habits and progress',
    'books.statistics.comparison': 'Comparison',
    'books.statistics.filters': 'Filters',
    'books.statistics.period': 'Period',
    'books.statistics.allGenres': 'All genres',
    'books.statistics.allStatuses': 'All statuses',
    'books.statistics.allAuthors': 'All authors',
    'books.statistics.noData.title': 'No reading data',
    'books.statistics.noData.description': 'Start recording reading sessions to see your statistics appear here.',
    'books.statistics.noData.suggestions.title': 'To get started:',
    'books.statistics.noData.suggestions.addBook': 'Add a book to your library',
    'books.statistics.noData.suggestions.addSession': 'Record a reading session',
    'books.statistics.noData.suggestions.viewStats': 'Come back here to see your statistics',
    
    // Books - Status translations
    'books.status.in-progress': 'In progress',
    'books.status.completed': 'Completed',
    'books.status.to-read': 'To read',
    'books.status.paused': 'Paused',
    'books.status.abandoned': 'Abandoned',
    
    // Charts
    'charts.empty.title': 'No data available',
    'charts.empty.message': 'Start recording your workouts to see your charts here.'
  }
};

/**
 * ✅ PHASE 1.1 + 1.2 : Hook optimisé avec cache LRU et lazy loading par namespace
 * 
 * Performance :
 * - Cache LRU des traductions fréquemment utilisées
 * - Lazy loading des namespaces (code splitting)
 * - Support interpolation de paramètres
 * - Invalidation automatique lors du changement de langue
 * - Rétrocompatibilité avec l'ancien système
 * 
 * @returns {Function} Fonction de traduction `t(key, fallback, params)`
 * 
 * @example
 * const t = useTranslation();
 * t('nav.home'); // Charge le namespace 'nav' si nécessaire
 * t('home.title.line1'); // Charge le namespace 'home' et accède à title.line1
 * t('common.save', 'Enregistrer'); // Fallback vers ancien système si namespace non trouvé
 */
export const useTranslation = () => {
  const { language } = useLanguage();
  const languageRef = useRef(language);
  const [loadedNamespaces, setLoadedNamespaces] = useState({});
  const [forceUpdate, setForceUpdate] = useState(0);
  const isMountedRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  // ✅ OPTIMISATION : Invalider le cache si la langue change
  useEffect(() => {
    if (languageRef.current !== language) {
      // La langue a changé, vider le cache pour éviter traductions obsolètes
      translationCache.clear();
      currentCachedLanguage = language;
      languageRef.current = language;
      setLoadedNamespaces({}); // Réinitialiser les namespaces chargés
      setForceUpdate(prev => prev + 1); // Forcer le re-render pour recharger les traductions
      log.debug(`[useTranslation] Cache invalidé - changement de langue: ${languageRef.current} → ${language}`);
    }
  }, [language]);
  
  /**
   * Extrait le namespace et la clé depuis une clé de traduction
   * Exemples :
   * - 'nav.home' -> { namespace: 'nav', key: 'home' }
   * - 'home.title.line1' -> { namespace: 'home', key: 'title.line1' }
   * - 'common.save' -> { namespace: 'common', key: 'save' }
   */
  const parseKey = (key) => {
    const parts = key.split('.');
    const knownNamespaces = [
      'nav',
      'home',
      'settings',
      'common',
      'justification',
      'calendar',
      'stats',
      'today',
      'general',
      'exercises',
      'dataEntry',
      'program',
      'exercisesTab',
      'endurance',
      'progress',
      'history',
      'charts',
      'nutrition',
      'garmin',
      'bodyTracking',
      'nutritionAnalyses',
      'messages',
      'sessionFeedback',
      'books',
      'sport'
    ];
    
    // Si le premier segment est un namespace connu, l'utiliser
    if (knownNamespaces.includes(parts[0])) {
      return {
        namespace: parts[0],
        key: parts.slice(1).join('.')
      };
    }
    
    // Sinon, pas de namespace (ancien format)
    return {
      namespace: null,
      key: key
    };
  };
  
  /**
   * Récupère une valeur depuis un objet en utilisant une clé avec points
   * Exemple: getNestedValue({ title: { line1: 'Hello' } }, 'title.line1') -> 'Hello'
   */
  const getNestedValue = (obj, keyPath) => {
    if (!obj || !keyPath) return null;
    
    const parts = keyPath.split('.');
    let current = obj;
    
    for (const part of parts) {
      if (current && typeof current === 'object' && part in current) {
        current = current[part];
      } else {
        return null;
      }
    }
    
    return typeof current === 'string' ? current : null;
  };
  
  // ✅ PHASE 1.3 : Le preload est maintenant géré par LanguageContext via initI18n()
  // On vérifie simplement si les namespaces critiques sont déjà chargés
  useEffect(() => {
    // Vérifier si les namespaces critiques sont déjà chargés (via preload)
    const criticalNamespaces = ['common', 'nav', 'home'];
    criticalNamespaces.forEach(namespace => {
      const cached = getCachedNamespace(language || LANGUAGES.FR, namespace);
      if (cached) {
        setLoadedNamespaces(prev => ({
          ...prev,
          [namespace]: true
        }));
      }
    });
  }, [language]);
  
  // ✅ PHASE 4.3 : Écouter les événements de hot-reload pour recharger les namespaces
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') {
      return;
    }
    
    const handleHotReload = (event) => {
      const { namespaces, languages, force } = event.detail || {};
      
      // Si force est true, tout recharger
      if (force) {
        translationCache.clear();
        setLoadedNamespaces({});
        log.debug('[useTranslation] Hot-reload: tous les namespaces rechargés');
        return;
      }
      
      // Sinon, recharger seulement les namespaces affectés
      if (languages && languages.includes(language)) {
        const affectedNamespaces = namespaces || [];
        
        // Invalider les namespaces affectés
        affectedNamespaces.forEach(namespace => {
          setLoadedNamespaces(prev => {
            const updated = { ...prev };
            delete updated[namespace];
            return updated;
          });
        });
        
        // Invalider le cache de traduction
        translationCache.clear();
        
        log.debug(`[useTranslation] Hot-reload: namespaces ${affectedNamespaces.join(', ')} rechargés`);
      }
    };
    
    if (typeof window !== 'undefined') {
      window.addEventListener('i18n:reload', handleHotReload);
      
      return () => {
        window.removeEventListener('i18n:reload', handleHotReload);
      };
    }
  }, [language]);
  
  /**
   * Récupère une traduction depuis les namespaces ou l'ancien système
   * @param {string} key - Clé de traduction
   * @param {string} lang - Code de la langue
   * @returns {string|null} Traduction ou null si non trouvée
   */
  const getTranslationFromSource = useCallback((key, lang) => {
    // Parser la clé pour détecter le namespace
    const { namespace, key: namespaceKey } = parseKey(key);
    
    // ✅ PHASE 1.2 : Essayer le nouveau système (namespaces) d'abord
    if (namespace) {
      const namespaceData = getCachedNamespace(lang, namespace);
      if (namespaceData && namespaceKey) {
        const translation = getNestedValue(namespaceData, namespaceKey);
        if (translation) {
          return translation;
        }
      }

      // Fallback robuste: si la locale est complète (ex: fr-FR), essayer la langue de base (fr)
      const baseLang = getBaseLanguage(lang);
      if (baseLang && baseLang !== lang) {
        const baseNamespaceData = getCachedNamespace(baseLang, namespace);
        if (baseNamespaceData && namespaceKey) {
          const baseTranslation = getNestedValue(baseNamespaceData, namespaceKey);
          if (baseTranslation) {
            return baseTranslation;
          }
        }
      }
    }
    
    // ✅ RÉTROCOMPATIBILITÉ : Fallback vers l'ancien système
    return translations[lang]?.[key] || translations[LANGUAGES.FR]?.[key] || null;
  }, [loadedNamespaces]);
  
  // ✅ OPTIMISATION : Mémoriser la fonction t avec la langue actuelle
  const t = useCallback((key, fallbackOrParams = key, paramsOrUndefined = {}) => {
    const lang = language || LANGUAGES.FR;
    
    // ✅ Détection automatique : si le deuxième argument est un objet (et pas une string), c'est params
    let fallback = key;
    let params = {};
    
    if (typeof fallbackOrParams === 'object' && fallbackOrParams !== null && !Array.isArray(fallbackOrParams)) {
      params = { ...fallbackOrParams };
      if (typeof params.defaultValue === 'string') {
        fallback = params.defaultValue;
        delete params.defaultValue;
      } else {
        fallback = key;
      }
    } else {
      // Le deuxième argument est une string → c'est fallback
      fallback = fallbackOrParams;
      params = paramsOrUndefined;
    }
    
    // ✅ PHASE 2.3 : Support de la pluralisation si params.count est présent
    if (params && typeof params.count === 'number') {
      const count = params.count;
      
      // Générer la clé de cache pour la pluralisation
      const paramsHash = hashParams(params);
      const cacheKey = `${lang}:${key}:plural:${count}:${paramsHash}`;
      
      // Vérifier le cache
      if (translationCache.has(cacheKey)) {
        return translationCache.get(cacheKey);
      }
      
      // Fonction helper pour récupérer une traduction
      const getTranslation = (translationKey, fallbackValue) => {
        const result = getTranslationFromSource(translationKey, lang);
        return result || fallbackValue;
      };
      
      // Utiliser tPluralFromNamespaces pour la pluralisation
      let result = tPluralFromNamespaces(key, count, lang, getTranslation, fallback);

      const otherParams = { ...params };
      delete otherParams.count;
      if (Object.keys(otherParams).length > 0) {
        result = interpolateTranslation(result, otherParams, lang);
      }

      translationCache.set(cacheKey, result);
      return result;
    }
    
    // Générer la clé de cache (inclut langue, clé, et hash des paramètres)
    const paramsHash = hashParams(params);
    const cacheKey = paramsHash 
      ? `${lang}:${key}:${paramsHash}` 
      : `${lang}:${key}`;
    
    // ✅ OPTIMISATION : Vérifier le cache d'abord (O(1) lookup)
    if (translationCache.has(cacheKey)) {
      const cached = translationCache.get(cacheKey);
      return cached;
    }
    
    // Récupérer la traduction depuis les namespaces ou l'ancien système
    let translation = getTranslationFromSource(key, lang);
    const resolvedFromSource = !!translation;

    // Si namespace pas encore chargé, déclencher le chargement en arrière-plan
    const { namespace, key: parsedNamespaceKey } = parseKey(key);
    if (!translation && namespace) {
      // Vérifier d'abord si le namespace est déjà chargé dans le loader (via preload)
      const cachedNamespace = getCachedNamespace(lang, namespace);
      if (cachedNamespace) {
        // Le namespace est chargé via preload, utiliser directement
        const cachedTranslation = getNestedValue(cachedNamespace, parsedNamespaceKey);
        if (cachedTranslation) {
          translation = cachedTranslation;
        }
      } else if (!loadedNamespaces[namespace]) {
        // Le namespace n'est pas chargé, le charger maintenant
        loadTranslationNamespace(lang, namespace).then(() => {
          if (!isMountedRef.current) return;
          setLoadedNamespaces(prev => ({
            ...prev,
            [namespace]: true
          }));
          setForceUpdate(prev => prev + 1); // Forcer le re-render pour afficher la traduction
        }).catch(error => {
          log.warn(`[useTranslation] Error loading namespace ${namespace}:`, error);
        });
      }
    }
    
    // ✅ PHASE 4.1 : Validation des clés manquantes (uniquement en développement)
    if (process.env.NODE_ENV === 'development') {
      // Valider la clé même si on utilise le fallback (pour détecter les clés manquantes)
      validateAndWarn(key, lang, translations);
    }
    
    // Utiliser le fallback si traduction non trouvée
    if (!translation) {
      translation = fallback;
    }
    
    // Interpoler les paramètres si présents
    const result = params && Object.keys(params).length > 0
      ? interpolateTranslation(translation, params, lang)
      : translation;

    // Ne pas figer en cache une clé brute tant que le namespace n'a pas répondu :
    // sinon le premier rendu enregistre la clé comme « traduction » et elle reste affichée à vie.
    const shouldCache = resolvedFromSource || !namespace;
    if (shouldCache) {
      translationCache.set(cacheKey, result);
    }

    return result;
  }, [language, loadedNamespaces, getTranslationFromSource]);
  
  return t;
};

/**
 * Fonction utilitaire pour obtenir une traduction
 * @param {string} language - Code de la langue
 * @param {string} key - Clé de traduction
 * @param {string} fallback - Valeur par défaut si la clé n'existe pas
 * @returns {string} Texte traduit
 */
export const getTranslation = (language, key, fallback = key) => {
  const lang = language || LANGUAGES.FR;
  return translations[lang]?.[key] || translations[LANGUAGES.FR]?.[key] || fallback;
};

