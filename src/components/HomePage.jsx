import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useAppNavigation } from '../context/NavigationContext';
import { useAuth } from '../context/AuthContext';
import { useAppLock } from '../context/AppLockContext';
import { useLockWallpaperPlayback } from '../hooks/useLockWallpaperUrls';
import { useHomeWallpaperPlayback } from '../hooks/useHomeWallpaperPlayback';
import { useWelcomeGateSignals } from '../hooks/useWelcomeGateSignals';
import { consumeAtmosphereHandoffOnce } from '../dev/atmosphereLab/unlock/atmosphereHandoffConsumer';
import { useHomepageImages } from '../hooks/useHomepageImages';
import {
  getVisibleHomepageImageIndices,
  isHomepageVideo,
  normalizeHomepageImage,
  pickInitialHomepageImageIndex,
  pickNextHomepageImageIndex
} from '../utils/homepageImagePreferences';
import { preloadAdjacentImages, preloadImage } from '../utils/imageLazyLoader';
import logger from '../utils/logger';
import LanguageSelector from './ui/LanguageSelector';
import NavigationHeader from './ui/NavigationHeader';
import { useTranslation } from '../utils/translations';
import { useSwipeNavigation } from '../hooks/useSwipeNavigation';
import SwipeIndicator from './ui/SwipeIndicator';
import { getSettings } from '../services/swipeNavigationSettings';
import { useQuoteDisplay } from '../hooks/useQuoteDisplay';
import { SplineScene } from './ui/SplineScene';
import { MomentumWelcomeGate } from './ui/MomentumBrandedLoading';
import AtmosphereProductionWelcome, {
  isAtmosphereWelcomeSelected
} from '../dev/atmosphereLab/boot/AtmosphereProductionWelcome.jsx';
import {
  getAppliedHomeLayout,
  listHomeWidgetsInZone,
  resolveHomeAccentHex,
  subscribeHomeAppearance
} from '../utils/homeAppearancePreference';
import { renderHomeWidget } from './home/renderHomeWidget';
import HomeWelcomeMediaLayer from './home/HomeWelcomeMediaLayer';
import { Volume2, VolumeX } from 'lucide-react';

const log = logger.component('HomePage');

/** Plafond de taille (rem) pour que N lignes tiennent sans mesure layout (évite zoom/dézoom JS) */
function getQuoteFontCapRem(lineCount, sandwichBold = false) {
  if (typeof window === 'undefined') return 5;
  const vh = window.innerHeight;
  const narrow = window.innerWidth < 768;
  const reserveFooter = narrow ? vh * 0.37 : vh * 0.31;
  const reserveHeader = Math.min(148, vh * 0.17);
  const budgetPx = Math.max(68, vh - reserveFooter - reserveHeader - 52);
  const lc = Math.max(lineCount, 1);
  let perLineEm = lc >= 5 ? 1.38 : lc >= 3 ? 1.22 : 1.12;
  /** 5 lignes max + sandwich fins→gras→fins : interligne un peu plus haut pour le budget vertical */
  if (lc === 5 && sandwichBold) {
    perLineEm = 1.52;
  }
  const tightFactor = lc === 5 && sandwichBold ? 0.84 : 0.88;
  const maxPx = (budgetPx / (lc * perLineEm)) * tightFactor;
  const cap = maxPx / 16;
  const absoluteMax =
    lc <= 1 ? 4.55 : lc === 2 ? 4 : lc === 3 ? 3.4 : lc === 4 ? 2.75 : 2.05;
  let abs = absoluteMax;
  if (lc === 5 && sandwichBold) {
    abs = Math.min(abs, 1.58);
  }
  return Math.max(0.68, Math.min(cap, abs));
}

const HomePage = () => {
  const { setActiveTab, activeTab } = useAppNavigation();
  const { isAuthenticated, loading: authLoading, currentUser } = useAuth();
  const { lockNow, canLock } = useAppLock();
  const lockPlayback = useLockWallpaperPlayback();
  const lockWallpaperUrls = lockPlayback.urls;
  const { playback: homePlayback } = useHomeWallpaperPlayback();
  const t = useTranslation();
  // ✅ Récupérer la langue depuis useTranslation pour éviter le double appel de useLanguage
  // useTranslation utilise déjà useLanguage en interne
  const language = t.language || 'fr'; // Fallback vers 'fr' si non disponible
  const { backgroundImages, isLoading: homeImagesLoading } = useHomepageImages();
  const {
    displayQuote,
    currentQuote,
    loading: quoteLoading,
    tryAdvanceQuoteFromInteraction,
  } = useQuoteDisplay();
  /** Dernière citation affichée valide — évite un frame fallback / citation hors-sujet entre deux tours. */
  const lastStableQuoteRef = useRef(null);
  if (displayQuote?.lines?.length) {
    lastStableQuoteRef.current = displayQuote;
  }
  const quoteToRender =
    displayQuote?.lines?.length > 0
      ? displayQuote
      : !quoteLoading && lastStableQuoteRef.current?.lines?.length > 0
        ? lastStableQuoteRef.current
        : null;
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const currentImageIndexRef = useRef(0);
  const activeLayerRef = useRef(0);
  const homeOrderRef = useRef(homePlayback.order);
  const homeMediaKindsRef = useRef(homePlayback.mediaKinds || 'all');
  currentImageIndexRef.current = currentImageIndex;
  homeOrderRef.current = homePlayback.order;
  homeMediaKindsRef.current = homePlayback.mediaKinds || 'all';
  const homePickOpts = useMemo(
    () => ({ order: homePlayback.order, mediaKinds: homePlayback.mediaKinds || 'all' }),
    [homePlayback.order, homePlayback.mediaKinds]
  );
  const [userLocation, setUserLocation] = useState('');
  /** null = modèle stock (accueil actuel) — aucune personnalisation appliquée. */
  const [homeLayout, setHomeLayout] = useState(() => getAppliedHomeLayout());

  useEffect(() => subscribeHomeAppearance((store) => setHomeLayout(store.active)), []);

  const homeAccent = resolveHomeAccentHex(homeLayout);
  const showRobot = !homeLayout || homeLayout.showRobot !== false;
  const showKeywords = !homeLayout || homeLayout.showKeywords !== false;
  const showLocation = !homeLayout || homeLayout.showLocation !== false;
  const showLanguage = !homeLayout || homeLayout.showLanguage !== false;

  const widgetsByZone = {
    bottomLeft: homeLayout ? listHomeWidgetsInZone(homeLayout, 'bottomLeft') : [],
    bottomRight: homeLayout ? listHomeWidgetsInZone(homeLayout, 'bottomRight') : []
  };

  // ✅ Load swipe navigation settings from localStorage
  const [swipeSettings, setSwipeSettings] = useState(() => getSettings());
  
  // ✅ Listen for settings changes from SettingsTab
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'swipeNavigationSettings') {
        setSwipeSettings(getSettings());
      }
    };
    
    // Listen for storage events (changes from other tabs/windows)
    window.addEventListener('storage', handleStorageChange);
    
    // Listen for custom event (changes from same tab)
    const handleSettingsUpdate = () => {
      setSwipeSettings(getSettings());
    };
    window.addEventListener('swipeSettingsUpdated', handleSettingsUpdate);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('swipeSettingsUpdated', handleSettingsUpdate);
    };
  }, []);
  
  // ✅ Swipe navigation configuration with settings from localStorage
  const { swipeState, swipeProgress, isSwipeValid } = useSwipeNavigation({
    threshold: swipeSettings.threshold,
    velocityThreshold: swipeSettings.velocityThreshold,
    enabled: swipeSettings.enabled,
    onSwipeDown: () => {
      setActiveTab('dashboard');
    }
  });
  
  // Initialiser userLocation avec la traduction
  useEffect(() => {
    setUserLocation(t('home.location.loading'));
  }, [t]);
  
  // ✅ Phase 7: Double buffering pour transitions ultra-fluides (image + vidéo)
  const [activeLayer, setActiveLayer] = useState(0); // 0 ou 1
  const [layer0Src, setLayer0Src] = useState(null);
  const [layer1Src, setLayer1Src] = useState(null);
  const [layer0Kind, setLayer0Kind] = useState('image');
  const [layer1Kind, setLayer1Kind] = useState('image');
  const [layer0Loop, setLayer0Loop] = useState(false);
  const [layer1Loop, setLayer1Loop] = useState(false);
  const [layer0AllowSound, setLayer0AllowSound] = useState(false);
  const [layer1AllowSound, setLayer1AllowSound] = useState(false);
  const [layer0Opacity, setLayer0Opacity] = useState(1);
  const [layer1Opacity, setLayer1Opacity] = useState(0);
  const [layer0Loaded, setLayer0Loaded] = useState(false);
  const [layer1Loaded, setLayer1Loaded] = useState(false);
  /** Resolvers en attente du vrai calque (frame peinte) — pas d’un probe jetable. */
  const layerReadyWaitersRef = useRef({ 0: null, 1: null });
  /** Son global session : vidéos démarrent muettes (autoplay navigateur), bouton pour réactiver. */
  const [sessionMuted, setSessionMuted] = useState(true);

  const waitForLayerReady = useCallback((layerIndex, timeoutMs = 2400) => {
    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (layerReadyWaitersRef.current[layerIndex] === finish) {
          layerReadyWaitersRef.current[layerIndex] = null;
        }
        resolve();
      };
      layerReadyWaitersRef.current[layerIndex] = finish;
      window.setTimeout(finish, timeoutMs);
    });
  }, []);

  const notifyLayerReady = useCallback((layerIndex) => {
    const waiter = layerReadyWaitersRef.current[layerIndex];
    if (typeof waiter === 'function') waiter();
  }, []);
  
  // ✅ Chargement initial : État pour savoir si l'image initiale est chargée
  const [isInitialImageLoaded, setIsInitialImageLoaded] = useState(false);
  const [splineReady, setSplineReady] = useState(false);
  // R023 A4 (expérimental) : après unlock Atmosphere canonique, ne pas rejouer le Welcome Gate.
  // Handoff = contexte de navigation seulement (jamais une autorisation) ; consommé une fois / chargement.
  const [introPlaybackDone, setIntroPlaybackDone] = useState(() => consumeAtmosphereHandoffOnce());
  const onUnlockHomeWelcome = useCallback(() => {
    setIntroPlaybackDone(true);
    window.dispatchEvent(new CustomEvent('momentum:home-unlocked'));
    if (canLock) lockNow();
  }, [canLock, lockNow]);
  const initialImageLoadedRef = useRef(false); // Ref pour suivre si l'image initiale a été marquée comme chargée
  
  const imagePreloadedRef = useRef(new Set()); // Images déjà préchargées
  const loadingImageRef = useRef(null); // Référence image en cours de chargement
  const homeQuoteMainRef = useRef(null);

  // ✅ FIX: Géolocalisation uniquement après interaction utilisateur (conformité navigateur)
  const requestUserLocation = () => {
    if (!navigator.geolocation) {
      setUserLocation(t('home.location.notSupported'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        // Utiliser une API de géocodage inverse pour obtenir le nom de la ville
        const lang = language === 'en' ? 'en' : 'fr';
        fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=${lang}`)
          .then(response => response.json())
          .then(data => {
            if (data.city && data.countryName) {
              // Supprimer les préfixes comme "la", "le", "les", "the" du nom du pays
              const cleanCountryName = data.countryName.replace(/^(la|le|les|the|du|de|des|d'|l')\s+/i, '');
              setUserLocation(`${data.city}, ${cleanCountryName}`);
            } else {
              setUserLocation(`${latitude.toFixed(2)}, ${longitude.toFixed(2)}`);
            }
          })
          .catch(() => {
            setUserLocation(`${latitude.toFixed(2)}, ${longitude.toFixed(2)}`);
          });
      },
      () => {
        setUserLocation(t('home.location.notAvailable'));
      }
    );
  };

  // ✅ FIX: Demander géolocalisation seulement après premier clic utilisateur
  useEffect(() => {
    // Ne pas demander automatiquement - attendre interaction utilisateur
    // setUserLocation sera mis à jour après le premier clic
    const handleFirstInteraction = () => {
      requestUserLocation();
      // Retirer listeners après premier appel
      document.removeEventListener('click', handleFirstInteraction);
      document.removeEventListener('touchstart', handleFirstInteraction);
    };

    document.addEventListener('click', handleFirstInteraction, { once: true });
    document.addEventListener('touchstart', handleFirstInteraction, { once: true });

    return () => {
      document.removeEventListener('click', handleFirstInteraction);
      document.removeEventListener('touchstart', handleFirstInteraction);
    };
  }, []);

  // ✅ Phase 7: Charger une image / vidéo dans un layer spécifique
  // ✅ Chargement initial : Support pour marquer l'image initiale comme chargée
  const loadImageIntoLayer = async (imageData, layerIndex, useThumbnailFirst = true, isInitialLoad = false) => {
    if (!imageData) return null;
    
    try {
      const norm = normalizeHomepageImage(imageData, layerIndex);
      const isVideo = isHomepageVideo(norm);
      // Déterminer les données full
      const fullData = typeof imageData === 'object' && imageData.full
        ? imageData.full
        : imageData;
      
      // Déterminer le thumbnail (si disponible)
      const thumbnail = typeof imageData === 'object' && imageData.thumbnail
        ? imageData.thumbnail
        : null;

      const applyMediaMeta = (src, loaded) => {
        if (layerIndex === 0) {
          setLayer0Src(src);
          setLayer0Kind(isVideo ? 'video' : 'image');
          setLayer0Loop(Boolean(norm.loop));
          setLayer0AllowSound(Boolean(norm.allowSound));
          setLayer0Loaded(loaded);
        } else {
          setLayer1Src(src);
          setLayer1Kind(isVideo ? 'video' : 'image');
          setLayer1Loop(Boolean(norm.loop));
          setLayer1AllowSound(Boolean(norm.allowSound));
          setLayer1Loaded(loaded);
        }
      };

      if (isVideo) {
        // Injecter le src sur le vrai calque, puis attendre onReady (loadeddata
        // du <video> monté). Un probe jetable rechargeait 2× → fade sur noir.
        applyMediaMeta(fullData, false);
        await waitForLayerReady(layerIndex);
        applyMediaMeta(fullData, true);
        if (isInitialLoad && !initialImageLoadedRef.current) {
          initialImageLoadedRef.current = true;
          setIsInitialImageLoaded(true);
        }
        return fullData;
      }
      
      // Si thumbnail disponible et demandé, l'utiliser immédiatement
      if (useThumbnailFirst && thumbnail) {
        applyMediaMeta(thumbnail, false);
        if (isInitialLoad && layerIndex === 0 && !initialImageLoadedRef.current) {
          initialImageLoadedRef.current = true;
          setIsInitialImageLoaded(true);
        }
      } else if (!useThumbnailFirst || !thumbnail) {
        // Si pas de thumbnail, attendre le chargement complet
        // Mais pour le chargement initial, on peut marquer comme chargé dès que l'image commence à se charger
        if (isInitialLoad && layerIndex === 0 && !initialImageLoadedRef.current) {
          // Attendre un court instant pour que l'image commence à se charger
          setTimeout(() => {
            if (!initialImageLoadedRef.current) {
              initialImageLoadedRef.current = true;
              setIsInitialImageLoaded(true);
            }
          }, 100);
        }
      }
      
      // Précharger full en arrière-plan. Quelques essais : un refus bref du
      // serveur (redémarrage) ne doit pas laisser l’accueil sans image.
      const loadWithRetry = (url, attemptsLeft) =>
        new Promise((resolve) => {
          if (!url) {
            resolve(false);
            return;
          }
          const img = new Image();
          img.onload = () => resolve(true);
          img.onerror = () => {
            if (attemptsLeft <= 1) {
              resolve(false);
              return;
            }
            window.setTimeout(() => {
              loadWithRetry(url, attemptsLeft - 1).then(resolve);
            }, 700);
          };
          img.src = url;
        });

      return new Promise((resolve) => {
        loadWithRetry(fullData, 3).then((ok) => {
          if (!ok) {
            log.warn(`⚠️ Erreur chargement image full, utilisation thumbnail si disponible`);
            if (thumbnail) {
              applyMediaMeta(thumbnail, true);
              if (isInitialLoad && !initialImageLoadedRef.current) {
                initialImageLoadedRef.current = true;
                setIsInitialImageLoaded(true);
              }
            }
            resolve(thumbnail || fullData);
            return;
          }
          applyMediaMeta(fullData, true);
          if (isInitialLoad && !initialImageLoadedRef.current) {
            initialImageLoadedRef.current = true;
            setIsInitialImageLoaded(true);
          }
          log.debug(`✅ Image full chargée dans layer ${layerIndex}`);
          resolve(fullData);
        });
      });
    } catch (error) {
      log.error('❌ Erreur chargement image', error);
      // ✅ Chargement initial : En cas d'erreur, masquer quand même l'écran de chargement
      if (isInitialLoad && layerIndex === 0 && !initialImageLoadedRef.current) {
        initialImageLoadedRef.current = true;
        setIsInitialImageLoaded(true);
      }
      return null;
    }
  };

  // ✅ Phase 7: Fonction pour changer l'image avec double buffering
  // ✅ RANDOMISATION : Rotation aléatoire avec évitement répétition
  const changeBackgroundImage = async () => {
    const pickOpts = {
      order: homeOrderRef.current,
      mediaKinds: homeMediaKindsRef.current,
    };
    const visible = getVisibleHomepageImageIndices(backgroundImages, pickOpts);
    if (visible.length <= 1) return;

    const nextIndex = pickNextHomepageImageIndex(
      backgroundImages,
      currentImageIndexRef.current,
      pickOpts
    );
    if (nextIndex < 0) return;

    const nextImage = backgroundImages[nextIndex];
    
    if (!nextImage) return;
    
    // Déterminer le layer inactif — forcer opacity 0 avant chargement pour
    // que la transition CSS 0.8s parte toujours d’un état stable (image↔vidéo).
    const inactiveLayer = activeLayerRef.current === 0 ? 1 : 0;
    if (inactiveLayer === 0) setLayer0Opacity(0);
    else setLayer1Opacity(0);

    // Laisser un frame peindre l’opacity 0 avant d’injecter le média suivant.
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

    // Charger la nouvelle image/vidéo dans le layer inactif (thumbnail puis full / canplay)
    await loadImageIntoLayer(nextImage, inactiveLayer, true);

    // Un frame de plus : le navigateur a le src + première frame avant le fade-in.
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

    // Cross-fade : layer actif 1→0, inactif 0→1 (transition CSS du calque)
    if (activeLayerRef.current === 0) {
      setLayer1Opacity(1);
      setLayer0Opacity(0);
      setActiveLayer(1);
      activeLayerRef.current = 1;
    } else {
      setLayer0Opacity(1);
      setLayer1Opacity(0);
      setActiveLayer(0);
      activeLayerRef.current = 0;
    }

    setCurrentImageIndex(nextIndex);
    currentImageIndexRef.current = nextIndex;
  };

  // ✅ Phase 7: Charger image actuelle dans layer 0 (au montage et quand images changent)
  // ✅ Chargement initial : Détecter si c'est le premier chargement
  // ✅ RANDOMISATION : Index initial aléatoire
  const isFirstLoadRef = useRef(true);
  const initialIndexSetRef = useRef(false); // ✅ RANDOMISATION : Éviter de réinitialiser index plusieurs fois
  const lastMediaKindsRef = useRef(homePlayback.mediaKinds || 'all');
  
  useEffect(() => {
    const pickOpts = {
      order: homeOrderRef.current,
      mediaKinds: homeMediaKindsRef.current,
    };
    const kinds = homeMediaKindsRef.current;

    // Changement photos/vidéos/les deux → retirer et recharger le calque
    if (lastMediaKindsRef.current !== kinds) {
      lastMediaKindsRef.current = kinds;
      initialIndexSetRef.current = false;
      setLayer0Src(null);
      setLayer1Src(null);
      setLayer0Loaded(false);
      setLayer1Loaded(false);
    }

    if (!backgroundImages || backgroundImages.length === 0) {
      setLayer0Src(null);
      setLayer1Src(null);
      setLayer0Loaded(false);
      setLayer1Loaded(false);
      if (isFirstLoadRef.current) {
        initialImageLoadedRef.current = true;
        setIsInitialImageLoaded(true);
        isFirstLoadRef.current = false;
      }
      return;
    }

    const visible = getVisibleHomepageImageIndices(backgroundImages, pickOpts);
    if (visible.length === 0) {
      // Filtre actif sans média correspondant (ex. vidéos only sans vidéo en Accueil)
      setLayer0Src(null);
      setLayer1Src(null);
      setLayer0Loaded(false);
      setLayer1Loaded(false);
      if (isFirstLoadRef.current) {
        initialImageLoadedRef.current = true;
        setIsInitialImageLoaded(true);
        isFirstLoadRef.current = false;
      }
      return;
    }

    let displayIndex = currentImageIndex;
    if (!initialIndexSetRef.current) {
      const picked = pickInitialHomepageImageIndex(backgroundImages, pickOpts);
      displayIndex = picked >= 0 ? picked : visible[0];
      initialIndexSetRef.current = true;
      currentImageIndexRef.current = displayIndex;
      if (displayIndex !== currentImageIndex) {
        setCurrentImageIndex(displayIndex);
        return;
      }
    }

    const currentNorm = normalizeHomepageImage(backgroundImages[displayIndex], displayIndex);
    const excludedByKinds =
      (kinds === 'videos' && !isHomepageVideo(currentNorm)) ||
      (kinds === 'images' && isHomepageVideo(currentNorm));
    if (currentNorm?.hidden || excludedByKinds || !visible.includes(displayIndex)) {
      const nextVisible = pickNextHomepageImageIndex(backgroundImages, displayIndex, pickOpts);
      const fallback = nextVisible >= 0 ? nextVisible : visible[0];
      if (fallback != null && fallback !== displayIndex) {
        setCurrentImageIndex(fallback);
        currentImageIndexRef.current = fallback;
      }
      return;
    }

    const currentImage = backgroundImages[displayIndex];
    if (!currentImage) {
      if (isFirstLoadRef.current) {
        initialImageLoadedRef.current = true;
        setIsInitialImageLoaded(true);
        isFirstLoadRef.current = false;
      }
      return;
    }

    const wantSrc =
      typeof currentImage === 'object' && currentImage.full
        ? currentImage.full
        : currentImage;
    const wantKind = isHomepageVideo(currentNorm) ? 'video' : 'image';
    // Toujours (re)charger si le calque actif ne correspond pas au média éligible
    if (!layer0Src || layer0Src !== wantSrc || layer0Kind !== wantKind) {
      const isInitialLoad = isFirstLoadRef.current;
      loadImageIntoLayer(currentImage, 0, true, isInitialLoad);
      if (isInitialLoad) {
        isFirstLoadRef.current = false;
      }
    }
  }, [backgroundImages, currentImageIndex, homePickOpts, layer0Src, layer0Kind]);

  // ✅ Phase 7: Préchargement proactif des images (adapté pour rotation aléatoire)
  // ✅ RANDOMISATION : Précharger images aléatoires au lieu de séquentielles
  useEffect(() => {
    if (!introPlaybackDone) return undefined;
    const visible = getVisibleHomepageImageIndices(backgroundImages, {
      mediaKinds: homeMediaKindsRef.current,
    });
    if (!backgroundImages || visible.length <= 1) return undefined;

    const currentImage = backgroundImages[currentImageIndex];
    if (!currentImage) return;

    const preloadRandomImages = async () => {
      const indicesToPreload = new Set();
      const candidates = visible.filter((i) => i !== currentImageIndex);
      const maxPreload = Math.min(1, candidates.length);

      while (indicesToPreload.size < maxPreload && candidates.length > 0) {
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        indicesToPreload.add(pick);
      }
      
      for (const index of indicesToPreload) {
        const imageToPreload = backgroundImages[index];
        
        if (imageToPreload && !imagePreloadedRef.current.has(index)) {
          try {
            const fullData = typeof imageToPreload === 'object' && imageToPreload.full
              ? imageToPreload.full
              : imageToPreload;
            
            // Précharger dans cache navigateur
            const img = new Image();
            img.src = fullData;
            
            await new Promise((resolve) => {
              img.onload = () => {
                imagePreloadedRef.current.add(index);
                log.debug(`✅ Image ${index} préchargée dans cache navigateur (aléatoire)`);
                resolve();
              };
              img.onerror = () => resolve(); // Ignorer erreurs de préchargement
            });
          } catch (error) {
            // Ignorer erreurs de préchargement
          }
        }
      }
    };

    let idleId = 0;
    let timerId = 0;
    const kick = () => {
      preloadRandomImages();
    };
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(kick);
    } else {
      timerId = window.setTimeout(kick, 2000);
    }
    return () => {
      if (idleId && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (timerId) window.clearTimeout(timerId);
    };
  }, [currentImageIndex, backgroundImages, introPlaybackDone]);

  // Rotation automatique (vitesse réglable ; le clic n’arrête pas le minuteur)
  // Exception : une vidéo en boucle reste jusqu’au clic (pas de rotation auto).
  useEffect(() => {
    if (getVisibleHomepageImageIndices(backgroundImages, homePickOpts).length <= 1) {
      return undefined;
    }
    const interval = Number(homePlayback.rotationMs);
    if (!Number.isFinite(interval) || interval < 1000) return undefined;

    const current = normalizeHomepageImage(
      backgroundImages[currentImageIndex],
      currentImageIndex
    );
    if (isHomepageVideo(current) && current.loop) return undefined;

    const rotationInterval = setInterval(() => {
      changeBackgroundImage();
    }, interval);

    return () => clearInterval(rotationInterval);
  }, [backgroundImages, homePlayback.rotationMs, currentImageIndex, homePickOpts]);

  // Échelle pilotée par le nombre de lignes réelles (display) : une même phrase peut
  // faire 2 lignes en base (autosplit ~28 chars) tout en étant « longue » → l’ancien
  // « textLength ≤ 52 ⇒ géant » enflait l’occupation sans raison ; 3 lignes avaient un max trop bas à l’écran large.
  const adjustQuoteSize = useCallback(() => {
    const quoteElement = document.querySelector('.adaptive-quote-text');
    if (!quoteElement) return;

    const lineCount = quoteToRender?.lines?.length ?? 0;
    if (lineCount < 1) return;

    const textLength = (quoteToRender.lines || []).join(' ').trim().length;

    quoteElement.removeAttribute('data-long');
    quoteElement.removeAttribute('data-very-long');

    const veryDense = textLength > 132;
    /** Bloc fins → gras → fins : transitions de graisse créent trop d’air + dernières lignes rognées */
    const bf = quoteToRender.boldFrom ?? 2;
    const bt = quoteToRender.boldTo ?? bf;
    const sandwichBold =
      lineCount >= 4 && bf > 1 && bt < lineCount && bf <= bt;

    const cap = getQuoteFontCapRem(lineCount, sandwichBold);
    /** Un seul `clamp` avec plafond lié au viewport : pas de ResizeObserver ni boucle sur la font-size */
    const capped = (min, pref, ceilingRem) =>
      `clamp(${min}, ${pref}, min(${ceilingRem}rem, ${cap}rem))`;

    /* vmin : un peu lié à la hauteur de viewport pour ne pas garder tout petit sur grands écrans */

    if (textLength > 158) {
      quoteElement.setAttribute('data-very-long', 'true');
      quoteElement.style.fontSize = capped('0.88rem', '1.62vw + 0.36vmin', 1.62);
    } else if (lineCount >= 5 || textLength > 142 || veryDense) {
      quoteElement.setAttribute('data-very-long', 'true');
      quoteElement.style.fontSize = sandwichBold
        ? capped('0.8rem', '1.58vw + 0.32vmin', 1.46)
        : capped('0.92rem', '1.88vw + 0.38vmin', 1.78);
    } else if (textLength > 118) {
      quoteElement.setAttribute('data-long', 'true');
      quoteElement.style.fontSize = capped('1.12rem', '2.5vw + 0.52vmin', 2.35);
    } else if (lineCount >= 4 || textLength > 105) {
      quoteElement.setAttribute('data-long', 'true');
      quoteElement.style.fontSize = capped('1.32rem', '2.68vw + 0.72vmin', 2.92);
    } else if (lineCount >= 3 || textLength > 88) {
      quoteElement.setAttribute('data-long', 'true');
      quoteElement.style.fontSize = capped('1.52rem', '2.85vw + 0.95vmin', 3.45);
    } else if (lineCount === 2) {
      quoteElement.style.fontSize =
        textLength > 78
          ? capped('1.48rem', '3.6vw + 0.55vmin', 3.35)
          : capped('1.72rem', '4.1vw + 0.65vmin', 3.95);
    } else {
      /* 1 ligne : impact maximum */
      quoteElement.style.fontSize = capped('1.95rem', '4.8vw + 0.85vmin', 4.35);
    }

    /** Libère de la place verticale : plafond 5 lignes — padding généreux pour ombre / descendantes */
    if (lineCount >= 5) {
      /** Léger air au-dessus : évite l’effet « collée au haut » / premières lettres trop près du bord */
      quoteElement.style.paddingTop = 'max(6px, 0.08em)';
      quoteElement.style.paddingBottom = sandwichBold
        ? 'max(22px, 0.82em)'
        : 'max(20px, 0.78em)';
    } else if (lineCount >= 4) {
      quoteElement.style.paddingTop = 'max(4px, 0.06em)';
      quoteElement.style.paddingBottom = 'max(6px, 0.55rem)';
    } else {
      quoteElement.style.removeProperty('padding-top');
      quoteElement.style.removeProperty('padding-bottom');
    }
  }, [quoteToRender?.lines]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      adjustQuoteSize();
    }, 100);
    return () => window.clearTimeout(timer);
  }, [displayQuote, quoteLoading, quoteToRender, adjustQuoteSize]);

  /**
   * Repartir du haut à chaque citation ; le centrage vertical est géré par le conteneur interne
   * (`min-h` + `justify-center`), pas par scrollIntoView.
   */
  useEffect(() => {
    if (quoteLoading) return;
    const mainEl = homeQuoteMainRef.current;
    if (!mainEl) return;
    mainEl.scrollTop = 0;
  }, [currentQuote?.id, quoteLoading, quoteToRender?.lines]);

  /**
   * Citation en 5 lignes (hauteur max) : après `adjustQuoteSize`, si le bas du H1 dépasse encore
   * le scrollport (marges négatives / ombre / scrollHeight avec flex), on corrige par petits timeouts.
   */
  useEffect(() => {
    if (quoteLoading || !quoteToRender?.lines?.length) return;
    if (quoteToRender.lines.length !== 5) return;

    const mainEl = homeQuoteMainRef.current;
    if (!mainEl) return;

    const ensureBottomGap = () => {
      const q = mainEl.querySelector('.adaptive-quote-text');
      if (!q) return;
      const pad = 16;
      const mr = mainEl.getBoundingClientRect();
      const qr = q.getBoundingClientRect();
      if (qr.bottom > mr.bottom - pad) {
        mainEl.scrollTop += qr.bottom - (mr.bottom - pad);
      }
    };

    const t1 = window.setTimeout(ensureBottomGap, 140);
    const t2 = window.setTimeout(ensureBottomGap, 280);
    const t3 = window.setTimeout(ensureBottomGap, 420);
    let rafOuter = 0;
    let rafInner = 0;
    const t0 = window.setTimeout(() => {
      rafOuter = requestAnimationFrame(() => {
        rafInner = requestAnimationFrame(ensureBottomGap);
      });
    }, 0);
    return () => {
      window.clearTimeout(t0);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      if (rafOuter) cancelAnimationFrame(rafOuter);
      if (rafInner) cancelAnimationFrame(rafInner);
    };
  }, [currentQuote?.id, quoteLoading, quoteToRender]);

  // Une seule action par « cycle » : même throttle que les citations pour éviter
  // plusieurs fonds différents pour une même phrase (sensation de flash hors-sujet).
  const handleInteraction = () => {
    const quoteWillAdvance = tryAdvanceQuoteFromInteraction();
    if (homePlayback.advanceOnClick) {
      changeBackgroundImage();
      return;
    }
    if (quoteWillAdvance) {
      changeBackgroundImage();
    }
  };

  // Fonction pour naviguer vers un autre onglet avec transition
  const navigateToTab = (tabId) => {
    // Transition fluide sans opacité
    setTimeout(() => {
      setActiveTab(tabId);
    }, 200);
  };

  const homeWidgetCtxBase = {
    accent: homeAccent,
    metrics: homeLayout?.metrics,
    xpOptions: homeLayout?.xpOptions,
    t,
    isAuthenticated,
    onAboutCta: () => navigateToTab(isAuthenticated ? 'today' : 'auth')
  };

  // ✅ Masquer la scrollbar sur la page d'accueil
  useEffect(() => {
    // Ajouter une classe au body pour masquer la scrollbar
    document.body.style.overflow = 'hidden';
    
    return () => {
      // Restaurer le scroll au démontage
      document.body.style.overflow = '';
    };
  }, []);

  // ✅ Keyboard navigation support - Press 'D' to navigate to Dashboard
  useEffect(() => {
    const handleKeyPress = (event) => {
      // Check if 'D' key is pressed (case-insensitive)
      if (event.key === 'd' || event.key === 'D') {
        // Prevent default behavior
        event.preventDefault();
        // Navigate to Dashboard
        setActiveTab('dashboard');
      }
    };

    // Add event listener
    window.addEventListener('keydown', handleKeyPress);

    // Cleanup on unmount
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [setActiveTab]);

  // ✅ Mouse wheel navigation support - Désactivé, géré par HomePageScrollTransition
  // La navigation par scroll est maintenant gérée par le composant HomePageScrollTransition
  // qui offre une transition fluide et animée entre HomePage et Dashboard

  // ✅ Chargement initial : Déterminer si on doit afficher l'écran de chargement
  // Ne s'affiche que si on est vraiment sur home ET que le chargement est en cours
  const shouldShowLoading = activeTab === 'home' && !introPlaybackDone;
  const { steps: welcomeStepSignals } = useWelcomeGateSignals({
    homeImages: backgroundImages,
    homeImagesLoading,
    chosenHomeImageReady: isInitialImageLoaded,
    splineReady
  });

  // ✅ Screen reader announcement state
  const [screenReaderAnnouncement, setScreenReaderAnnouncement] = useState('');

  // ✅ N'afficher la scène Spline que sur les écrans larges (évite les warnings WebGL taille 0)
  const [isLargeScreen, setIsLargeScreen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const apply = () => {
      const large = mq.matches;
      setIsLargeScreen(large);
      if (!large) setSplineReady(true);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  useEffect(() => {
    if (!showRobot) {
      setSplineReady(true);
      return undefined;
    }
    if (!isLargeScreen || splineReady) return undefined;
    const timer = window.setTimeout(() => setSplineReady(true), 25000);
    return () => window.clearTimeout(timer);
  }, [isLargeScreen, showRobot, splineReady]);

  // ✅ Announce navigation to screen readers when swipe is detected
  useEffect(() => {
    if (swipeState.isSwipping && swipeState.direction === 'down') {
      if (isSwipeValid) {
        setScreenReaderAnnouncement('Swipe threshold reached. Release to navigate to Dashboard.');
      } else {
        setScreenReaderAnnouncement(`Swipe in progress. ${Math.round(swipeProgress * 100)}% complete.`);
      }
    } else {
      setScreenReaderAnnouncement('');
    }
  }, [swipeState.isSwipping, swipeState.direction, isSwipeValid, swipeProgress]);

  return (
    <div 
      className="relative h-screen overflow-hidden bg-gradient-to-br from-slate-900/20 via-slate-800/10 to-slate-900/20 flex flex-col"
      onClick={handleInteraction}
      style={{ minHeight: '100vh', maxHeight: '100vh' }}
      role="main"
      aria-label="Home page"
    >
      {/* ✅ Screen reader announcements - aria-live region */}
      <div 
        role="status" 
        aria-live="polite" 
        aria-atomic="true"
        className="sr-only"
      >
        {screenReaderAnnouncement}
      </div>

      {/* ✅ Screen reader instructions - visible alternative text */}
      <div className="sr-only">
        <h1>Momentum - Home Page</h1>
        <p>
          Welcome to Momentum. You can navigate to the Dashboard by swiping down on this page, 
          scrolling down with your mouse wheel, or by pressing the 'D' key on your keyboard. 
          Alternatively, use the navigation buttons at the top of the page to access different 
          sections of the application.
        </p>
      </div>

      {/* ✅ Navigation Header - Logo et boutons de navigation */}
      {!shouldShowLoading && <NavigationHeader />}

      {/* ✅ Chargement initial : Écran de chargement élégant et professionnel */}
      {/* Ne s'affiche que lors du premier chargement de l'app, pas lors de la navigation */}
      {shouldShowLoading && isAtmosphereWelcomeSelected(currentUser?.id) ? (
        <AtmosphereProductionWelcome
          onComplete={onUnlockHomeWelcome}
          historicalProps={{
            onUnlock: onUnlockHomeWelcome,
            title: t('home.loading.title'),
            subtitle: t('home.loading.subtitle'),
            unlockLabel: t('home.loading.unlock'),
            unlockHint: t('home.loading.unlockHint'),
            syncMessage: t('home.loading.sync'),
            stepSignals: welcomeStepSignals,
            lockBackgroundDataUrls: lockWallpaperUrls,
            lockWallpaperRotationMs: lockPlayback.rotationMs,
            lockWallpaperAdvanceOnClick: lockPlayback.advanceOnClick,
            lockWallpaperOrder: lockPlayback.order,
            lockWallpaperWeights: lockPlayback.weights
          }}
        />
      ) : shouldShowLoading ? (
        <MomentumWelcomeGate
          onUnlock={onUnlockHomeWelcome}
          title={t('home.loading.title')}
          subtitle={t('home.loading.subtitle')}
          unlockLabel={t('home.loading.unlock')}
          unlockHint={t('home.loading.unlockHint')}
          syncMessage={t('home.loading.sync')}
          stepSignals={welcomeStepSignals}
          lockBackgroundDataUrls={lockWallpaperUrls}
          lockWallpaperRotationMs={lockPlayback.rotationMs}
          lockWallpaperAdvanceOnClick={lockPlayback.advanceOnClick}
          lockWallpaperOrder={lockPlayback.order}
          lockWallpaperWeights={lockPlayback.weights}
        />
      ) : null}

      {/* ✅ Phase 7: Double buffering image/vidéo — masqué pendant l’intro. */}
      {!shouldShowLoading && backgroundImages.length > 0 && layer0Src && (
        <HomeWelcomeMediaLayer
          media={{
            kind: layer0Kind,
            src: layer0Src,
            loop: layer0Loop,
            allowSound: layer0AllowSound,
          }}
          opacity={layer0Opacity}
          zIndex={activeLayer === 0 ? 1 : 0}
          active={activeLayer === 0 && introPlaybackDone}
          sessionMuted={sessionMuted}
          onReady={() => notifyLayerReady(0)}
          onVideoEnded={() => {
            if (activeLayer === 0) changeBackgroundImage();
          }}
        />
      )}

      {!shouldShowLoading &&
        !layer0Src &&
        (homePlayback.mediaKinds === 'videos' || homePlayback.mediaKinds === 'images') && (
          <div className="pointer-events-none absolute inset-0 z-[2] flex items-end justify-center pb-28 md:pb-36">
            <p className="rounded-full border border-white/10 bg-black/50 px-4 py-2 text-center text-xs text-white/70 backdrop-blur-md">
              {homePlayback.mediaKinds === 'videos'
                ? 'Aucune vidéo sur l’accueil — ajoute-en dans Apparence → Vidéos d’accueil.'
                : 'Aucune photo sur l’accueil — ajoute-en dans Apparence.'}
            </p>
          </div>
        )}

      {!shouldShowLoading && backgroundImages.length > 0 && layer1Src && (
        <HomeWelcomeMediaLayer
          media={{
            kind: layer1Kind,
            src: layer1Src,
            loop: layer1Loop,
            allowSound: layer1AllowSound,
          }}
          opacity={layer1Opacity}
          zIndex={activeLayer === 1 ? 1 : 0}
          active={activeLayer === 1 && introPlaybackDone}
          sessionMuted={sessionMuted}
          onReady={() => notifyLayerReady(1)}
          onVideoEnded={() => {
            if (activeLayer === 1) changeBackgroundImage();
          }}
        />
      )}

      {!shouldShowLoading &&
        ((activeLayer === 0 && layer0Kind === 'video' && layer0AllowSound) ||
          (activeLayer === 1 && layer1Kind === 'video' && layer1AllowSound)) && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setSessionMuted((value) => !value);
            }}
            className="absolute bottom-6 right-6 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white/90 backdrop-blur-md transition hover:bg-black/70"
            aria-label={sessionMuted ? 'Activer le son' : 'Couper le son'}
            title={sessionMuted ? 'Activer le son' : 'Couper le son'}
          >
            {sessionMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        )}

      {activeTab === 'home' && isLargeScreen && showRobot && (
        <div
          className="fixed bottom-0 right-[8rem] xl:right-[16rem] w-72 h-72 xl:w-96 xl:h-96 z-50 pointer-events-none"
          aria-hidden={shouldShowLoading}
        >
          <SplineScene
            scene="https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode"
            className={`h-full w-full ${shouldShowLoading ? 'pointer-events-none' : 'pointer-events-auto'}`}
            onLoad={() => setSplineReady(true)}
          />
        </div>
      )}

      {/* ✅ Chargement initial : Masquer le contenu principal pendant le chargement */}
      {!shouldShowLoading && (
        <>
      {/* ✅ Swipe Indicator - Visual feedback for swipe gestures */}
      <SwipeIndicator 
        progress={swipeProgress}
        isValid={isSwipeValid}
        visible={swipeState.isSwipping && swipeState.direction === 'down'}
      />

      <div className="relative z-10 flex min-h-0 min-w-0 flex-1 flex-col gap-5 md:gap-6">
      {/* Zone citation ; le CTA est dans « À propos ». */}
      {(() => {
        const lc = quoteToRender?.lines?.length ?? 0;
        /** Phrase en 5 lignes (plafond accueil) : coussin bas pour le scroll / ombre */
        const isFiveLines = !quoteLoading && lc === 5;
        const liftTallQuote = !quoteLoading && lc >= 5;
        const tallScrollableQuote = liftTallQuote;
        const mainPt = liftTallQuote
          ? 'pt-[max(0.12rem,calc(env(safe-area-inset-top,0px)+0.2rem))] sm:pt-[max(0.2rem,calc(env(safe-area-inset-top,0px)+0.3rem))]'
          : 'pt-[max(0rem,calc(env(safe-area-inset-top,0px)+0.2rem))] sm:pt-1 md:pt-2';
        const mainPb = isFiveLines
          ? 'pb-[max(3.15rem,min(13vh,6.75rem))] scroll-pb-[max(2.6rem,min(20vh,6.75rem))] md:pb-[max(3.5rem,min(14vh,7.5rem))]'
          : 'pb-[max(1.5rem,7vh)] scroll-pb-[max(1.35rem,min(14vh,4rem))] md:pb-[max(1.85rem,min(11vh,4.5rem))]';
        const mainScrollChrome = tallScrollableQuote
          ? '[scrollbar-width:thin] [-ms-overflow-style:auto] [scrollbar-color:rgba(255,255,255,0.45)_rgba(0,0,0,0.15)]'
          : '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden';
        return (
      <main
        ref={homeQuoteMainRef}
        className={`relative z-[1] flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain px-4 ${mainPb} ${mainPt} md:px-8 ${mainScrollChrome}`}
      >
        {/*
          Centrage uniquement si la citation est plus courte que la zone : deux flex-1 (min-h-0) absorbent
          l’espace libre. `justify-center` sur un bloc min-h=max(100%, max-content) centrait le h1 dans
          TOUTE la hauteur du texte : quand ça dépassait le <main>, scrollTop=0 montrait le « haut » du bloc
          (vide) et coupait les dernières lignes — donnant l’impression qu’un module du bas rognait le texte.
        */}
        <div className="max-w-2xl flex w-full shrink-0 min-w-0 flex-col isolate box-border overflow-visible pb-[max(0.5rem,0.35cm)] pt-0 min-h-[max(100%,max-content)]">
          <div className="min-h-0 flex-1 shrink" aria-hidden="true" />
          {/* Citations dynamiques — zone étendue verticalement pour ne pas rogner les glyphes */}
          <h1
            className="adaptive-quote-text font-light mb-0"
            style={{
              textShadow: '2px 2px 4px rgba(0,0,0,0.8)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-start',
              gap: 0,
              lineHeight: 1.32,
            }}
          >
            {quoteLoading ? (
              <>
                <span className="text-white opacity-50">Chargement...</span>
              </>
            ) : quoteToRender && quoteToRender.lines && quoteToRender.lines.length > 0 ? (
              (() => {
                const linesArr = quoteToRender.lines;
                const lc = linesArr.length;
                const bf0 = quoteToRender.boldFrom ?? 2;
                const bt0 = quoteToRender.boldTo ?? bf0;
                const lineBold = (i) => {
                  const ob = i + 1;
                  return ob >= bf0 && ob <= bt0;
                };
                const sandwichBold =
                  lc >= 4 && bf0 > 1 && bt0 < lc && bf0 <= bt0;
                const tightStack = lc >= 5 || sandwichBold;
                const ultraTight = lc >= 5 || sandwichBold;
                return (
                  <div
                    key={currentQuote?.id ?? linesArr.join('|')}
                    className={`flex animate-quote-fade-in flex-col [animation-duration:0.45s] ${
                      ultraTight ? '[row-gap:0.05em]' : tightStack ? '[row-gap:0.1em]' : '[row-gap:0.2em]'
                    }`}
                  >
                    {linesArr.map((line, index) => {
                      const isBold = lineBold(index);
                      const weightFlip =
                        index > 0 && isBold !== lineBold(index - 1);
                      return (
                        <span
                          key={index}
                          className="block overflow-visible py-0 text-white"
                          style={{
                            fontWeight: isBold ? 560 : 330,
                            lineHeight: ultraTight ? 1.16 : sandwichBold ? 1.18 : tightStack ? 1.22 : 1.28,
                            letterSpacing: ultraTight || sandwichBold ? '-0.01em' : undefined,
                            paddingTop:
                              index === 0
                                ? ultraTight || sandwichBold
                                  ? '0.1em'
                                  : tightStack
                                    ? '0.085em'
                                    : '0.06em'
                                : undefined,
                            marginTop:
                              weightFlip === true
                                ? ultraTight
                                  ? lc >= 5
                                    ? '-0.04em'
                                    : '-0.12em'
                                  : sandwichBold
                                    ? lc >= 5
                                      ? '-0.04em'
                                      : '-0.11em'
                                    : tightStack
                                      ? lc >= 5
                                        ? '-0.03em'
                                        : '-0.078em'
                                      : '-0.045em'
                                : undefined,
                            paddingBottom:
                              index === linesArr.length - 1
                                ? lc === 5 && sandwichBold
                                  ? '0.16em'
                                  : ultraTight || sandwichBold
                                    ? '0.12em'
                                    : tightStack
                                      ? '0.1em'
                                      : '0.08em'
                                : undefined,
                          }}
                        >
                          {line}
                        </span>
                      );
                    })}
                  </div>
                );
              })()
            ) : (
              <>
                <span className="text-white">{t('home.title.line1')}</span>
                <span className="text-white font-bold">{t('home.title.line2')}</span>
                <span className="text-white">{t('home.title.line3')}</span>
              </>
            )}
          </h1>

          <div className="min-h-0 flex-1 shrink" aria-hidden="true" />
        </div>
      </main>
        );
      })()}

      {/* Footer : z-0 pour rester sous la zone citation (main z-[1]) si jamais le layout déborde d’un px. */}
      {!homeLayout ? (
      <footer className="relative z-0 grid shrink-0 grid-cols-[minmax(0,1fr)_auto] md:flex md:flex-row md:justify-between md:items-end items-end gap-3 md:gap-8 px-4 pb-6 pt-0 md:px-8 md:pb-12 flex-shrink-0" style={{ minHeight: 'fit-content' }}>
        {/* Section À propos améliorée */}
        <div className="self-start flex min-h-0 w-full md:max-w-2xl flex-col bg-black/10 backdrop-blur-3xl rounded-2xl border border-white/5 px-4 py-3 shadow-2xl max-h-[40vh] overflow-auto md:max-h-none md:overflow-visible md:rounded-3xl md:px-6 md:py-4">
          <div className="flex items-center mb-3 md:mb-3.5">
            <h3 className="text-white font-bold text-sm tracking-wider mr-4" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}>{t('home.about.title')}</h3>
            <div className="flex-1 h-px bg-gradient-to-r from-white/20 via-white/40 to-transparent"></div>
          </div>
          <div className="flex flex-col gap-3">
            <p className="text-white text-sm md:text-sm font-medium leading-snug md:leading-relaxed" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.7)' }}>
              {t('home.about.description')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs md:text-xs">
              <div>
                <h4 className="font-semibold text-white mb-1.5" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}>{t('home.about.features.title')}</h4>
                <ul className="space-y-1 text-white/90" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.6)' }}>
                  <li>{t('home.about.features.items.bodyTracking')}</li>
                  <li>{t('home.about.features.items.programs')}</li>
                  <li>{t('home.about.features.items.predictions')}</li>
                  <li>{t('home.about.features.items.analyses')}</li>
                  <li>{t('home.about.features.items.code')}</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-1.5" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}>{t('home.about.data.title')}</h4>
                <ul className="space-y-1 text-white/90" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.6)' }}>
                  <li>{t('home.about.data.items.photos')}</li>
                  <li>{t('home.about.data.items.metrics')}</li>
                  <li>{t('home.about.data.items.history')}</li>
                  <li>{t('home.about.data.items.statistics')}</li>
                </ul>
              </div>
            </div>
            <div className="flex justify-center border-t border-white/10 pt-2 sm:justify-start" data-swipe-ignore>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigateToTab(isAuthenticated ? 'today' : 'auth');
                }}
                className="bg-white/8 backdrop-blur-xl border border-white/12 text-white px-3 py-1.5 md:px-4 md:py-2 rounded-lg text-[11px] md:text-xs font-medium transition-all duration-300 hover:bg-white/18 hover:border-white/25 hover:shadow-lg hover:shadow-white/10 max-w-full text-center leading-snug"
                style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.65)' }}
                aria-label={isAuthenticated ? 'Navigate to Today section' : 'Get started with Momentum'}
              >
                {isAuthenticated ? 'Accéder à l’onglet Aujourd’hui' : t('home.cta')}
              </button>
            </div>
          </div>
        </div>

        {/* Mots-clés simplifiés - Collés tout à droite */}
        <div className="w-auto text-right flex flex-col items-end md:items-end flex-shrink-0" style={{ minHeight: 'fit-content' }}>
          <div className="text-white text-xs md:text-base font-semibold space-y-0.5 md:space-y-2" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.7)' }}>
            <div>{t('home.keywords.fitness')}</div>
            <div>{t('home.keywords.performance')}</div>
            <div>{t('home.keywords.progress')}</div>
            <div>{t('home.keywords.intelligence')}</div>
            <div>{t('home.keywords.startTransformation')}</div>
            <div>{userLocation}</div>
          </div>
          
          {/* Sélecteur de langue en dessous de Localisation - Dimensions fixes pour éviter les décalages */}
          <div className="mt-3 md:mt-2 w-[44px] h-[44px] flex items-center justify-end flex-shrink-0" data-swipe-ignore>
            <LanguageSelector variant="compact" />
          </div>
        </div>
      </footer>
      ) : (
        <footer
          className="relative z-0 grid shrink-0 grid-cols-1 items-end gap-4 px-4 pb-6 pt-0 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.9fr)] md:gap-8 md:px-8 md:pb-12"
          style={{ minHeight: 'fit-content', ['--home-ac']: homeAccent }}
        >
          <div className="flex w-full min-h-0 max-h-[42vh] flex-col gap-2 overflow-auto self-start md:max-h-none md:overflow-visible">
            {widgetsByZone.bottomLeft.map(({ def, variant }) =>
              renderHomeWidget(def, variant, { ...homeWidgetCtxBase, zone: 'bottomLeft' })
            )}
          </div>
          <div
            className="flex w-full flex-shrink-0 flex-col items-end gap-2 text-right"
            style={{ minHeight: 'fit-content' }}
          >
            {widgetsByZone.bottomRight.map(({ def, variant }) =>
              renderHomeWidget(def, variant, { ...homeWidgetCtxBase, zone: 'bottomRight' })
            )}
            {(showKeywords || showLocation) && (
              <div
                className="space-y-0.5 text-xs font-semibold text-white md:space-y-2 md:text-base"
                style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.7)' }}
              >
                {showKeywords ? (
                  <>
                    <div>{t('home.keywords.fitness')}</div>
                    <div>{t('home.keywords.performance')}</div>
                    <div>{t('home.keywords.progress')}</div>
                    <div>{t('home.keywords.intelligence')}</div>
                    <div>{t('home.keywords.startTransformation')}</div>
                  </>
                ) : null}
                {showLocation ? <div>{userLocation}</div> : null}
              </div>
            )}
            {showLanguage ? (
              <div
                className="mt-1 flex h-[44px] w-[44px] flex-shrink-0 items-center justify-end md:mt-2"
                data-swipe-ignore
              >
                <LanguageSelector variant="compact" />
              </div>
            ) : null}
          </div>
        </footer>
      )}
      </div>
      </>
      )}

    </div>
  );
};

export default HomePage;
