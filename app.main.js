import { pwaInstallManager } from './lib/pwa-install-manager.js?v=regression-textures-20261103';
import {renderMusicControls} from './lib/music-player.mjs';
import {mountReadingPopupPosition} from './lib/reading-popup-position.mjs';
import {filmTranscript} from './lib/carbon-film.mjs';
import {serializeSubtitles,transcriptText,translateSubtitleCues} from './lib/carbon-video-subtitles.mjs';
import { carbonNarration, carbonQueue } from './data/carbon-history-narration.mjs?v=20261201';
import { saveUserMedia, listUserMedia } from './lib/user-media-store.mjs';
import {loadTopicFolderSubtitles,saveTopicTranscription,savedTopicTranscript} from './lib/topic-subtitles.mjs';
import {transcribeSpeech} from './lib/media-transcription.mjs?v=restricted-cleanup-20261213';
import { CARBON_HISTORY_INTRO } from './data/carbon-history-intro.mjs?v=chronos-v001';
import { parseTopicLink, publicTopic, chooseTopicMode } from './lib/topic-router.mjs?v=carbon-approved-247-20261211';
import { WEATHER_ACADEMY_TOPICS, weatherInsightTranslation } from './data/weather-academy-topics.mjs?v=featured-20261130';
import { buildRegionalWindWatchTopics } from './lib/regional-wind-watch.mjs?v=regional-wind-20261022';
import { fetchEuropeStormTopics } from './lib/europe-storm-topics.mjs?v=europe-wind-watch-20261022';
import { ATLANTIC_STORM_TOPICS } from './data/atlantic-storm-topics.mjs?v=atlantic-20261127';
import { LIMIT_WEEKLY_TOPICS } from './data/limit-weekly-topics.mjs?v=archive-link-20261127';
import { UN_COMMUN_ACCORD_TOPICS } from './data/un-commun-accord-topics.mjs?v=library-20261130';
import { EL_NINO_TOPICS } from './data/el-nino-topic.mjs?v=topic-proxy-bridge-20261013';
import { PLANETARY_BOUNDARIES_TOPICS } from './data/planetary-boundaries-topic.mjs?v=planetary-20261103';
import { BIODIVERSITY_TOPICS } from './data/biodiversity-topics.mjs?v=biodiversity-20261021';
import { RegionalLocationManager } from './lib/regional-location.mjs';
import { LocalWorkspace } from './lib/local-workspace.mjs';
import { GitHubAuth } from './lib/github-auth.mjs';
import { CYCLONE_LAYER_ID, fetchLiveCyclones, buildCycloneTopics, validateCycloneSnapshot } from './lib/tropical-cyclones.mjs?v=cyclones-20261013';
import { TopicStoryMedia } from './lib/topic-story-media.mjs?v=story-media-20261013';
import { GlobeRenderer } from './lib/globe.js?v=regression-textures-20261103';
import {PlanetaryBoundariesOverlay} from './lib/planetary-boundaries-overlay.mjs';
import { AppAccess } from './lib/capabilities.js?v=local-admin-20261016';
import { LAYERS } from './data/layers.js?v=weather-academy-featured-20261130';
import { METEO_CLOUD_LAYER_ID, METEO_REALTIME_LAYER_ID, fetchMeteoAtPoint, fetchRealtimeMeteoSnapshot } from './lib/meteo-realtime.js?v=weather-terrain-20261015';
import { CLIMATE_LAYER_ID, fetchClimateIndicatorSnapshot } from './lib/climate-indicators.js?v=noaa-auto-20261127';
import { REGIONAL_AMBASSADOR_TOPICS } from './data/regional-ambassador-topics.js?v=local-colour-picker-20261012';
import { MOCK_POINTS, TIPPING_BOUNDARIES } from './data/points.js?v=local-colour-picker-20261012';
import { FEVER_TOPICS } from './data/fever-topics.js?v=fever-land-cover-20261008-3';
import { TIPPING_POINT_TOPICS } from './data/points.js?v=local-colour-picker-20261012';
import { SPACE_TOPICS } from './data/space-topics.js?v=planetary-defenders-embed-20261127';
import { CARBON_HISTORY_TOPICS, CARBON_HISTORY_TOPIC_ALIASES } from './data/carbon-history-topics.js?v=carbon-approved-247-20261211';
import { fetchGoodInitiativesSnapshot } from './lib/good-initiatives.js?v=topic-earth-good-initiatives-watch-20260601';
import { COUNTRY_METADATA, getCountryFromCoordinates } from './data/countries.js';
import { TopBar } from './components/TopBar.js?v=firefox-webgl-fallback-20261022';
import { RegionalMap } from './components/RegionalMap.js?v=weather-academy-featured-20261130';
import { LayerPanel } from './components/LayerPanel.js?v=carbon-controls-20261201';
import { DetailPanel } from './components/DetailPanel.js?v=voice-20261227';
import { LocalStorage } from './lib/storage.js?v=reading-save-20261004';
import { Settings } from './lib/settings.js?v=local-colour-picker-20261012';
import { LanguageManager } from './lib/language.js?v=topic-earth-meteo-draft-20260531';
import { ReadTranslationService } from './lib/read-translation.js?v=translation-20261004';
import { TopicTranslations, plainTopicText, topicSourceRevision } from './lib/topic-translations.mjs?v=reading-save-20261004';
import { TTSManager } from './lib/tts.js?v=voice-20261227';
import { TutorialGuide } from './lib/tutorial-guide.js?v=topic-earth-meteo-draft-20260531';
import { FeverDebugAdapter, TippingTopicDraftState } from './lib/fever-debug.js';
import { FeverDebugBar } from './components/FeverDebugBar.js?v=topic-earth-warning-panel-collapse-20260430';
import { installAiApiBridge } from './lib/ai-api-bridge.js?v=topic-proxy-bridge-20261013';

const TOPIC_EARTH_FAVICON_URL = './assets/logo/local/favicon.svg';
const TOPIC_EARTH_FAVICON_FALLBACK_URL = './assets/logo/local/favicon.svg';
const DEFAULT_BROWSER_TITLE = 'topic.earth | Global Intelligence Dashboard';
const BROWSER_MODE_TITLES = {
  main: 'topic.earth | World',
  regional: 'topic.earth | Regional',
  space: 'topic.earth | Space',
  fever: 'topic.earth | Fever Monitor'
};
const LOGO_MODE_CLASSES = ['topic-mode-main', 'topic-mode-regional', 'topic-mode-space', 'topic-mode-fever'];
const REGIONAL_MOBILITY_LAYER_IDS = ['bike-ways', 'ev-charging', 'hydrogen-charging'];
const REGIONAL_CHARGING_LAYER_IDS = ['ev-charging', 'hydrogen-charging'];
const TIPPING_BOUNDARY_COLORS = {
  climate_change: ['#ff5f57', '#ffb020', '#ff2d55'],
  novel_entities: ['#ff5eea', '#b777ff', '#00d4ff'],
  stratospheric_ozone_depletion: ['#bca7ff', '#6da8ff', '#d9f2ff'],
  atmospheric_aerosol_loading: ['#f5d76e', '#a8b3c7', '#ffffff'],
  ocean_acidification: ['#00d4ff', '#2ee6c9', '#7cf7ff'],
  biogeochemical_flows: ['#ffe066', '#8dff7c', '#ff9f1c'],
  freshwater_change: ['#55d6ff', '#6f9cff', '#b6f7ff'],
  land_system_change: ['#7cff6b', '#d4ff57', '#ffb020'],
  biosphere_integrity: ['#64ff9b', '#00d4ff', '#b8ff72']
};

/**
 * Main application orchestrator
 * Coordinates globe rendering and UI components
 */
class TopicEarthApp {
  constructor() {
    this.globe = null;
    this.webglUnavailable = false;
    this.topBar = null;
    this.layerPanel = null;
    this.detailPanel = null;
    this.regionalMap = null;
    this.ttsManager = null;
    this.ttsVignette = null;
    this.ttsVignetteState = null;
    this.ttsVignetteSequence = 0;
    this.ttsHighlightTimer = null;
    this.ttsHighlightUsesBoundary = false;
    this.currentLayerFilter = 'main';
    this.interactionMode = 'rotate'; // default: rotate only + topic presets
    this.feverDebugAdapter = null;
    this.feverDebugBar = null;
    this.tippingDraftState = null;
    this.realtimeMeteoPoints = [];
    this.cyclonePoints = buildCycloneTopics({pending:true,fetchedAt:new Date().toISOString(),storms:[],sources:{nhc:{ok:false},jma:{ok:false},jtwc:{ok:false}},coverage:'Worldwide agency watch: Atlantic, Pacific, Indian Ocean and Australian region.'});
    this.regionalWindWatchPoints = [];
    this.europeStormPoints = [];
    this.europeStormSnapshot = null;
    this.europeStormLastFetchTime = 0;
    this.europeStormRefreshPromise = null;
    this.cycloneSnapshot = null;
    this.cycloneRefreshPromise = null;
    this.cycloneLastFetchTime = 0;
    this.meteoRealtimeStatus = null;
    this.meteoRefreshPromise = null;
    this.meteoLastFetchTime = 0;
    this.climateIndicatorPoints = [];
    this.climateIndicatorStatus = null;
    this.climateIndicatorRefreshPromise = null;
    this.climateIndicatorLastFetchTime = 0;
    this.goodInitiativePoints = [];
    this.goodInitiativeStatus = null;
    this.goodInitiativeLastFetchTime = 0;
    this.regionalContext = RegionalLocationManager.normalize(Settings.get().regionalHomeLocation);
    this.regionalMobilityCheck = null;
    this.regionalAutoLocateRequested = false;
    this.regionalAutoLocatePending = null;
    this.tutorialGuide = null;
    this.modeTransitionToken = 0;
    this.modeTransitionTimer = null;
    this.regionalLayerPreviewTimers = [];
    this.regionalLayerPreviewActive = false;
    this.aiApiBridge = installAiApiBridge({ appName: 'topic-earth' });
    this.loadingWatchdog = window.setTimeout(() => {
      console.warn('[App Init] Loading screen watchdog released the startup overlay.');
      this.hideLoadingScreen(0);
    }, 8000);
    
    // Make app globally accessible for boundary updates
    window.app = this;
    window.TIPPING_BOUNDARIES = TIPPING_BOUNDARIES;
    
    // Combine default, fever, tipping, and custom data
    this.customLayers = LocalStorage.getCustomLayers();
    this.customPoints = LocalStorage.getCustomPoints();
    this.rebuildAllLayers();

    this.rebuildAllPoints();
    console.log(`[Tipping Points] Loaded ${TIPPING_POINT_TOPICS.length} tipping topics into layer system`);
    
    this.init()
      .catch((error) => {
        console.error('[App Init] Startup failed before completion.', error);
        this.hideLoadingScreen(0);
      })
      .finally(() => {
        if (this.loadingWatchdog) {
          window.clearTimeout(this.loadingWatchdog);
          this.loadingWatchdog = null;
        }
      });
  }

  rebuildAllPoints() {
    const customPointById = new Map(
      this.customPoints
        .filter(Boolean)
        .map(point => [String(point.id), point])
    );
    const basePoints = [CARBON_HISTORY_INTRO, ...WEATHER_ACADEMY_TOPICS, ...UN_COMMUN_ACCORD_TOPICS, ...LIMIT_WEEKLY_TOPICS, ...ATLANTIC_STORM_TOPICS, ...EL_NINO_TOPICS, ...PLANETARY_BOUNDARIES_TOPICS, ...BIODIVERSITY_TOPICS, ...MOCK_POINTS, ...REGIONAL_AMBASSADOR_TOPICS, ...SPACE_TOPICS, ...CARBON_HISTORY_TOPICS, ...FEVER_TOPICS, ...TIPPING_POINT_TOPICS];

    const mergedBasePoints = basePoints.map(point => {
      const customPoint = customPointById.get(String(point.id));
      return customPoint ? { ...point, ...customPoint } : point;
    });
    const baseIds = new Set(basePoints.map(point => String(point.id)));
    const customOnlyPoints = this.customPoints.filter(point => point && !baseIds.has(String(point.id)));

    this.allPoints = [...mergedBasePoints, ...customOnlyPoints, ...this.realtimeMeteoPoints, ...(this.cyclonePoints || []), ...this.europeStormPoints, ...this.regionalWindWatchPoints, ...this.climateIndicatorPoints, ...this.goodInitiativePoints];
    this.allPoints = LocalWorkspace.visibleTopics(this.allPoints, this.allLayers);
    return this.allPoints;
  }

  async init() {
      await LanguageManager.loadTranslationCatalog('./shared/topic-earth-ui.csv?v=p7-education');

    // Initialize settings early
    await this.initSettings();
    this.applyDocumentLanguage();
    AppAccess.enforceProfile();
    AppAccess.restoreLocalDevelopmentAdminMode();
    this.applyAdminMode();
    this.setupAdminUnlockShortcut();
    
    // Initialize UI components
    this.initTopBar();
    this.updateBrowserTabState(this.currentLayerFilter);
    this.initLayerPanel();
    window.addEventListener('amocToggled', (e) => {
      if (!this.layerPanel) return;
      
      const visible = e.detail.visible;
      const source = e.detail.source || 'unknown';
      console.log(`[AMOC Sync] Toggle from ${source}: ${visible ? 'enabled' : 'disabled'}`);
      
      if (visible) {
        this.layerPanel.activeLayers.add('amoc-watch');
        const icon = document.querySelector(`.layer-icon[data-layer-id="amoc-watch"]`);
        if (icon) icon.classList.add('active');
      } else {
        this.layerPanel.activeLayers.delete('amoc-watch');
        const icon = document.querySelector(`.layer-icon[data-layer-id="amoc-watch"]`);
        if (icon) icon.classList.remove('active');
      }
      
      const monitoringBtn = document.querySelector('[data-action="toggle-amoc-overlay"]');
      if (monitoringBtn) {
        if (visible) {
          monitoringBtn.classList.add('active');
        } else {
          monitoringBtn.classList.remove('active');
        }
      }
      
      console.log(`[AMOC Sync] Layer panel state is now ${visible ? 'active' : 'inactive'}`);
    });
    this.initDetailPanel();
    this.initSettingsPanel();
    if (this.regionalContext) {
      this.layerPanel.regionalContext = this.regionalContext;
      this.layerPanel.updateData(this.allLayers, this.allPoints);
    }
    
    // Initialize globe
    this.initGlobe();
    await this.globe?.loadFeverScenarioConfig?.();
    
    // Add markers
    this.updateMarkers();
    this.syncRealtimeMeteoLayers();
    this.refreshRealtimeMeteo({ launchAuto: true });
    this.startMeteoRefresh();
    this.refreshClimateIndicators({ launchAuto: true });
    this.startClimateIndicatorRefresh();
    this.refreshGoodInitiatives({ launchAuto: true });
    this.startCycloneRefresh();
    this.startEuropeStormRefresh();
    this.rebuildRegionalWindWatch();

    // Setup news update button
    this.setupNewsUpdate();
    
    // Setup text selection TTS
    this.setupTextSelection();
    
    // Setup view toggle
    this.setupViewToggle();
    
    // Setup settings change listener
    this.setupSettingsListener();

    // Translate hardcoded DOM text from the editable CSV catalog as panels render.
    this.setupUiTranslationSync();
    
    // Setup fever warning history access
    this.setupFeverWarningAccess();
    this.setupFeverMonitorDock();

    // Initialize debug tools if admin
    this.initDebugTools();

    // Check for daily update
    this.checkDailyUpdate();

    const requestedMode = new URLSearchParams(window.location.search).get('mode') || pwaInstallManager.launchMode();
    let firstVisit = false;
    try {
      firstVisit = !localStorage.getItem('topic-earth-first-visit-v1');
      localStorage.setItem('topic-earth-first-visit-v1', '1');
    } catch { /* Storage may be unavailable. */ }
    this.firstVisitFever = firstVisit && !requestedMode;
    if (this.openSharedTopic()) {
      // The shared topic selected its supported mode.
    } else if (this.webglUnavailable) {
      this.switchLayerFilter('regional', { force: true });
    } else if (['main', 'regional', 'space', 'fever'].includes(requestedMode)) {
      this.switchLayerFilter(requestedMode);
    } else if (this.firstVisitFever) {
      this.switchLayerFilter('fever');
    }

    // Hide loading screen
    this.hideLoadingScreen();

    this.initTutorialGuide(firstVisit && !requestedMode && this.currentLayerFilter === 'fever');
  }

  openSharedTopic() {
    const route=parseTopicLink(window.location.href);
    if(!route) return false;
    const canonicalId = CARBON_HISTORY_TOPIC_ALIASES[route.id] || route.id;
    const point=this.allPoints.find(item=>String(item.id)===canonicalId && publicTopic(item));
    if(!point) return false;
    const modes=['main','regional','space','fever'].filter(mode=>this.isTopicVisibleInFilter(point,mode));
    const radius=Settings.get().regionalRadiusKm||0;
    const relevant=!this.regionalContext || !radius || this.getLayerById(point.category)?.ignoreRegionalRadius || RegionalLocationManager.distance(point,this.regionalContext)<=radius;
    const mode=chooseTopicMode(modes,route.mode,{regionalRelevant:relevant,webglUnavailable:this.webglUnavailable});
    if(!mode) return false;
    this.openingSharedTopic=true;
    try {
      this.switchLayerFilter(mode,{force:true});
      this.layerPanel?.setLayerActive?.(point.category,true);
      this.layerPanel?.updateData?.(this.allLayers,this.allPoints);
      this.updateMarkersByFilter(mode);
      if(mode==='regional') {
        this.cancelRegionalLayerPreview();
        this.refreshRegionalMap(true);
        this.focusRegionalTopic(point,{openDetail:true});
      } else {
        this.showPointDetail(point);
      }
    } finally { this.openingSharedTopic=false; }
    return true;
  }

  getCurrentUiLanguage(settings = Settings.get()) {
    const detectedLang = settings.detectedBrowserLanguage || LanguageManager.detectBrowserLanguage();
    return LanguageManager.normalizeLanguageCode(
      settings.autoDetectLanguage ? detectedLang : (settings.uiLanguage || detectedLang)
    );
  }

  setupUiTranslationSync() {
    this.applyDocumentLanguage();
    LanguageManager.installDomTranslator({
      root: document.body,
      getLanguage: () => this.getCurrentUiLanguage()
    });
  }

  applyDocumentLanguage(settings = Settings.get()) {
    const langCode = this.getCurrentUiLanguage(settings);
    document.documentElement.lang = langCode;
    document.documentElement.dir = LanguageManager.getTextDirection(langCode);
  }
  
  setInteractionMode(mode) {
    this.interactionMode = mode;
    if (this.globe) {
      this.globe.setInteractionMode(mode);
      if (this.currentLayerFilter === 'regional') {
        this.regionalPreviousAutoRotate = mode === 'rotate';
        this.globe.options.autoRotate = false;
      }
    }
    
    if (mode === 'rotate') {
      console.log('[Interaction Mode] Rotate mode -> country interaction disabled, topic presets still enabled');
    } else {
      console.log('[Interaction Mode] Interaction mode -> full globe interaction enabled');
    }
  }

  isAdminMode() {
    return AppAccess.isAdminMode();
  }

  normalizeLayerFilter(filter = 'main') {
    return filter === 'world' ? 'main' : (filter || 'main');
  }

  getLayerModeTabs(layer) {
    if (!layer) return ['main'];
    if (Array.isArray(layer.modeTabs) && layer.modeTabs.length > 0) {
      return layer.modeTabs;
    }
    if (layer.feverOnly) return ['fever'];
    if (layer.id === 'space') return ['space'];
    return ['main'];
  }

  layerBelongsToFilter(layer, filter = 'main') {
    return this.getLayerModeTabs(layer).includes(this.normalizeLayerFilter(filter));
  }

  isRegionalLayerId(layerId) {
    return this.layerBelongsToFilter(this.getLayerById(layerId), 'regional');
  }

  isRegionalTopic(point = null) {
    return Boolean(point && (
      AppAccess.isRegionalProposalTopic(point)
      || this.isRegionalLayerId(point.category)
    ));
  }

  hasRestorableRegionalTopicState(point = null) {
    if (!point?.regionalState || point.isCluster) return false;
    const stateLayerId = point.regionalState.layerId || point.category;
    return this.isRegionalTopic(point) || this.isRegionalLayerId(stateLayerId);
  }

  ensureRegionalTopicLayerActive(point = null) {
    const layerId = point?.regionalState?.layerId || point?.category;
    if (!layerId || !this.isRegionalLayerId(layerId)) return false;
    if (!this.layerPanel?.getActiveLayersForFilter?.('regional')?.has(layerId)) {
      this.layerPanel?.setLayerActive?.(layerId, true);
      this.layerPanel?.updateData?.(this.allLayers, this.allPoints);
    }
    return true;
  }

  isTopicVisibleInFilter(point = null, filter = this.currentLayerFilter) {
    if (!point) return false;
    const normalizedFilter = this.normalizeLayerFilter(filter);
    if (normalizedFilter === 'regional') {
      return this.isRegionalTopic(point);
    }
    if (normalizedFilter === 'space') {
      return Boolean(point.isSpaceTopic || point.isPlanet || point.solarSystemObject || point.category === 'space');
    }
    if (normalizedFilter === 'fever') {
      return Boolean(
        point.isFeverWarning
        || point.isTippingPoint
        || point.isAMOC
        || this.layerBelongsToFilter(this.getLayerById(point.category), 'fever')
      );
    }
    return this.layerBelongsToFilter(this.getLayerById(point.category), 'main')
      && !point.isSpaceTopic
      && !point.isPlanet
      && !point.isFeverWarning
      && !point.isTippingPoint
      && !point.isAMOC;
  }

  reconcileDetailPanelForFilter(filter = this.currentLayerFilter) {
    const point = this.detailPanel?.currentPoint;
    if (this.detailPanel?.mode === 'detail' && point && !this.isTopicVisibleInFilter(point, filter)) {
      this.detailPanel.hide();
    }
  }

  getActiveLayersForFilter(filter = this.currentLayerFilter) {
    if (this.layerPanel?.getActiveLayersForFilter) {
      return this.layerPanel.getActiveLayersForFilter(filter);
    }
    const activeLayers = this.layerPanel?.getActiveLayers?.()
      || new Set(this.allLayers.filter(layer => layer.enabled).map(layer => layer.id));
    return new Set(
      Array.from(activeLayers)
        .filter(layerId => this.layerBelongsToFilter(this.getLayerById(layerId), filter))
    );
  }

  switchLayerFilter(filter, options = {}) {
    if(filter!=='main' && this.carbonHistoryRead) this.removeTTSVignette({stopAudio:true});
    this.topBar?.setLayerFilter?.(filter, {
      emit: options.emit !== false,
      force: options.force === true
    });
  }

  openRegionalProposal(request = {}) {
    const regionalContext = request.regionalContext || this.regionalContext || null;
    this.switchLayerFilter('regional');
    this.detailPanel?.showRegionalProposal?.({
      regionalContext,
      defaultLayerId: request.defaultLayerId
    });

    if (!regionalContext) {
      this.maybeAutoLocateRegionalMode();
    }
  }

  revealRegionalTopic(topic) {
    if (!topic) return;

    this.ensureRegionalTopicLayerActive(topic);
    if (this.currentLayerFilter !== 'regional') {
      this.switchLayerFilter('regional');
    }

    this.refreshRegionalMap(true);
    if (Number.isFinite(Number(topic.lat)) && Number.isFinite(Number(topic.lon))) {
      this.focusRegionalTopic(topic, { openDetail: false });
    }
  }

  openRegionalTopicState(point, options = {}) {
    if (!this.hasRestorableRegionalTopicState(point)) return false;

    this.ensureRegionalTopicLayerActive(point);
    if (this.currentLayerFilter !== 'regional' || !this.regionalMap?.visible) {
      this.switchLayerFilter('regional', { force: this.currentLayerFilter === 'regional' });
    } else {
      this.refreshRegionalMap(true);
    }

    return this.focusRegionalTopic(point, { openDetail: options.openDetail !== false });
  }

  humanizeInitiativeToken(value = '') {
    return String(value || '')
      .trim()
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, char => char.toUpperCase());
  }

  normalizeRegionalInitiativeContext(context = null, sourcePoint = null) {
    const sourceLat = Number(sourcePoint?.lat);
    const sourceLon = Number(sourcePoint?.lon);
    const lat = Number(context?.lat);
    const lon = Number(context?.lon);
    const city = String(context?.city || '').trim();
    const region = String(context?.region || sourcePoint?.region || '').trim();
    const country = String(context?.country || sourcePoint?.country || '').trim();
    const details = {
      city,
      region,
      country,
      continent: String(context?.continent || '').trim(),
      road: String(context?.road || '').trim(),
      houseNumber: String(context?.houseNumber || '').trim()
    };
    const requestedPrecision = String(context?.precision || context?.scope || sourcePoint?.regionalScope || '').trim() || 'region';
    const availablePrecision = this.getRegionalAvailablePrecision(details, sourcePoint?.regionalScope || 'region');
    const precision = this.resolveRegionalPrecision(requestedPrecision, availablePrecision);
    const zoom = Number(context?.zoom);

    return {
      ...(context || {}),
      ...details,
      lat: Number.isFinite(lat) ? lat : (Number.isFinite(sourceLat) ? sourceLat : null),
      lon: Number.isFinite(lon) ? lon : (Number.isFinite(sourceLon) ? sourceLon : null),
      precision,
      label: String(context?.label || '').trim() || this.getRegionalContextLabel(details, precision) || [city, region, country].filter(Boolean).join(', ') || 'Your area',
      zoom: Number.isFinite(zoom) ? zoom : this.getRegionalZoomFromPrecision(precision)
    };
  }

  async resolveRegionalInitiativeContext(sourcePoint) {
    let context = this.regionalContext ? { ...this.regionalContext } : null;
    if (!context) {
      await this.maybeAutoLocateRegionalMode(true);
      context = this.regionalContext ? { ...this.regionalContext } : null;
    }
    return this.normalizeRegionalInitiativeContext(context, sourcePoint);
  }

  findRegionalInitiativeProposal(sourcePoint, actionKey = '') {
    return this.customPoints.find(point => (
      String(point?.storageMeta?.workflow || '') === 'regional-proposal'
      && String(point?.storageMeta?.initiativeSourceTopicId || '') === String(sourcePoint?.id || '')
      && String(point?.storageMeta?.initiativeActionKey || '') === String(actionKey || '')
    )) || null;
  }

  buildRegionalInitiativeSearchHint(sourcePoint, actionRequest = {}, regionalContext = null) {
    const context = this.normalizeRegionalInitiativeContext(regionalContext, sourcePoint);
    const actionLabel = this.humanizeInitiativeToken(actionRequest.actionLabel || actionRequest.actionKey || 'Join');
    const actionType = String(actionRequest.actionType || '').trim();
    const initiativeLabel = this.humanizeInitiativeToken(sourcePoint?.initiativeType || 'Sustainability');
    const placeLabel = context.label || [context.region, context.country].filter(Boolean).join(', ') || 'the current regional area';
    const scopeLine = context.city
      ? 'Match city first, then region, then country.'
      : (context.region ? 'Match region first, then country.' : 'Match country first, then nearby national initiatives.');
    const relatedActions = Array.isArray(sourcePoint?.engagementTypes) && sourcePoint.engagementTypes.length
      ? ` Related actions already linked to the seed topic: ${sourcePoint.engagementTypes.map(value => this.humanizeInitiativeToken(value)).join(', ')}.`
      : '';

    if (actionType === 'initiative') {
      return `Find nearby ${actionLabel.toLowerCase()} initiatives around ${placeLabel}. Prefer options the user can join, volunteer for, or support directly. ${scopeLine}${relatedActions} Seed topic: "${sourcePoint?.title || 'Regional initiative'}".`;
    }
    if (actionType === 'status' && actionLabel.toLowerCase() === 'open') {
      return `Find open local initiatives around ${placeLabel} that the user can join now. ${scopeLine}${relatedActions} Seed topic: "${sourcePoint?.title || 'Regional initiative'}".`;
    }
    return `Find nearby ${initiativeLabel.toLowerCase()} initiatives around ${placeLabel} where the user can ${actionLabel.toLowerCase()}. ${scopeLine}${relatedActions} Seed topic: "${sourcePoint?.title || 'Regional initiative'}".`;
  }

  buildRegionalInitiativeProposal(sourcePoint, actionRequest = {}, regionalContext = null, existingTopic = null) {
    const context = this.normalizeRegionalInitiativeContext(regionalContext, sourcePoint);
    const actionKey = String(actionRequest.actionKey || '').trim() || 'regional-match';
    const actionLabel = this.humanizeInitiativeToken(actionRequest.actionLabel || actionKey || sourcePoint?.initiativeType || 'Regional Match');
    const initiativeLabel = this.humanizeInitiativeToken(sourcePoint?.initiativeType || actionLabel || 'Regional Initiative');
    const shortPlace = context.city || context.region || context.country || context.label || sourcePoint?.region || sourcePoint?.country || 'My Area';
    const searchHint = this.buildRegionalInitiativeSearchHint(sourcePoint, actionRequest, context);
    const now = new Date().toISOString();
    const sourceRecords = Array.isArray(existingTopic?.researchSources) ? [...existingTopic.researchSources] : [];
    const sourceKey = sourcePoint?.sourceUrl || sourcePoint?.source || sourcePoint?.title;
    if (sourceKey && !sourceRecords.some(item => String(item?.url || item?.name || '') === String(sourceKey))) {
      sourceRecords.unshift({
        name: sourcePoint?.source || sourcePoint?.title || 'Seed topic source',
        url: sourcePoint?.sourceUrl || '',
        category: 'seed-topic',
        verified: Boolean(sourcePoint?.sourceUrl)
      });
    }

    return {
      ...(existingTopic || {}),
      id: existingTopic?.id || Date.now(),
      title: `${actionLabel} Near ${shortPlace}`,
      category: this.isRegionalLayerId(sourcePoint?.category) ? sourcePoint.category : 'community-projects',
      date: new Date().toISOString().slice(0, 10),
      country: context.country || sourcePoint?.country || 'Unknown',
      region: context.region || context.city || context.label || sourcePoint?.region || 'Unknown',
      city: context.city || existingTopic?.city || '',
      lat: Number.isFinite(Number(context.lat)) ? Number(context.lat) : Number(sourcePoint?.lat),
      lon: Number.isFinite(Number(context.lon)) ? Number(context.lon) : Number(sourcePoint?.lon),
      summary: `Local proposal seeded from "${sourcePoint?.title || 'Regional initiative'}" for ${context.label || shortPlace}. It stays on this device, can later host comments or posts, and is ready for admin review when needed.`,
      source: 'Regional initiative match',
      sourceUrl: sourcePoint?.sourceUrl || existingTopic?.sourceUrl || '',
      insight: existingTopic?.insight || sourcePoint?.insight || '',
      media: existingTopic?.media || [],
      mediaTokens: existingTopic?.mediaTokens || [],
      isCustom: true,
      originalTopicId: sourcePoint?.originalTopicId || sourcePoint?.id || '',
      originalTitle: sourcePoint?.originalTitle || sourcePoint?.title || '',
      locationPrecision: context.precision || sourcePoint?.regionalScope || 'region',
      regionalScope: sourcePoint?.regionalScope || context.precision || '',
      initiativeType: sourcePoint?.initiativeType || initiativeLabel,
      engagementTypes: Array.from(new Set([
        ...(Array.isArray(sourcePoint?.engagementTypes) ? sourcePoint.engagementTypes : []),
        String(actionRequest.actionType || '') === 'engagement' ? actionKey : ''
      ].filter(Boolean))),
      communityStatus: sourcePoint?.communityStatus || (String(actionRequest.actionType || '') === 'status' ? actionKey : ''),
      topicStatus: 'proposal-local',
      review: {
        needsHumanReview: true,
        stage: 'regional-proposal',
        requestedBy: 'regional-user',
        adminNotes: existingTopic?.review?.adminNotes || '',
        userMessage: searchHint,
        missing: Array.isArray(existingTopic?.review?.missing) ? existingTopic.review.missing : []
      },
      storage: {
        origin: 'browser-localStorage',
        savedAt: now,
        downloadedAt: existingTopic?.storage?.downloadedAt || '',
        submittedAt: existingTopic?.storage?.submittedAt || '',
        publishedAt: existingTopic?.storage?.publishedAt || ''
      },
      storageMeta: {
        ...(existingTopic?.storageMeta || {}),
        workflow: 'regional-proposal',
        regionalLabel: context.label || '',
        mapPrecision: context.precision || '',
        mapZoom: context.zoom || '',
        initiativeActionKey: actionKey,
        initiativeActionLabel: actionLabel,
        initiativeActionType: actionRequest.actionType || '',
        initiativeSourceTopicId: sourcePoint?.id || '',
        initiativeSourceTitle: sourcePoint?.title || '',
        matchLevels: ['local', 'regional', 'country'],
        communityFeatures: ['comment', 'post'],
        manualReview: true
      },
      researchSettings: {
        sources: existingTopic?.researchSettings?.sources || ['official', 'scientific', 'media'],
        trustedOnly: existingTopic?.researchSettings?.trustedOnly !== false,
        researchMode: existingTopic?.researchSettings?.researchMode || 'research-brief',
        geographicScope: 'regional',
        timeScope: existingTopic?.researchSettings?.timeScope || 'recent',
        outputIntent: existingTopic?.researchSettings?.outputIntent || 'brief'
      },
      researchSources: sourceRecords
    };
  }

  async handleRegionalInitiativeAction(sourcePoint, actionRequest = {}) {
    if (!sourcePoint) return;

    this.switchLayerFilter('regional');
    const regionalContext = await this.resolveRegionalInitiativeContext(sourcePoint);
    if (regionalContext) {
      this.handleRegionalContextChange(regionalContext);
    }

    const actionKey = String(actionRequest.actionKey || '').trim() || 'regional-match';
    const existingTopic = this.findRegionalInitiativeProposal(sourcePoint, actionKey);
    const proposal = this.buildRegionalInitiativeProposal(sourcePoint, actionRequest, regionalContext, existingTopic);

    if (existingTopic) {
      this.handleUpdateTopic(proposal);
    } else {
      this.handleNewTopic(proposal);
    }

    this.revealRegionalTopic(proposal);
    this.detailPanel.show(proposal);
  }

  applyAdminMode(isAdmin = this.isAdminMode()) {
    document.body.classList.toggle('admin-mode', isAdmin);
    document.body.classList.toggle('user-mode', !isAdmin);
    if(this.ttsVignette)this.updateTTSVignette({});
  }

  setupAdminUnlockShortcut() {
    let typedSequence = '';
    let lastKeyAt = 0;
    let chordArmedAt = 0;

    const unlockAdmin = () => {
      const state = AppAccess.unlockAdminAccess(true);
      window.dispatchEvent(new CustomEvent('adminModeChanged', { detail: state }));
    };

    window.addEventListener('keydown', (event) => {
      const target = event.target;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (target?.isContentEditable) return;

      const key = String(event.key || '').toLowerCase();
      const now = Date.now();

      if (event.altKey && event.shiftKey && key === 'a') {
        event.preventDefault();
        chordArmedAt = now;
        return;
      }

      if (chordArmedAt && now - chordArmedAt < 1800 && key === 'd') {
        event.preventDefault();
        chordArmedAt = 0;
        unlockAdmin();
        return;
      }

      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || key.length !== 1 || !/[a-z]/.test(key)) {
        return;
      }

      typedSequence = now - lastKeyAt > 2200 ? key : `${typedSequence}${key}`.slice(-5);
      lastKeyAt = now;

      if (typedSequence === 'admin') {
        typedSequence = '';
        unlockAdmin();
      }
    });
  }

  async initSettings() {
    let settings = Settings.get();
    
    // Detect browser language on first load
    if (settings.detectedBrowserLanguage === null) {
      settings.detectedBrowserLanguage = LanguageManager.detectBrowserLanguage();
      Settings.set(settings);
    }

    this.applyTutorialMode(settings);
    
    // Initialize TTS manager
    this.ttsManager = new TTSManager(settings);
    
    // Make globally available for fever warnings
    window.ttsManager = this.ttsManager;
    
    // Setup transcript callback
    this.ttsManager.setTranscriptCallback((text) => {
      this.showTranscript(text);
    });
  }
  
  setupSettingsListener() {
    window.addEventListener('personalLocationChanged', event => {
      this.regionalContext = null;
      this.layerPanel.regionalContext = null;
      if (event.detail.context) {
        this.handleRegionalContextChange(event.detail.context);
        if (this.currentLayerFilter === 'regional') {
          this.refreshRegionalMap();
          this.applyRegionalAutoLocation(event.detail.context);
        }
      } else {
        this.layerPanel.updateData(this.allLayers, this.allPoints);
        if (this.currentLayerFilter === 'regional') this.maybeAutoLocateRegionalMode(true);
      }
    });
    window.addEventListener('aiApiSettingsChanged', () => {
      const settings = Settings.get();
      this.ttsManager?.updateSettings?.(settings);
    });

    window.addEventListener('settingsChanged', async (e) => {
      const { settings, feverResolutionChanged } = e.detail;
      this.applyTutorialMode(settings);
      this.applyDocumentLanguage(settings);
      this.ttsManager?.updateSettings?.(settings);
      this.detailPanel?.updateTopicLanguageControls();
      if (this.globe) {
        this.globe.options.rotationSpeed = settings.rotationSpeed;
        this.globe.refreshMainTextureQuality?.();
      }
      LanguageManager.translateDom(document.body, this.getCurrentUiLanguage(settings));
      
      // If Fever loop resolution changed and we're in Fever mode, reload textures
      if (feverResolutionChanged && this.globe && this.globe.inFeverMode) {
        console.log('[Settings] Fever resolution changed, reloading textures...');
        await this.globe.reloadFeverTextures();
      }

      if (this.currentLayerFilter === 'regional' && this.regionalMap?.visible) {
        this.refreshRegionalMap();
        if (this.regionalContext && this.isUserRegionalFocus(this.regionalContext)) {
          this.applyRegionalAutoLocation(this.regionalContext);
        } else {
          this.maybeAutoLocateRegionalMode(true);
        }
      }
    });
  }

  setupNewsUpdate() {
    // Use custom event from TopBar instead of direct button listener
    window.addEventListener('newsUpdateClicked', async () => {
      const updateBtn = document.getElementById('news-update-btn');
      if (!updateBtn || updateBtn.disabled) return;
      
      updateBtn.disabled = true;
      const originalHTML = updateBtn.innerHTML;
      updateBtn.innerHTML = '<div class="spinner-small"></div>';
      
      try {
        this.detailPanel.showSourceSearchTopic();
        
        setTimeout(() => {
          updateBtn.innerHTML = originalHTML;
          updateBtn.disabled = false;
        }, 1000);
      } catch (error) {
        console.error('Source search failed:', error);
        updateBtn.innerHTML = originalHTML;
        updateBtn.disabled = false;
      }
    });

    window.addEventListener('openFeverMonitorRequested', () => {
      this.openFeverMonitorPanel();
    });
  }
  
  initDebugTools() {
    const isAdmin = AppAccess.isAdminMode();
    if (!isAdmin || !this.globe) return;

    // Create debug adapter
    this.feverDebugAdapter = new FeverDebugAdapter(this.globe);
    this.tippingDraftState = new TippingTopicDraftState();

    // Create debug bar
    const debugContainer = document.getElementById('fever-debug-bar');
    if (debugContainer) {
      this.feverDebugBar = new FeverDebugBar(
        debugContainer,
        this.feverDebugAdapter,
        this.tippingDraftState
      );

      // Listen for fever year changes to update debug view
      window.addEventListener('feverYearChanged', () => {
        if (this.feverDebugAdapter) {
          this.feverDebugAdapter.notify();
        }
      });

      // Show debug bar when in fever mode
      window.addEventListener('viewModeChanged', (e) => {
        if (e.detail.mode === 'earths-fever') {
          debugContainer.classList.add('active');
          if (this.feverDebugAdapter) {
            this.feverDebugAdapter.notify();
          }
        } else {
          debugContainer.classList.remove('active');
        }
      });
    }
  }

  reinitDebugTools() {
    // Dynamically initialize debug tools when admin mode is enabled
    if (!this.feverDebugAdapter && this.globe) {
      this.initDebugTools();
    }
  }

  setupFeverWarningAccess() {
    // Admin shortcuts for fever warning history
    window.addEventListener('keydown', (e) => {
      const isAdmin = AppAccess.isAdminMode();
      if (!isAdmin) return;
      
      // Ctrl+H for history
      if (e.ctrlKey && e.key === 'h') {
        e.preventDefault();
        this.detailPanel.showFeverWarningHistory();
      }
      
      // Ctrl+Shift+F for fever mode + history
      if (e.ctrlKey && e.shiftKey && e.key === 'F') {
        e.preventDefault();
        if (this.globe && !this.globe.inFeverMode) {
          this.globe.toggleFeverMode();
        }
        setTimeout(() => {
          this.detailPanel.showFeverWarningHistory();
        }, 500);
      }
    });
  }

  initSettingsPanel() {
    // Settings now use the detail panel
    window.addEventListener('openSettings', () => {
      this.detailPanel.showSettings(this.ttsManager);
    });
  }

  setupFeverMonitorDock() {
    const dockButton = document.getElementById('fever-monitor-dock');
    if (!dockButton) return;

    dockButton.addEventListener('click', () => {
      this.openFeverMonitorPanel();
    });
  }

  applyTutorialMode(settings = Settings.get()) {
    document.body.classList.toggle('tutorial-mode-off', settings.tutorialModeEnabled === false);
  }

  initTutorialGuide(welcome = false) {
    this.tutorialGuide?.destroy?.();
    this.tutorialGuide = new TutorialGuide({
      getLanguage: () => this.getCurrentUiLanguage()
    });
    this.tutorialGuide.start(welcome);
  }

  updateBrowserTabState(filter = this.currentLayerFilter) {
    const mode = filter || 'main';
    const nextTitle = BROWSER_MODE_TITLES[mode] || DEFAULT_BROWSER_TITLE;
    if (document.title !== nextTitle) {
      document.title = nextTitle;
    }
    this.updateLogoModeState(mode);

    const favicon = document.querySelector('link[data-topic-favicon]') || document.querySelector('link[rel~="icon"]');
    if (favicon) {
      if (favicon.dataset.topicClockManaged === 'true' || window.TopicFavicon?.isManaging?.()) {
        return;
      }
      favicon.dataset.fallbackHref = favicon.dataset.fallbackHref || TOPIC_EARTH_FAVICON_FALLBACK_URL;
      if (favicon.dataset.iconFallbackBound !== 'true') {
        favicon.dataset.iconFallbackBound = 'true';
        const probe = new Image();
        probe.onerror = () => {
          favicon.href = favicon.dataset.fallbackHref || TOPIC_EARTH_FAVICON_FALLBACK_URL;
        };
        probe.src = TOPIC_EARTH_FAVICON_URL;
      }
      if (favicon.href !== new URL(TOPIC_EARTH_FAVICON_URL, location.href).href) {
        favicon.href = TOPIC_EARTH_FAVICON_URL;
      }
    }
  }

  updateLogoModeState(mode = 'main') {
    const safeMode = BROWSER_MODE_TITLES[mode] ? mode : 'main';
    document.body.classList.remove(...LOGO_MODE_CLASSES);
    document.body.classList.add(`topic-mode-${safeMode}`);
    document.body.dataset.topicMode = safeMode;
  }

  updateLogoBoundarySignal(boundaryKey) {
    const colors = TIPPING_BOUNDARY_COLORS[boundaryKey];
    if (!colors) return;

    document.body.dataset.logoBoundary = boundaryKey;
    document.body.style.setProperty('--logo-boundary-a', colors[0]);
    document.body.style.setProperty('--logo-boundary-b', colors[1]);
    document.body.style.setProperty('--logo-boundary-c', colors[2]);
  }

  beginModeTransition(nextMode = 'main', previousMode = this.currentLayerFilter) {
    const token = ++this.modeTransitionToken;
    document.body.classList.add('mode-transitioning');
    this.clearTransientModeUi();
    if (previousMode !== nextMode && previousMode === 'regional') {
      this.regionalMap?.closeSearchPanel?.();
    }
    if (this.modeTransitionTimer) {
      window.clearTimeout(this.modeTransitionTimer);
    }
    this.modeTransitionTimer = window.setTimeout(() => {
      if (this.modeTransitionToken === token) {
        document.body.classList.remove('mode-transitioning');
        this.modeTransitionTimer = null;
      }
    }, 650);
    return token;
  }

  isCurrentModeTransition(token) {
    return token === this.modeTransitionToken;
  }

  clearCountryTooltip() {
    if (this.currentCountryTooltip?.parentNode) {
      this.currentCountryTooltip.remove();
    }
    this.currentCountryTooltip = null;
  }

  clearTransientModeUi() {
    this.globe?.clearTransientOverlays?.();
    this.clearCountryTooltip();
    this.tutorialGuide?.hide?.();
  }

  setupViewToggle() {
    window.addEventListener('layerFilterChanged', (e) => {
      const filter = e.detail.filter;
      const previous = e.detail.previous;
      if (!this.globe && filter !== 'regional') {
        this.topBar?.setLayerFilter?.('regional', { emit: false, force: true });
        this.showWebGLFallbackNotice();
        return;
      }
      const transitionToken = this.beginModeTransition(filter, previous);
      
      // Store current filter
      this.pointWeatherController?.abort();
      this.pointWeatherAction?.remove();
      if (filter !== 'main' && this.detailPanel?.currentPoint?.category === 'carbon-history') this.detailPanel.hide();
      this.currentLayerFilter = filter;
      this.updateBrowserTabState(filter);
      
      // Save/restore layer states when switching modes
      if (filter === 'fever' || filter === 'space') {
        // Entering special mode - save current layer states and disable non-matching layers
        if (previous === 'main' || previous === 'regional') {
          this.savedLayerStates = new Set(this.layerPanel.getActiveLayers());
        }
        if (filter === 'space' && this.savedLayerStates?.has('janus-system')) {
          this.layerPanel.getActiveLayers().add('janus-system');
        }
        this.layerPanel.disableNonFilteredLayers(filter);
      } else if ((filter === 'main' || filter === 'regional') && (previous === 'fever' || previous === 'space')) {
        // Exiting special mode - restore saved layer states
        if (this.savedLayerStates) {
          this.layerPanel.restoreLayerStates(this.savedLayerStates);
          this.savedLayerStates = null;
        }
      }
      
      // Clean exit from previous mode
      if (filter !== 'space' && this.globe?.inSolarSystemView) {
        this.globe.transitionBackToGlobe();
      }
      if (filter !== 'fever' && this.globe?.inFeverMode) {
        this.globe.exitFeverMode();
        if (this.feverSimulationActive) {
          this.hideFeverSimulation();
        }
      }
      if (filter !== 'regional') {
        this.hideRegionalMode();
      }
      
      // Handle scene mode changes based on filter
      if (filter === 'space' && !this.globe?.inSolarSystemView) {
        this.enterSpaceMode(transitionToken);
      } else if (filter === 'fever' && !this.globe?.inFeverMode) {
        this.enterFeverMode(transitionToken);
      } else if (filter === 'regional') {
        this.enterRegionalMode(transitionToken);
      } else if (filter === 'main') {
        this.exitSpecialModes();
      }

      this.reconcileDetailPanelForFilter(filter);
      
      // Update marker visibility based on filter
      this.updateMarkersByFilter(filter);
    });
    
    window.addEventListener('viewModeChanged', (e) => {
      const expectedSpecialView = { space: 'solar-system', fever: 'earths-fever' }[this.currentLayerFilter];
      if (expectedSpecialView && e.detail.mode !== expectedSpecialView) return;
      if (this.topBar) {
        this.topBar.updateViewMode(e.detail.mode, { layerFilter: this.currentLayerFilter });
      }
      if (this.globe && e.detail.mode === 'solar-system' && this.currentLayerFilter === 'space' && this.getActiveLayersForFilter('space').has('janus-system')) {
        this.globe.janusLayer.setVisible(true).catch(error => console.error('[Janus System]', error));
      }
      
      // Show/hide fever simulation panel
      if (e.detail.mode === 'earths-fever') {
        this.showFeverSimulation();
      } else if (this.feverSimulationActive) {
        this.hideFeverSimulation();
      }
    });
    
    // Listen for fever messages to update left panel
    window.addEventListener('feverMessage', (e) => {
      this.updateFeverLeftPanel(e.detail);
    });
    
    // Listen for fever warnings to update layer panel
    this.feverWarnings = [];
    window.addEventListener('feverWarningCreated', (e) => {
      const warning = e.detail.warning;
      // Replace warning for same year
      this.feverWarnings = this.feverWarnings.filter(w => w.year !== warning.year);
      this.feverWarnings.push(warning);
      this.updateFeverLayerPanel();
    });
    
    // Listen for boundary selection (single click)
    window.addEventListener('boundarySelected', (e) => {
      this.handleBoundarySelection(e.detail.boundary, false);
    });

    window.addEventListener('boundaryMonitorUpdate', (e) => {
      if (e.detail?.boundary) {
        this.updateLogoBoundarySignal(e.detail.boundary);
      }
    });
    
    // Listen for boundary double click (open detail)
    window.addEventListener('boundaryDoubleClick', (e) => {
      this.handleBoundarySelection(e.detail.boundary, true);
    });
  }
  
  handleBoundarySelection(boundaryKey, shouldOpenDetail = false) {
    // Get boundary data from shared canonical model
    const boundaryData = TIPPING_BOUNDARIES[boundaryKey];
    if (!boundaryData) {
      console.warn(`[Tipping] No boundary data for ${boundaryKey}`);
      return;
    }
    
    // Find matching tipping topic from canonical topic list
    const tippingTopic = this.allPoints.find(p => 
      p.isTippingPoint && p.boundary === boundaryKey
    );
    
    if (!tippingTopic) {
      console.warn(`[Tipping] No topic found for boundary ${boundaryKey}`);
      return;
    }

    this.updateLogoBoundarySignal(boundaryKey);
    
    if (shouldOpenDetail) {
      // Double click - open detail/editor synced to milestone
      console.log(`[Tipping] Opening detail for boundary: ${boundaryData.title} (from 3D label)`);
      this.showPointDetail(tippingTopic);
    } else {
      // Single click - select and highlight, update monitoring panel
      console.log(`[Tipping] Selected boundary: ${boundaryData.title} (from 3D label, single click)`);
      this.globe.selectBoundary(boundaryKey);
      
      // If in Fever mode, update the monitoring panel to show this boundary's context
      if (this.globe.inFeverMode && this.detailPanel.mode === 'fever-simulation') {
        // Dispatch event to update monitoring panel with boundary context
        window.dispatchEvent(new CustomEvent('boundaryMonitorUpdate', {
          detail: { 
            boundary: boundaryKey, 
            data: boundaryData, 
            topic: tippingTopic,
            year: this.globe.getFeverCurrentYear(),
            scenario: this.globe.getFeverScenario()
          }
        }));
      }
    }
  }
  
  enterSpaceMode(transitionToken = this.modeTransitionToken) {
    if (!this.globe.solarSystemLoaded) {
      this.globe.loadSolarSystem().then(() => {
        if (!this.isCurrentModeTransition(transitionToken) || this.currentLayerFilter !== 'space') return;
        this.globe.transitionToSolarSystem();
      });
    } else {
      if (!this.isCurrentModeTransition(transitionToken) || this.currentLayerFilter !== 'space') return;
      this.globe.transitionToSolarSystem();
    }
    
    // Mobile: keep the layer rail available; CSS compresses it when detail is open.
    if (window.innerWidth <= 768) {
      // Close detail panel if not showing space-related content
      if (this.detailPanel.mode !== 'detail' || !this.detailPanel.currentPoint?.isPlanet) {
        this.detailPanel.hide();
      }
    }
  }
  
  async enterFeverMode(transitionToken = this.modeTransitionToken) {
    if (this.feverModeEntry) return this.feverModeEntry;
    if (this.globe.inFeverMode) {
      this.showFeverSimulation();
      return;
    }
    this.feverModeEntry = this.completeFeverModeEntry(transitionToken);
    try { return await this.feverModeEntry; }
    finally { this.feverModeEntry = null; }
  }

  async completeFeverModeEntry(transitionToken) {
    const wasAlreadyInFever = this.globe.inFeverMode;
    if (!wasAlreadyInFever && this.globe.getFeverSoundEnabled?.()) {
      this.detailPanel.primeFeverAudioFromGesture?.();
    }
    await this.globe.toggleFeverMode();
    if (!this.isCurrentModeTransition(transitionToken) || this.currentLayerFilter !== 'fever') {
      if (this.globe.inFeverMode) {
        this.globe.exitFeverMode();
      }
      if (this.feverSimulationActive) {
        this.hideFeverSimulation();
      }
      return;
    }
    
    
    // Always show fever simulation panel, even when restarting
    this.showFeverSimulation();
  }
  
  exitSpecialModes() {
    if (this.globe?.inSolarSystemView) {
      this.globe.transitionBackToGlobe();
    }
    if (this.globe?.inFeverMode) {
      this.globe.exitFeverMode();
    }
    
    // Mobile: show layer panel
    if (window.innerWidth <= 768) {
      document.getElementById('layer-panel')?.classList.remove('mobile-hidden');
    }
  }

  enterRegionalMode(transitionToken = this.modeTransitionToken) {
    if (!this.isCurrentModeTransition(transitionToken) || this.currentLayerFilter !== 'regional') return;
    this.clearTransientModeUi();
    this.exitSpecialModes();

    if (this.globe && typeof this.regionalPreviousAutoRotate !== 'boolean') {
      this.regionalPreviousAutoRotate = this.globe.options.autoRotate;
      this.globe.options.autoRotate = false;
    }

    this.applyRegionalLayerPreview(['ambassadors'], 'ambassadors');
    if (!this.openingSharedTopic) this.maybeAutoLocateRegionalMode();
    document.body.classList.add('regional-mode');
    window.dispatchEvent(new CustomEvent('viewModeChanged', { detail: { mode: 'regional-map' } }));
  }

  refreshRegionalMap(force = false) {
    if (!this.regionalMap) return;
    if (!force && (this.currentLayerFilter !== 'regional' || !this.regionalMap.visible)) return;

    const activeLayers = this.getActiveLayersForFilter('regional');
    const radius = Settings.get().regionalRadiusKm || 0;
    const points = radius && this.regionalContext ? this.allPoints.filter(point => this.allLayers.find(layer => layer.id === point.category)?.ignoreRegionalRadius || RegionalLocationManager.distance(point, this.regionalContext) <= radius) : this.allPoints;
    this.regionalMap.show(points, this.allLayers, activeLayers, {
      preserveView: !force && this.regionalMap.visible
    });
  }

  cancelRegionalLayerPreview() {
    this.regionalLayerPreviewTimers.forEach(timer => window.clearTimeout(timer));
    this.regionalLayerPreviewTimers = [];
    this.regionalLayerPreviewActive = false;
  }

  applyRegionalLayerPreview(layerIds = [], expandedLayerId = '') {
    if (this.currentLayerFilter !== 'regional') return;
    this.layerPanel?.setActiveLayersForFilter?.('regional', layerIds, { expandedLayerId });
    const activeLayers = this.getActiveLayersForFilter('regional');
    this.syncRealtimeMeteoLayers('regional', activeLayers);
    if (activeLayers.has(METEO_CLOUD_LAYER_ID) || activeLayers.has(METEO_REALTIME_LAYER_ID)) {
      this.refreshRealtimeMeteo({
        force: !this.realtimeMeteoPoints.length,
        reason: 'regional-layer-preview'
      });
    }
    this.refreshRegionalMap(!this.regionalMap?.visible);
  }

  startRegionalLayerPreview(transitionToken = this.modeTransitionToken) {
    this.cancelRegionalLayerPreview();
    this.regionalLayerPreviewActive = true;

    // Start clear, introduce the two live surfaces briefly, then settle on the
    // editorial Regional News layer and leave every other Regional layer off.
    this.applyRegionalLayerPreview([]);
    const steps = [
      { delay: 260, layers: [METEO_CLOUD_LAYER_ID], expanded: METEO_CLOUD_LAYER_ID },
      { delay: 1660, layers: [METEO_REALTIME_LAYER_ID], expanded: METEO_REALTIME_LAYER_ID },
      { delay: 3060, layers: ['regional-news', METEO_REALTIME_LAYER_ID], expanded: METEO_REALTIME_LAYER_ID, final: true }
    ];

    steps.forEach(step => {
      const timer = window.setTimeout(() => {
        if (!this.isCurrentModeTransition(transitionToken) || this.currentLayerFilter !== 'regional') return;
        this.applyRegionalLayerPreview(step.layers, step.expanded);
        if (step.final) {
          this.regionalLayerPreviewActive = false;
          this.regionalLayerPreviewTimers = [];
        }
      }, step.delay);
      this.regionalLayerPreviewTimers.push(timer);
    });
  }

  hideRegionalMode() {
    this.cancelRegionalLayerPreview();
    if (!this.regionalMap?.visible) return;

    this.regionalMap.hide();
    document.body.classList.remove('regional-mode');

    if (this.globe && typeof this.regionalPreviousAutoRotate === 'boolean') {
      this.globe.options.autoRotate = this.regionalPreviousAutoRotate;
      this.regionalPreviousAutoRotate = null;
    }
  }

  handleRegionalContextChange(context = null) {
    if (!context) return;

    const home = RegionalLocationManager.normalize(Settings.get().regionalHomeLocation);
    if (home && !context.useAsLocation && context.source !== 'preferred-location') {
      if (this.regionalContext?.lat === home.lat && this.regionalContext?.lon === home.lon) return;
      context = home;
    }
    if (context.useAsLocation) {
      const saved = Settings.set({ regionalHomeLocation: context });
      if (!saved) return;
      context = saved.regionalHomeLocation;
    }
    const precision = context.precision || 'region';
    const availablePrecision = context.availablePrecision || precision;
    const zoom = Number.isFinite(Number(context.zoom))
      ? Number(context.zoom)
      : this.getRegionalZoomFromPrecision(precision);

    this.regionalContext = {
      ...context,
      lat: Number(context.lat),
      lon: Number(context.lon),
      precision,
      availablePrecision,
      zoom
    };

    window.dispatchEvent(new CustomEvent('regionalContextChanged', {
      detail: { context: this.regionalContext }
    }));

    this.updateRegionalMobilityCheck(this.regionalContext);

    this.rebuildRegionalWindWatch();
    this.refreshRealtimeMeteo({
      force: this.currentLayerFilter === 'regional',
      regionalContext: this.regionalContext,
      reason: 'regional-context'
    });
    this.refreshGoodInitiatives({
      force: this.currentLayerFilter === 'regional',
      regionalContext: this.regionalContext,
      reason: 'regional-context'
    });
  }

  getRegionalDistanceKm(source = {}, target = {}) {
    const sourceLat = Number(source?.lat);
    const sourceLon = Number(source?.lon);
    const targetLat = Number(target?.lat);
    const targetLon = Number(target?.lon);

    if (!Number.isFinite(sourceLat) || !Number.isFinite(sourceLon) || !Number.isFinite(targetLat) || !Number.isFinite(targetLon)) {
      return Number.POSITIVE_INFINITY;
    }

    const toRadians = (value) => (value * Math.PI) / 180;
    const earthRadiusKm = 6371;
    const deltaLat = toRadians(targetLat - sourceLat);
    const deltaLon = toRadians(targetLon - sourceLon);
    const a = Math.sin(deltaLat / 2) ** 2
      + Math.cos(toRadians(sourceLat)) * Math.cos(toRadians(targetLat)) * Math.sin(deltaLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return earthRadiusKm * c;
  }

  formatRegionalDistance(distanceKm) {
    if (!Number.isFinite(distanceKm)) return '';
    if (distanceKm < 1) return '<1 km';
    if (distanceKm < 10) return `${distanceKm.toFixed(1)} km`;
    return `${Math.round(distanceKm)} km`;
  }

  getPointCoordinateCandidates(point = {}) {
    const coordinates = [];
    const add = (lat, lon) => {
      const numericLat = Number(lat);
      const numericLon = Number(lon);
      if (Number.isFinite(numericLat) && Number.isFinite(numericLon)) {
        coordinates.push({ lat: numericLat, lon: numericLon });
      }
    };
    const addPair = (pair) => {
      if (!Array.isArray(pair) || pair.length < 2) return;
      add(pair[0], pair[1]);
    };

    add(point.lat, point.lon);
    (Array.isArray(point.regionalState?.path) ? point.regionalState.path : point.regionalState?.path?.points || []).forEach(addPair);
    (point.regionalState?.route?.waypoints || []).forEach(point => addPair(Array.isArray(point) ? point : [point.lat, point.lon]));
    (point.regionalState?.route?.geometry || []).forEach(addPair);
    return coordinates;
  }

  getNearestDistanceToPoint(point = {}, context = {}) {
    return this.getPointCoordinateCandidates(point)
      .reduce((nearest, coordinate) => Math.min(nearest, this.getRegionalDistanceKm(coordinate, context)), Number.POSITIVE_INFINITY);
  }

  getNearestRegionalMobility(context = this.regionalContext, limitPerLayer = 1) {
    if (!context) return [];

    return REGIONAL_MOBILITY_LAYER_IDS.flatMap((layerId) => {
      return this.allPoints
        .filter(point => point?.category === layerId)
        .map(point => ({
          ...point,
          _regionalDistance: this.getNearestDistanceToPoint(point, context)
        }))
        .filter(point => Number.isFinite(point._regionalDistance))
        .sort((a, b) => {
          const distanceDelta = a._regionalDistance - b._regionalDistance;
          if (distanceDelta !== 0) return distanceDelta;
          return new Date(b.date) - new Date(a.date);
        })
        .slice(0, limitPerLayer)
        .map(point => ({
          id: point.id,
          title: point.title,
          layerId,
          distanceKm: point._regionalDistance
        }));
    });
  }

  getNearestRecordedBikeTrips(context = this.regionalContext, limit = 2) {
    if (!context) return [];

    return this.allPoints
      .filter(point => {
        const route = point?.regionalState?.route;
        const path = point?.regionalState?.path;
        return point?.category === 'bike-ways' && (
          (route && (route.profile || 'bike') === 'bike')
          || (Array.isArray(path) && path.length >= 2)
        );
      })
      .map(point => ({
        ...point,
        _regionalDistance: this.getNearestDistanceToPoint(point, context)
      }))
      .filter(point => Number.isFinite(point._regionalDistance))
      .sort((a, b) => a._regionalDistance - b._regionalDistance)
      .slice(0, limit)
      .map(point => ({
        id: point.id,
        title: point.title,
        distanceKm: point._regionalDistance
      }));
  }

  updateRegionalMobilityCheck(context = this.regionalContext) {
    if (!context) return null;

    const nearest = this.getNearestRegionalMobility(context, 1);
    const recordedBikeTrips = this.getNearestRecordedBikeTrips(context, 1);
    const nearestCharging = nearest.find(item => REGIONAL_CHARGING_LAYER_IDS.includes(item.layerId));
    const nearestBikeWay = nearest.find(item => item.layerId === 'bike-ways');
    const language = this.getCurrentUiLanguage();
    const statusParts = [];

    if (nearestCharging) {
      statusParts.push(LanguageManager.formatLabel('regional.mobilityNearestCharging', language, {
        name: nearestCharging.title,
        distance: this.formatRegionalDistance(nearestCharging.distanceKm)
      }));
    }

    if (nearestBikeWay) {
      statusParts.push(LanguageManager.formatLabel('regional.mobilityNearestBike', language, {
        name: nearestBikeWay.title,
        distance: this.formatRegionalDistance(nearestBikeWay.distanceKm)
      }));
    }

    if (recordedBikeTrips[0]) {
      statusParts.push(LanguageManager.formatLabel('regional.mobilityRecordedTrip', language, {
        name: recordedBikeTrips[0].title,
        distance: this.formatRegionalDistance(recordedBikeTrips[0].distanceKm)
      }));
    }

    this.regionalMobilityCheck = {
      context,
      nearest,
      recordedBikeTrips,
      updatedAt: new Date().toISOString()
    };

    window.dispatchEvent(new CustomEvent('regionalMobilityCheckUpdated', {
      detail: { check: this.regionalMobilityCheck }
    }));

    if (statusParts.length && this.currentLayerFilter === 'regional' && this.regionalMap?.visible) {
      this.regionalMap.setStatus(
        LanguageManager.formatLabel('regional.mobilityCheckStatus', language, { items: statusParts.join(' | ') }),
        'ready'
      );
    }

    return this.regionalMobilityCheck;
  }

  handleRegionalMapPointDraft(context = null) {
    if (!context) return;

    const normalizedContext = this.normalizeRegionalInitiativeContext({
      ...context,
      precision: context.precision || 'address',
      source: context.source || 'map-point'
    });
    this.handleRegionalContextChange(normalizedContext);
    this.openRegionalProposal({
      regionalContext: normalizedContext,
      defaultLayerId: 'community-projects'
    });
  }

  requestRegionalTopicMove() {
    if (this.currentLayerFilter !== 'regional' || !this.regionalMap?.visible) {
      return false;
    }

    const point = this.detailPanel?.currentPoint;
    if (!point || !this.isRegionalTopic(point)) {
      this.regionalMap.setAuthorMode('drag');
      this.maybeAutoLocateRegionalMode(true);
      return false;
    }

    this.focusRegionalTopic(point, { openDetail: false });
    this.regionalMap.setAuthorMode('move-topic');
    return true;
  }

  handleRegionalTopicMove(point = null, context = {}) {
    const sourcePoint = point || this.detailPanel?.currentPoint;
    const lat = Number(context.lat);
    const lon = Number(context.lon);
    if (!sourcePoint || !Number.isFinite(lat) || !Number.isFinite(lon)) {
      return false;
    }

    const updatedTopic = {
      ...sourcePoint,
      lat: Number(lat.toFixed(6)),
      lon: Number(lon.toFixed(6)),
      locationPrecision: context.precision || 'address',
      storageMeta: {
        ...(sourcePoint.storageMeta || {}),
        regionalLabel: context.label || `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
        mapPrecision: context.precision || 'address',
        mapZoom: context.zoom || sourcePoint.storageMeta?.mapZoom || ''
      }
    };

    if (!AppAccess.canModifyTopic(updatedTopic)) {
      this.detailPanel?.blockUserMutation?.('move topic coordinates');
      return false;
    }

    this.handleRegionalContextChange(this.normalizeRegionalInitiativeContext({
      ...context,
      lat: updatedTopic.lat,
      lon: updatedTopic.lon,
      precision: updatedTopic.locationPrecision,
      label: updatedTopic.storageMeta.regionalLabel,
      source: context.source || 'topic-move'
    }, updatedTopic));

    this.handleUpdateTopic(updatedTopic);
    if (this.detailPanel?.mode === 'detail') {
      this.detailPanel.show(updatedTopic);
    }
    return true;
  }

  handleRegionalTopicStateRecord(point = null, state = null) {
    const sourcePoint = point || this.detailPanel?.currentPoint;
    if (!sourcePoint || !state || typeof state !== 'object') {
      return false;
    }

    const updatedTopic = {
      ...sourcePoint,
      regionalState: state,
      storageMeta: {
        ...(sourcePoint.storageMeta || {}),
        regionalStateSavedAt: state.capturedAt || new Date().toISOString(),
        regionalRestoreMode: state.restoreMode || ''
      }
    };

    if (!AppAccess.canModifyTopic(updatedTopic)) {
      this.detailPanel?.blockUserMutation?.('save regional pathway');
      return false;
    }

    this.handleUpdateTopic(updatedTopic);
    if (
      this.detailPanel?.currentPoint
      && String(this.detailPanel.currentPoint.id) === String(sourcePoint.id)
    ) {
      this.detailPanel.currentPoint = updatedTopic;
    }
    return true;
  }

  maybeAutoLocateRegionalMode(force = false) {
    const settings = Settings.get();
    const home = RegionalLocationManager.normalize(settings.regionalHomeLocation);
    if (home) return this.applyRegionalAutoLocation(home);
    if (!settings.regionalAutoLocate) return Promise.resolve(false);
    if (!force && this.regionalContext) return Promise.resolve(false);
    if (!force && this.regionalAutoLocateRequested) return Promise.resolve(false);
    if (this.regionalAutoLocatePending) return this.regionalAutoLocatePending;

    this.regionalAutoLocateRequested = true;
    const desiredPrecision = settings.regionalLocationPrecision || 'region';

    this.regionalAutoLocatePending = (async () => {
      const ipContext = await this.fetchRegionalIpLocation(desiredPrecision);
      if (ipContext && this.isRegionalPrecisionLessThan(ipContext.precision, desiredPrecision)) {
        const browserContext = await this.fetchBrowserRegionalLocation(desiredPrecision);
        if (await this.applyRegionalAutoLocation(browserContext)) {
          return true;
        }
      }

      if (await this.applyRegionalAutoLocation(ipContext)) {
        return true;
      }

      const browserContext = await this.fetchBrowserRegionalLocation(desiredPrecision);
      return this.applyRegionalAutoLocation(browserContext);
    })().finally(() => {
      this.regionalAutoLocatePending = null;
    });

    return this.regionalAutoLocatePending;
  }

  async fetchRegionalIpLocation(desiredPrecision = 'region') {
    const sources = [
      {
        url: 'https://ipwho.is/',
        parse: (result) => ({
          lat: result?.latitude,
          lon: result?.longitude,
          city: result?.city,
          region: result?.region,
          country: result?.country,
          continent: result?.continent
        })
      },
      {
        url: 'https://ipapi.co/json/',
        parse: (result) => ({
          lat: result?.latitude,
          lon: result?.longitude,
          city: result?.city,
          region: result?.region,
          country: result?.country_name || result?.country,
          continent: this.getRegionalContinentLabel(result?.continent_code)
        })
      }
    ];

    for (const source of sources) {
      try {
        const response = await this.fetchJsonWithTimeout(source.url, 3500);
        const details = source.parse(response);
        const lat = Number(details.lat);
        const lon = Number(details.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

        const availablePrecision = this.getRegionalAvailablePrecision(details, 'country');
        const precision = this.resolveRegionalPrecision(desiredPrecision, availablePrecision);

        return {
          ...details,
          lat,
          lon,
          label: this.getRegionalContextLabel(details, precision) || 'Your area',
          availablePrecision,
          precision,
          source: 'ip-geolocation'
        };
      } catch (error) {
        console.debug('[Regional] IP auto-location failed:', source.url, error);
      }
    }

    return null;
  }

  async fetchBrowserRegionalLocation(desiredPrecision = 'region') {
    if (!navigator.geolocation?.getCurrentPosition) return null;

    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 6000,
          maximumAge: 15 * 60 * 1000
        });
      });

      const lat = Number(position.coords?.latitude);
      const lon = Number(position.coords?.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
        return null;
      }

      const details = await this.reverseGeocodeRegionalLocation(lat, lon);
      const availablePrecision = this.getRegionalAvailablePrecision(details, 'region');
      const precision = this.resolveRegionalPrecision(desiredPrecision, availablePrecision);

      return {
        ...details,
        lat,
        lon,
        label: this.getRegionalContextLabel(details, precision) || 'Your area',
        availablePrecision,
        precision,
        source: 'browser-geolocation'
      };
    } catch (error) {
      console.debug('[Regional] Browser auto-location failed:', error);
      return null;
    }
  }

  async applyRegionalAutoLocation(context = null) {
    context = RegionalLocationManager.normalize(Settings.get().regionalHomeLocation) || context;
    if (!context || !this.regionalMap) return false;

    const lat = Number(context.lat);
    const lon = Number(context.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;

    const desiredPrecision = Settings.get().regionalLocationPrecision || context.precision || 'region';
    const availablePrecision = context.availablePrecision || context.precision || 'region';
    const precision = this.resolveRegionalPrecision(desiredPrecision, availablePrecision);
    const zoom = this.getRegionalZoomFromPrecision(precision);
    const label = context.label || 'Your area';
    const normalizedContext = {
      ...context,
      lat,
      lon,
      label,
      availablePrecision,
      precision,
      zoom,
      source: context.source || 'auto-location'
    };
    this.handleRegionalContextChange(normalizedContext);
    const applyLocation = () => {
      this.regionalMap?.focusCoordinate(lat, lon, label, {
        zoom,
        source: normalizedContext.source,
        availablePrecision,
        precision,
        city: context.city || '',
        region: context.region || '',
        country: context.country || '',
        province: context.province || '',
        countryCode: context.countryCode || '',
        continent: context.continent || '',
        road: context.road || '',
        houseNumber: context.houseNumber || ''
      });
    };

    if (this.regionalMap?.map) {
      applyLocation();
    } else {
      setTimeout(applyLocation, 700);
    }

    return true;
  }

  isUserRegionalFocus(context = null) {
    const source = String(context?.source || '').trim();
    return ['preferred-location', 'search', 'manual-coordinates', 'map-point', 'topic'].includes(source);
  }

  isRegionalPrecisionLessThan(actualPrecision = 'region', desiredPrecision = 'region') {
    const precisionOrder = ['continent', 'country', 'region', 'city', 'address'];
    const actualIndex = precisionOrder.indexOf(actualPrecision);
    const desiredIndex = precisionOrder.indexOf(desiredPrecision);
    if (actualIndex === -1 || desiredIndex === -1) return false;
    return actualIndex < desiredIndex;
  }

  async reverseGeocodeRegionalLocation(lat, lon) {
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('lat', String(lat));
    url.searchParams.set('lon', String(lon));
    url.searchParams.set('addressdetails', '1');

    try {
      const result = await this.fetchJsonWithTimeout(url.toString(), 3500);
      const address = result?.address || {};

      return {
        lat,
        lon,
        city: address.city || address.town || address.village || address.municipality || address.hamlet,
        region: address.state || address.region || address.county || address.state_district,
        country: address.country,
        countryCode: address.country_code || '',
        province: address.county || address.state_district || '',
        continent: address.continent,
        road: address.road || address.pedestrian || address.cycleway,
        houseNumber: address.house_number,
        label: result?.display_name || ''
      };
    } catch (error) {
      console.debug('[Regional] Reverse geocoding failed:', error);
      return { lat, lon };
    }
  }

  async fetchJsonWithTimeout(url, timeoutMs = 3500) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timeoutId = setTimeout(() => controller?.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: controller?.signal
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return response.json();
    } finally {
      clearTimeout(timeoutId);
    }
  }

  getRegionalAvailablePrecision(details = {}, fallback = 'region') {
    if (details?.houseNumber || details?.road) return 'address';
    if (details?.city) return 'city';
    if (details?.region) return 'region';
    if (details?.country) return 'country';
    if (details?.continent) return 'continent';
    return fallback;
  }

  resolveRegionalPrecision(desiredPrecision = 'region', availablePrecision = 'region') {
    const precisionOrder = ['continent', 'country', 'region', 'city', 'address'];
    const desiredIndex = precisionOrder.indexOf(desiredPrecision);
    const availableIndex = precisionOrder.indexOf(availablePrecision);

    if (desiredIndex === -1) return availablePrecision;
    if (availableIndex === -1) return desiredPrecision;

    return precisionOrder[Math.min(desiredIndex, availableIndex)];
  }

  getRegionalContinentLabel(code = '') {
    const labels = {
      AF: 'Africa',
      AN: 'Antarctica',
      AS: 'Asia',
      EU: 'Europe',
      NA: 'North America',
      OC: 'Oceania',
      SA: 'South America'
    };

    return labels[String(code).toUpperCase()] || code || '';
  }

  getRegionalContextLabel(details = {}, precision = 'region') {
    if (!details) return 'Your area';

    const city = details.city;
    const region = details.region;
    const country = details.country;
    const continent = details.continent;
    const roadParts = [details.houseNumber, details.road].filter(Boolean).join(' ');

    switch (precision) {
      case 'continent':
        return continent || country || region || city || 'Your continent';
      case 'country':
        return country || region || city || 'Your country';
      case 'city':
        return city || region || country || 'Your city';
      case 'address':
        return roadParts || city || region || country || details.label || 'Your address';
      case 'region':
      default:
        return region || city || country || continent || 'Your area';
    }
  }

  getRegionalZoomFromPrecision(precision = 'region') {
    switch (precision) {
      case 'continent':
        return 3;
      case 'country':
        return 5;
      case 'city':
        return 10;
      case 'address':
        return 13;
      case 'region':
      default:
        return 7;
    }
  }
  
  updateFeverLayerPanel() {
    // Trigger layer panel update with fever warnings
    if (this.layerPanel) {
      this.layerPanel.updateFeverWarnings(this.feverWarnings);
    }
  }
  
  updateFeverLeftPanel(data) {
    const messagePanel = document.getElementById('fever-message-panel');
    if (!messagePanel) return;
    
    messagePanel.className = `fever-message-panel fever-level-${data.level}`;
    messagePanel.innerHTML = `
      <div class="fever-message-year">${data.year}</div>
      <div class="fever-message-text">${data.warning}</div>
    `;
  }
  
  showFeverSimulation() {
    this.feverSimulationActive = true;
    const mobile = window.matchMedia('(max-width: 768px), (pointer: coarse)').matches;
    if (mobile) this.layerPanel?.setClosed(true);
    this.detailPanel.showFeverSimulation(this.globe, { panelSize: 'middle' });
    this.firstVisitFever = false;
  }
  
  hideFeverSimulation() {
    this.feverSimulationActive = false;
    this.detailPanel.hide();
  }

  setupTextSelection() {
    const sceneControls = document.getElementById('scene-interaction-controls');
    const updateSceneSpace = () => {
      if (sceneControls && !sceneControls.hidden) {
        document.documentElement.style.setProperty('--mobile-controls-bottom', `${sceneControls.getBoundingClientRect().bottom + 12}px`);
      }
    };
    updateSceneSpace();
    window.addEventListener('resize', updateSceneSpace);
    window.addEventListener('topBarLayoutChanged', updateSceneSpace);
    if (sceneControls) {
      new ResizeObserver(updateSceneSpace).observe(sceneControls);
      new MutationObserver(updateSceneSpace).observe(sceneControls, { attributes: true, attributeFilter: ['hidden'], childList: true });
    }
    let selectionTimeout;
    let ttsButton = null;
    const escapeHtml = (value = '') => String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');

    const showTTSButton = (x, y, text) => {
      this.removeTTSButton();
      
      const selectionNode = window.getSelection()?.anchorNode;
      const selectionElement = selectionNode?.nodeType === 1 ? selectionNode : selectionNode?.parentElement;
      const sourceLanguage = selectionElement?.closest('[data-content-language]')?.dataset.contentLanguage || 'en';
      const settings = Settings.get();
      const currentLang = this.getCurrentUiLanguage(settings);
      const translationLang = LanguageManager.getLanguageInfo(settings.translationLanguage)?.code || currentLang;
      const speechLang = LanguageManager.getSpeechCode(currentLang);
      const readLabel = LanguageManager.getLabel('common.readAloud', currentLang);
      const translateReadLabel = LanguageManager.getLabel('auto.appMain.translateRead', currentLang);
      const targetLanguage = LanguageManager.getLanguageInfo(translationLang)?.nativeName || translationLang;
      const translateReadTitle = LanguageManager.formatLabel('auto.appMain.translateSelectedTextToValueThenRead', currentLang, {
        value: targetLanguage
      });
      
      ttsButton = document.createElement('div');
      ttsButton.className = 'tts-selection-button';
      ttsButton.setAttribute('role', 'toolbar');
      ttsButton.setAttribute('aria-label', 'Selected text actions');
      ttsButton.innerHTML = `
        <button type="button" class="tts-selection-action" data-tts-action="read">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M2 5L2 9L5 9L9 12L9 2L5 5L2 5Z" fill="currentColor"/>
            <path d="M11 4C12 5 12 9 11 10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
          <span>${escapeHtml(readLabel)}</span>
        </button>
        <button type="button" class="tts-selection-action translate" data-tts-action="translate" title="Show translated selected text">🌐 Translate</button>
        <button type="button" class="tts-selection-action translate" data-tts-action="translate-read" title="${escapeHtml(translateReadTitle)}">
          <span>${escapeHtml(translateReadLabel)}</span>
          <span class="tts-selection-lang">${escapeHtml(targetLanguage)}</span>
        </button>
      `;
      ttsButton.style.left = `${x}px`;
      ttsButton.style.top = `${y}px`;
      
      ttsButton.addEventListener('pointerdown', event => event.preventDefault());
      ttsButton.addEventListener('click', async (e) => {
        const actionButton = e.target.closest('[data-tts-action]');
        if (!actionButton) return;

        e.stopPropagation();
        const action = actionButton.dataset.ttsAction;
        ttsButton.querySelectorAll('button').forEach(button => {
          button.disabled = true;
        });
        ttsButton.classList.add('loading');

        const selectionTopic = selectionElement?.closest('#detail-content') && this.detailPanel?.mode === 'detail'
          ? this.detailPanel.currentPoint : null;
        await this.openReadingPopup({
          originalText: text, sourceLanguage, topic: selectionTopic,
          translate: action !== 'read', autoRead: action !== 'translate'
        });

        this.removeTTSButton();
      });
      
      document.body.appendChild(ttsButton);
      
      const viewport = window.visualViewport;
      const left = viewport?.offsetLeft || 0;
      const top = viewport?.offsetTop || 0;
      const width = viewport?.width || window.innerWidth;
      const height = viewport?.height || window.innerHeight;
      ttsButton.style.maxWidth = `${Math.max(0, width - 16)}px`;
      const bounds = ttsButton.getBoundingClientRect();
      const safeTop = Math.max(top + 8, (document.getElementById('top-bar')?.getBoundingClientRect().bottom || 0) + 8);
      ttsButton.style.left = `${Math.max(left + bounds.width / 2 + 8, Math.min(x, left + width - bounds.width / 2 - 8))}px`;
      // Prefer below the selection. Near the screen bottom, use the top of the
      // visible content rather than covering the selection or docking at the bottom.
      const preferredTop = y + bounds.height <= top + height - 8 ? Math.max(safeTop, y) : safeTop;
      ttsButton.style.top = `${Math.max(top + 8, Math.min(preferredTop, top + height - bounds.height - 8))}px`;
    };

    const updateSelection = () => {
      clearTimeout(selectionTimeout);
      
      selectionTimeout = setTimeout(() => {
        const selection = window.getSelection();
        if (!selection?.rangeCount || this.ttsVignette?.contains(selection.anchorNode)) return;
        const text = selection.toString().trim();
        
        if (text.length > 1) { // Only show for meaningful selections
          const range = selection.getRangeAt(0);
          const viewport = window.visualViewport;
          const viewportTop = viewport?.offsetTop || 0;
          const viewportBottom = viewportTop + (viewport?.height || window.innerHeight);
          const visibleRects = Array.from(range.getClientRects()).filter(rect => rect.width && rect.height && rect.bottom > viewportTop && rect.top < viewportBottom);
          const rect = visibleRects.at(-1) || range.getBoundingClientRect();
          if (!visibleRects.length && (rect.bottom <= viewportTop || rect.top >= viewportBottom)) {
            this.removeTTSButton();
            return;
          }
          // Position button near the last visible line of the selection
          const x = rect.left + (rect.width / 2);
          const y = rect.bottom + 8;
          
          showTTSButton(x, y, text);
        } else {
          this.removeTTSButton();
        }
      }, 180);
    };
    document.addEventListener('mouseup', updateSelection);
    document.addEventListener('touchend', updateSelection, { passive: true });
    document.addEventListener('selectionchange', updateSelection);
    document.addEventListener('scroll', updateSelection, { capture: true, passive: true });
    window.addEventListener('resize', updateSelection);
    window.visualViewport?.addEventListener('resize', updateSelection);
    window.visualViewport?.addEventListener('scroll', updateSelection);
    
    // Remove button when clicking elsewhere
    document.addEventListener('mousedown', (e) => {
      if (!e.target.closest('.tts-selection-button')) {
        this.removeTTSButton();
      }
    });
  }

  removeTTSButton() {
    const existing = document.querySelector('.tts-selection-button');
    if (existing) {
      existing.remove();
    }
  }

  startCarbonHistoryRead(point) {
    if(!Settings.get().ttsEnabled || !this.ttsManager) {
      this.showTTSVignette({mode:'Carbon History',topic:point,status:'Enable Read in Settings to listen.',originalText:carbonNarration(point)});
      return;
    }
    const queue=carbonQueue(this.getLayerTopicsForNavigation(point));
    const index=Math.max(0,queue.findIndex(item=>item.id===point?.id));
    if(!queue.length) return;
    this.stopCarbonHistoryRead();
    const run={queue,index,paused:false,stopped:false,started:false};
    this.carbonHistoryRead=run;
    this.playCarbonHistoryChapter(run);
  }

  stopCarbonHistoryRead() {
    this.carbonHistoryRead=null;
  }

  controlCarbonHistory(action) {
    const run=this.ttsVignetteState?.carbonRun;
    if(!run) return;
    if(action==='carbon-previous'||action==='carbon-next') {
      const index=run.index+(action==='carbon-next'?1:-1);
      if(index<0||index>=run.queue.length) return;
      this.carbonHistoryRead=null;
      this.updateTTSVignette({cancelled:true});
      this.ttsManager?.stop();
      this.carbonHistoryRead={queue:run.queue,index,paused:false,stopped:false,started:false};
      this.playCarbonHistoryChapter(this.carbonHistoryRead);
    } else if(action==='carbon-pause' && this.carbonHistoryRead===run && run.started && !run.stopped) {
      if(run.paused) {
        this.ttsManager?.resumePlayback();
        run.paused=false;
        this.startTTSHighlight();
        this.updateTTSVignette({status:'Reading timeline…'});
      } else {
        this.ttsManager?.pausePlayback();
        run.paused=true;
        this.stopTTSHighlight({clear:false});
        this.updateTTSVignette({status:'Paused'});
      }
    }
  }

  playCarbonHistoryChapter(run) {
    if(this.carbonHistoryRead!==run || this.currentLayerFilter!=='main') return;
    const topic=run.queue[run.index];
    if(!topic) {this.stopCarbonHistoryRead();return;}
    run.started=false;run.paused=false;run.stopped=false;
    this.showPointDetail(topic);
    const text=carbonNarration(topic);
    // Browser speech only for continuous playback; never start paid AI requests automatically.
    this.openReadingPopup({originalText:text,sourceLanguage:'en',topic,fullTopic:false,translate:false,autoRead:false,carbonRun:run});
  }

  async openTopicReadPopup(topic) {
    const selection = window.getSelection();
    const content = document.getElementById('detail-content');
    const selected = selection?.rangeCount && content?.contains(selection.anchorNode)
      && content.contains(selection.focusNode) ? selection.toString().trim() : '';
    if(!selected){const film=await filmTranscript(topic,Settings.get().translationLanguage||this.getCurrentUiLanguage());if(film)return this.openReadingPopup({originalText:film.text,sourceLanguage:film.language,topic,subtitleCues:film.cues,recordedAudio:film.recordedAudio,autoRead:false});}
    if(!selected){const saved=await savedTopicTranscript(topic.id,Settings.get().translationLanguage||this.getCurrentUiLanguage(),topic.id);if(saved)return this.openReadingPopup({originalText:saved.text,sourceLanguage:saved.language,topic,subtitleCues:saved.cues,sttAllowed:false,autoRead:false});}
    if(!selected&&(topic.subtitlesIndex||topic.mediaFolder)){
      try{const subtitles=await loadTopicFolderSubtitles(topic,Settings.get().translationLanguage||this.getCurrentUiLanguage());if(subtitles)return this.openReadingPopup({originalText:subtitles.text,sourceLanguage:subtitles.language,topic,subtitleCues:subtitles.cues,autoRead:false});}catch(error){console.warn('[Subtitles] Topic captions unavailable.');}
    }
    if (!selected && carbonNarration(topic)) return this.openReadingPopup({originalText:carbonNarration(topic),sourceLanguage:'en',topic,fullTopic:false});
    if (!selected && topic.topicStory?.html && topic.topicStory.enabled !== false) return this.openStoryReadingPopup(topic, topic.topicStory);
    const originalText = selected || plainTopicText([topic.title, topic.summary, topic.insight].filter(Boolean).join('. '));
    return this.openReadingPopup({
      originalText, topic, fullTopic: !selected,
      sourceLanguage: selected ? (selection.anchorNode?.nodeType === 1 ? selection.anchorNode : selection.anchorNode?.parentElement)
        ?.closest('[data-content-language]')?.dataset.contentLanguage || content.dataset.contentLanguage || topic.language || 'en' : topic.language || 'en'
    });
  }

  async openStoryReadingPopup(topic, story) {
    const settings = Settings.get();
    const sourceLanguage = LanguageManager.normalizeLanguageCode(topic?.language || 'en');
    const language = LanguageManager.normalizeLanguageCode(settings.translationLanguage || this.getCurrentUiLanguage(settings));
    const html = this.detailPanel.wrapTopicStoryHtml(story.html, {...story,language:sourceLanguage});
    this.showTTSVignette({mode:'HTML · Translate + Read', topic, originalText:TopicStoryMedia.readingText(html),
      languageLabel:LanguageManager.getLanguageInfo(language)?.nativeName || language,
      speechLang:LanguageManager.getSpeechCode(language), status:'Preparing story translation…'});
    const id = this.ttsVignetteState.id;
    this.updateTTSVignette({storySourceHtml:html,storyHtml:null,storyLanguage:language});
    try {
      let result = {html,text:TopicStoryMedia.readingText(html)};
      if (language !== sourceLanguage) result = await TopicStoryMedia.translate(html,language,
        text=>ReadTranslationService.translateText(text,language,{sourceLanguage,detectSource:false,allowFreeApi:true}),
        {isActive:()=>this.isActiveTTSVignette(id),onProgress:(done,total)=>{ if (this.isActiveTTSVignette(id)) this.updateTTSVignette({status:`Translating story ${done}/${total}…`}); }});
      if (!this.isActiveTTSVignette(id)) return;
      this.updateTTSVignette({translatedText:result.text,storyHtml:result.html,provider:language === sourceLanguage ? 'original' : 'story',
        status:result.untranslated ? `${result.untranslated} fragment(s) kept in the original language. Review the HTML preview before saving.` : 'Story ready. HTML keeps document layout and media. Read, save HTML, JSON or MP3.'});
      this.speakFromVignette(result.text,LanguageManager.getSpeechCode(language));
    } catch (error) {
      if (!this.isActiveTTSVignette(id)) return;
      this.updateTTSVignette({translatedText:TopicStoryMedia.readingText(html),storyHtml:html,storyLanguage:sourceLanguage,
        speechLang:LanguageManager.getSpeechCode(sourceLanguage),provider:'original',status:`Original HTML kept: ${error.message}`});
    }
  }

  async openReadingPopup({ originalText, sourceLanguage = 'en', targetLanguage = null, topic = null, fullTopic = false, translate = true, autoRead = true, carbonRun = null, subtitleCues = null, recordedAudio = null,sttAllowed=null,sttSource=null,sourceId=null }) {
    if (autoRead&&(topic?.carbonHistory || topic?.category === 'carbon-history')) document.querySelector('[data-carbon-history-video]')?.pause();
    const settings = Settings.get();
    const language = LanguageManager.normalizeLanguageCode(translate
      ? targetLanguage || settings.translationLanguage || this.getCurrentUiLanguage(settings) : sourceLanguage);
    const languageLabel = LanguageManager.getLanguageInfo(language)?.nativeName || language;
    this.showTTSVignette({
      mode: carbonRun ? 'Carbon History' : translate ? (autoRead ? 'Translate + Read' : 'Translate') : 'Read',
      originalText, translatedText: '', languageLabel, topic,
      status: translate ? 'Preparing translation…' : 'Preparing text…',
      speechLang: LanguageManager.getSpeechCode(language)
    });
    const id = this.ttsVignetteState.id;
    if(subtitleCues?.length)this.updateTTSVignette({subtitleCues,subtitleLanguage:sourceLanguage});
    if(recordedAudio)this.updateTTSVignette({recordedAudio});
    this.updateTTSVignette({sttAllowed:sttAllowed??Boolean(topic&&!subtitleCues?.length),sttSource,sttSourceLanguage:sourceLanguage,sttSourceId:sourceId||sttSource?.sourceId||topic?.id});
    if(carbonRun) this.updateTTSVignette({carbonRun});
    try {
      const source = LanguageManager.normalizeLanguageCode(sourceLanguage);
      const differentLanguage = source !== language;
      const editorial = translate && weatherInsightTranslation(originalText, source, language);
      const saved = translate && topic && TopicTranslations.selectionsForExport(topic).find(record =>
        record.originalText === originalText && record.language === language
        && (!differentLanguage || (record.provider !== 'original' && record.translatedText?.trim() !== originalText.trim()))
        && record.sourceRevision === topicSourceRevision(topic));
      let result;
      if(subtitleCues?.length){
        let existing=await savedTopicTranscript(topic?.id,language,sourceId||sttSource?.sourceId||topic?.id);
        if(!existing&&saved?.subtitleTrack?.language===language)existing={text:saved.translatedText,cues:saved.subtitleTrack.cues,language};
        if(!existing&&sourceLanguage!==language){existing=await filmTranscript(topic,language,{full:sourceId?.endsWith(':all')});if(!existing&&topic){const folder=await loadTopicFolderSubtitles(topic,language);if(folder?.language===language)existing=folder;}}
        let cues=existing?.cues?.length?existing.cues:subtitleCues;
        if(existing?.language===language||LanguageManager.normalizeLanguageCode(sourceLanguage)===language){result={text:existing?.text||originalText,provider:'subtitles'};}
        else {cues=await translateSubtitleCues(subtitleCues,sourceLanguage,language,(text,lg,opts)=>ReadTranslationService.translateText(text,lg,{...opts,allowFreeApi:true}),()=>this.isActiveTTSVignette(id));result={text:transcriptText(cues),provider:'subtitles-translated'};}
        if(!this.isActiveTTSVignette(id))return;
        this.updateTTSVignette({subtitleCues:cues,subtitleLanguage:language,recordedAudio:existing?.recordedAudio||(recordedAudio?.language===language?recordedAudio:null)});
      }
      else if (saved) result = { text: saved.translatedText, provider: saved.provider || 'cache' };
      else if (editorial) result = { text: editorial, provider: 'editorial' };
      else if (!translate) result = { text: originalText, provider: 'original' };
      else if (fullTopic) {
        const record = await TopicTranslations.translate(topic, language, ReadTranslationService);
        result = { text: plainTopicText([record.title, record.summary, record.insight].filter(Boolean).join('. ')), provider: record.provider };
      } else result = await ReadTranslationService.translateText(originalText, language, { sourceLanguage, allowFreeApi: true });
      if (!this.isActiveTTSVignette(id)) return;
      const unavailable = differentLanguage && (result.provider === 'original' || result.text.trim() === originalText.trim());
      const speechLang = LanguageManager.getSpeechCode(unavailable ? sourceLanguage : language);
      this.updateTTSVignette({
        translatedText: result.text, provider: result.provider, speechLang,
        status: unavailable ? 'Translation unavailable. Original text is shown.' : saved ? 'Saved text loaded. You can edit it.' : 'Ready. You can edit the text before saving or reading.'
      });
      if (unavailable) return;
      this.persistVignetteText();
      if(result.provider==='subtitles-translated')void this.persistVignetteSRT().catch(()=>{if(this.ttsVignetteState?.id===id)this.updateTTSVignette({status:'Subtitle storage unavailable. Use Save SRT.'});});
      if (carbonRun && this.carbonHistoryRead===carbonRun) this.speakFromVignette(result.text,speechLang);
      else if (autoRead) this.speakFromVignette(result.text, speechLang);
    } catch (error) {
      if (!this.isActiveTTSVignette(id)) return;
      this.updateTTSVignette({ translatedText: originalText, provider: 'original',
        speechLang: LanguageManager.getSpeechCode(sourceLanguage), status: `Translation unavailable: ${error.message}` });
    } finally { this.removeTTSButton(); }
  }

  showTTSVignette({
    mode = 'Read',
    originalText = '',
    translatedText = '',
    languageLabel = '',
    status = 'Ready',
    provider = '',
    debugLabel = '',
    debugTone = '',
    speechLang = 'en',
    topic = null
  } = {}) {
    this.removeTTSVignette({ stopAudio: true, preserveCarbonRun: mode==='Carbon History' });

    const vignette = document.createElement('div');
    vignette.className = 'tts-vignette';
    vignette.setAttribute('role', 'dialog');
    vignette.setAttribute('aria-live', 'polite');
    vignette.setAttribute('aria-label', 'Text reading controls');
    vignette.innerHTML = `
      <div class="tts-vignette-header">
        <div>
          <div class="tts-vignette-kicker"></div>
          <div class="tts-vignette-status"></div>
          <div class="tts-vignette-debug-badge" data-tts-vignette-debug></div>
        </div>
        <div class="tts-vignette-header-buttons">${renderMusicControls({compact:true})}<button type="button" class="tts-vignette-close" data-tts-vignette-action="close" aria-label="Close reading panel">&times;</button></div>
      </div>
      <div class="tts-vignette-body">
        <div class="tts-vignette-label">Original</div>
        <div class="tts-vignette-text" data-tts-vignette-original></div>
        <div class="tts-vignette-label" data-tts-vignette-translation-label>Read</div>
        <div class="tts-vignette-text translated" data-tts-vignette-translated contenteditable="plaintext-only" role="textbox" aria-multiline="true" aria-label="Editable text to read" spellcheck="true"></div>
      </div>
      <div class="tts-vignette-actions">
        <button type="button" class="tts-vignette-btn" data-tts-vignette-action="carbon-previous" aria-label="Previous chapter" hidden>⏮</button>
        <button type="button" class="tts-vignette-btn" data-tts-vignette-action="replay">Read</button>
        <button type="button" class="tts-vignette-btn" data-tts-vignette-action="carbon-pause" aria-label="Pause" hidden>⏸</button>
        <button type="button" class="tts-vignette-btn" data-tts-vignette-action="carbon-next" aria-label="Next chapter" hidden>⏭</button>
        <button type="button" class="tts-vignette-btn stop" data-tts-vignette-action="stop">Stop</button>
        <button type="button" class="tts-vignette-btn" data-tts-vignette-action="save-json" aria-label="Save JSON locally" title="Save this text in the topic JSON and future ZIP exports">💾 JSON</button>
        <button type="button" class="tts-vignette-btn" data-tts-vignette-action="stt-save" title="Transcribe speech with the configured provider and save locally. May use a paid API." hidden>Extract</button>
        <button type="button" class="tts-vignette-btn" data-tts-vignette-action="save-srt" aria-label="Save SRT" title="Download timed subtitles" hidden>💾 SRT</button>
        <button type="button" class="tts-vignette-btn" data-tts-vignette-action="save-html" title="Save story layout, translated text and media" hidden>💾 HTML</button>
        <button type="button" class="tts-vignette-btn" data-tts-vignette-action="save-mp3" aria-label="Save MP3" title="Download audio from the configured speech API" hidden>🎵 MP3</button>
      </div>
      <button type="button" class="tts-vignette-resize" aria-label="Increase reading panel height" title="Drag down to enlarge both text panes; Arrow Down to extend">⋰</button>
    `;

    const editor = vignette.querySelector('[data-tts-vignette-translated]');
    editor.addEventListener('input', () => {
      this.stopCarbonHistoryRead();
      this.ttsManager?.stop();
      this.stopTTSHighlight();
      this.updateTTSVignette({ editedText: editor.innerText, audioBlob: null, status: 'Edited. Saved on this device.' });
      this.persistVignetteText();
    });
    editor.addEventListener('blur', () => {
      if (this.ttsVignetteState) this.updateTTSVignette({ translatedText: this.ttsVignetteState.translatedText });
    });
    editor.addEventListener('paste', event => {
      event.preventDefault();
      const text = event.clipboardData?.getData('text/plain') || '';
      document.execCommand('insertText', false, text);
    });

    vignette.addEventListener('click', (event) => {
      const action = event.target.closest('[data-tts-vignette-action]')?.dataset.ttsVignetteAction;
      if (!action) return;

      if (action.startsWith('carbon-')) {
        this.controlCarbonHistory(action);
      } else if (action === 'save-json') {
        this.saveVignetteJSON();
      } else if(action==='stt-save'){
        void this.transcribeAndSaveVignette();
      } else if(action==='save-srt'){
        this.saveVignetteSRT();
      } else if (action === 'save-html') {
        this.saveVignetteHTML();
      } else if (action === 'save-mp3') {
        this.saveVignetteMP3();
      } else if (action === 'close') {
        this.removeTTSVignette({ stopAudio: true });
      } else if (action === 'stop') {
        if(this.ttsVignetteState?.carbonRun) this.ttsVignetteState.carbonRun.stopped=true;
        this.updateTTSVignette({cancelled:true});
        this.stopCarbonHistoryRead();
        this.ttsManager?.stop();
        this.stopTTSHighlight();
        this.updateTTSVignette({ status: 'Stopped', cancelled: true });
      } else if (action === 'replay') {
        const state = this.ttsVignetteState;
        if (state?.carbonRun) {
          const old=state.carbonRun;
          const index=Math.min(old.index,old.queue.length-1);
          this.carbonHistoryRead=null;
          this.updateTTSVignette({cancelled:true});
          this.ttsManager?.stop();
          this.carbonHistoryRead={queue:old.queue,index,paused:false,stopped:false,started:false};
          this.playCarbonHistoryChapter(this.carbonHistoryRead);
        } else if (state?.translatedText) {
          this.updateTTSVignette({ status: 'Reading again...', cancelled: false });
          this.speakFromVignette(state.translatedText, state.speechLang || speechLang);
        }
      }
    });

    document.body.appendChild(vignette);
    this.ttsVignette = vignette;
    this.disposeReadingPosition=mountReadingPopupPosition(vignette);
    const id = this.ttsVignetteSequence + 1;
    this.ttsVignetteSequence = id;
    this.updateTTSVignette({
      id,
      mode,
      originalText,
      translatedText,
      languageLabel,
      status,
      provider,
      debugLabel,
      debugTone,
      speechLang,
      topic,
      audioBlob: null
    });
  }

  isActiveTTSVignette(id) {
    return Boolean(this.ttsVignette && this.ttsVignetteState?.id === id && !this.ttsVignetteState.cancelled);
  }

  updateTTSVignette(update = {}) {
    if (!this.ttsVignette) return;

    const shouldRenderOriginal = Object.prototype.hasOwnProperty.call(update, 'originalText');
    const shouldRenderTranslated = Object.prototype.hasOwnProperty.call(update, 'translatedText');

    this.ttsVignetteState = {
      ...(this.ttsVignetteState || {}),
      ...update,
      ...(Object.prototype.hasOwnProperty.call(update, 'editedText') ? { translatedText: update.editedText } : {})
    };

    const state = this.ttsVignetteState;
    const run=state.carbonRun;
    for(const action of ['carbon-previous','carbon-pause','carbon-next']){
      const button=this.ttsVignette.querySelector('[data-tts-vignette-action="'+action+'"]');
      if(!button) continue;
      button.hidden=!run;
      if(!run) continue;
      button.disabled=action==='carbon-previous'?run.index<=0:action==='carbon-next'?run.index>=run.queue.length-1:!run.started||run.stopped||this.carbonHistoryRead!==run;
      if(action==='carbon-pause'){button.textContent=run.paused?'▶':'⏸';button.setAttribute('aria-label',run.paused?'Resume':'Pause');}
    }
    const editor = this.ttsVignette.querySelector('[data-tts-vignette-translated]');
    if (editor) editor.contentEditable = state.translatedText && !state.storySourceHtml && !state.carbonRun ? 'plaintext-only' : 'false';
    const htmlButton = this.ttsVignette.querySelector('[data-tts-vignette-action="save-html"]');
    if (htmlButton) { htmlButton.hidden = !state.storySourceHtml; htmlButton.disabled = !state.storyHtml; }
    if (Object.prototype.hasOwnProperty.call(update,'storyHtml') && state.storyHtml) {
      let preview = this.ttsVignette.querySelector('.tts-vignette-html-preview');
      if (!preview) { preview = document.createElement('iframe'); preview.className = 'tts-vignette-html-preview'; preview.setAttribute('sandbox',''); preview.setAttribute('referrerpolicy','no-referrer'); preview.title = 'Translated story preview'; this.ttsVignette.querySelector('.tts-vignette-body').appendChild(preview); }
      preview.srcdoc = state.storyHtml;
    }
    const jsonButton = this.ttsVignette.querySelector('[data-tts-vignette-action="save-json"]');
    if (jsonButton) { jsonButton.disabled = !state.translatedText;jsonButton.hidden=!AppAccess.isAdminMode(); }
    const sttButton=this.ttsVignette.querySelector('[data-tts-vignette-action="stt-save"]');
    if(sttButton){sttButton.hidden=!AppAccess.isAdminMode()||!state.sttAllowed||Boolean(state.subtitleCues?.length);sttButton.disabled=Boolean(state.sttBusy);}
    const mp3Button = this.ttsVignette.querySelector('[data-tts-vignette-action="save-mp3"]');
    if (mp3Button) {
      mp3Button.hidden = !AppAccess.isAdminMode() || (!state.audioBlob && !this.ttsManager?.canSaveMP3?.());
      mp3Button.disabled = !state.translatedText || Boolean(state.savingMP3);
    }
    const srtButton=this.ttsVignette.querySelector('[data-tts-vignette-action="save-srt"]');
    if(srtButton)srtButton.hidden=!AppAccess.isAdminMode()||!state.subtitleCues?.length;
    const providerLabels = {
      editorial: 'Topic translation',
      subtitles:'Existing subtitles',
      'subtitles-translated':'Translated subtitles',
      story: 'Translated story document',
      ai: 'Configured AI translation',
      csv: 'Saved UI translation',
      mymemory: 'MyMemory free translation',
      browser: 'Browser translation',
      cache: 'Cached translation',
      original: 'Original text',
      browserTts: 'Browser TTS'
    };

    this.ttsVignette.querySelector('.tts-vignette-kicker').textContent =
      state.languageLabel ? `${state.mode || 'Read'} - ${state.languageLabel}` : (state.mode || 'Read');
    this.ttsVignette.querySelector('.tts-vignette-status').textContent = (run ? Math.min(run.index+1,run.queue.length)+' / '+run.queue.length+' · ' : '')+(state.status || 'Ready');
    const debugBadge = this.ttsVignette.querySelector('[data-tts-vignette-debug]');
    if (debugBadge) {
      debugBadge.title = state.voiceTitle || '';
      debugBadge.textContent = state.debugLabel || '';
      debugBadge.dataset.tone = state.debugTone || '';
      debugBadge.hidden = !state.debugLabel;
    }
    this.ttsVignette.querySelector('[data-tts-vignette-translation-label]').textContent =
      providerLabels[state.provider] || 'Text to read';

    if (shouldRenderOriginal) {
      this.ttsVignetteState.originalTokens = this.renderTTSVignetteText(
        '[data-tts-vignette-original]',
        state.originalText || ''
      );
    }

    if (shouldRenderTranslated) {
      this.ttsVignetteState.translatedTokens = this.renderTTSVignetteText(
        '[data-tts-vignette-translated]',
        state.translatedText || 'Preparing text...'
      );
    }
  }

  renderTTSVignetteText(selector, text) {
    const container = this.ttsVignette?.querySelector(selector);
    if (!container) return [];

    const source = String(text || '');
    const tokens = this.getTTSWordTokens(source);
    container.replaceChildren();

    if (!tokens.length) {
      container.textContent = source;
      return [];
    }

    let cursor = 0;
    tokens.forEach((token, index) => {
      if (token.start > cursor) {
        container.appendChild(document.createTextNode(source.slice(cursor, token.start)));
      }

      const word = document.createElement('span');
      word.className = 'tts-vignette-word';
      word.dataset.ttsWordIndex = String(index);
      word.textContent = token.text;
      container.appendChild(word);
      cursor = token.end;
    });

    if (cursor < source.length) {
      container.appendChild(document.createTextNode(source.slice(cursor)));
    }

    return tokens;
  }

  getTTSWordTokens(text) {
    const source = String(text || '');
    const tokens = [];
    const tokenPattern = /\S+/g;
    let match;

    while ((match = tokenPattern.exec(source))) {
      tokens.push({
        text: match[0],
        start: match.index,
        end: match.index + match[0].length
      });
    }

    return tokens;
  }

  downloadVignetteFile(blob, extension, state = this.ttsVignetteState) {
    const slug = String(state.topic?.id || 'selected-text').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80);
    const language = String(state.speechLang || 'en').split('-')[0];
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slug}-${language}-v001.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  persistVignetteText(){
    const s=this.ttsVignetteState;if(!s?.originalText||!s.translatedText)return;
    try{TopicTranslations.saveSelection(s.topic||{id:'selected-text',language:'en'}, {originalText:s.originalText,translatedText:s.translatedText,language:String(s.speechLang||'en').split('-')[0],provider:s.provider,subtitleCues:s.subtitleCues,subtitleLanguage:s.subtitleLanguage});}catch{this.updateTTSVignette({status:'Browser text storage unavailable. Use Save JSON.'});}
  }

  async persistVignetteSRT(){
    const s=this.ttsVignetteState;if(!s?.subtitleCues?.length)return;
    const text=serializeSubtitles(s.subtitleCues),topicId=s.topic?.id||'selected-text',language=s.subtitleLanguage;
    const records=await listUserMedia(topicId);
    if(records.some(r=>r.kind==='reading-srt'&&r.language===language&&r.sourceId===s.sttSourceId&&r.text===text))return;
    await saveUserMedia({topicId,language,kind:'reading-srt',blob:new Blob([text],{type:'application/x-subrip'}),cues:s.subtitleCues,sourceId:s.sttSourceId,text,filename:'subtitles.srt',restore:false,deduplicate:true});
  }

  saveVignetteSRT(){
    if(!AppAccess.isAdminMode())return;const s=this.ttsVignetteState;if(!s?.subtitleCues?.length)return;
    const cues=s.subtitleCues;
    if(s.translatedText.trim()!==transcriptText(cues).trim()){this.updateTTSVignette({status:'Text edits need cue-by-cue timing before SRT export.'});return;}
    this.downloadVignetteFile(new Blob([serializeSubtitles(cues)],{type:'application/x-subrip'}),'srt',s);
  }

  async saveVignetteJSON() {
    const state = this.ttsVignetteState;
    if (!state?.translatedText) return;
    try {
      const topic = state.topic || { id: 'selected-text', title: 'Selected text', language: 'en' };
      const updated = TopicTranslations.saveSelection(topic, { originalText: state.originalText,
        translatedText: state.translatedText, language: String(state.speechLang || 'en').split('-')[0],
        provider: state.provider || 'original',subtitleCues:state.subtitleCues,subtitleLanguage:state.subtitleLanguage });
      const savedDocument=state.subtitleCues?.length ? {...updated,subtitleTrack:{language:state.subtitleLanguage,cues:state.subtitleCues}} : updated;
      const blob=new Blob([JSON.stringify(savedDocument, null, 2)], { type: 'application/json' });
      this.downloadVignetteFile(blob, 'json', state);
      if(this.ttsVignetteState?.id!==state.id)return;
      this.updateTTSVignette({ status: state.topic
        ? 'JSON saved locally. Included when this topic is exported to ZIP for Admin upload.'
        : 'JSON saved locally. Select text from a topic to include it in a topic ZIP.' });
    } catch (error) { this.updateTTSVignette({ status: `JSON save failed: ${error.message}` }); }
  }

  async transcribeAndSaveVignette(){
    if(!AppAccess.isAdminMode())return;
    const state=this.ttsVignetteState;if(!state||!state.sttAllowed||state.subtitleCues?.length||state.sttBusy)return;
    let blob,source=state.sttSource;
    if(!source?.url||source.hasSpeech===false){
      const input=document.createElement('input');input.type='file';input.accept='audio/*,video/mp4,video/webm';
      const file=await new Promise(resolve=>{input.addEventListener('change',()=>resolve(input.files[0]||null),{once:true});input.addEventListener('cancel',()=>resolve(null),{once:true});input.click();});
      if(!file||this.ttsVignetteState?.id!==state.id)return;blob=file;source=null;
    }
    const abort=new AbortController();this.updateTTSVignette({sttBusy:true,transcriptionAbort:abort,status:'Transcribing speech…'});
    try{
      const result=await transcribeSpeech({blob,source,language:source?.language||state.sttSourceLanguage||'en',signal:abort.signal});
      if(this.ttsVignetteState?.id!==state.id)return;
      const offset=source?.offset||0,cues=result.cues.map(c=>({...c,start:c.start+offset,end:c.end+offset}));
      const saved=await saveTopicTranscription({topicId:state.topic?.id||'selected-text',language:result.language,sourceId:state.sttSourceId,text:result.text,cues,provider:result.provider});
      if(!saved.saved)this.downloadVignetteFile(new Blob([JSON.stringify(saved,null,2)],{type:'application/json'}),'json',state);
      await this.openReadingPopup({originalText:result.text,sourceLanguage:result.language,topic:state.topic,subtitleCues:cues,sttAllowed:false,autoRead:false,sttSource:source,sourceId:state.sttSourceId});
      this.updateTTSVignette({status:!saved.saved?'Transcript JSON downloaded; device storage is disabled.':cues.length?'Transcript and timed subtitles saved on this device.':'Transcript saved as JSON. This provider returned no timestamps, so no SRT was invented.'});
    }catch(error){if(this.ttsVignetteState?.id===state.id&&error.name!=='AbortError')this.updateTTSVignette({status:'Transcription failed: '+error.message});}
    finally{if(this.ttsVignetteState?.id===state.id)this.updateTTSVignette({sttBusy:false,transcriptionAbort:null});}
  }

  saveVignetteHTML() {
    const state = this.ttsVignetteState;
    if (!state?.storyHtml) return;
    // Make site-local media portable; imported ZIP media are already embedded.
    const html = TopicStoryMedia.resolve(state.storyHtml,[],(path)=>path.startsWith('/assets/') ? new URL(path,window.location.origin).href : path);
    this.downloadVignetteFile(new Blob([html],{type:'text/html;charset=utf-8'}),'html', {...state,speechLang:state.storyLanguage || state.speechLang});
    this.updateTTSVignette({status:'HTML downloaded. Imported assets are embedded; remote media keep their URLs.'});
  }

  async saveVignetteMP3() {
    const state = this.ttsVignetteState;
    if (!state?.translatedText || state.savingMP3 || (!state.audioBlob&&!this.ttsManager?.canSaveMP3?.())) return;
    this.updateTTSVignette({ savingMP3: true, status: state.audioBlob?'Saving recorded MP3…':'Preparing MP3 with configured speech API…' });
    try {
      const blob = state.audioBlob || await this.ttsManager.createMP3(state.translatedText);
      if (this.ttsVignetteState?.id !== state.id || this.ttsVignetteState.translatedText !== state.translatedText) return;
      const saved=await saveUserMedia({topicId:state.topic?.id||'selected-text',language:String(state.speechLang||'en').split('-')[0],kind:'reading-audio',blob,filename:'reading.mp3',restore:false});
      if(!saved)this.downloadVignetteFile(blob, 'mp3', state);
      if(this.ttsVignetteState?.id!==state.id)return;
      this.updateTTSVignette({ audioBlob: blob, status: saved ? 'MP3 saved on this device. Included in the admin user-storage ZIP.' : 'MP3 downloaded.' });
    } catch (error) {
      if (this.ttsVignetteState?.id === state.id) this.updateTTSVignette({ status: `MP3 unavailable: ${error.message}` });
    } finally {
      if (this.ttsVignetteState?.id === state.id) this.updateTTSVignette({ savingMP3: false });
    }
  }

  speakFromVignette(text, speechLang) {
    if(this.ttsVignetteState?.topic?.carbonHistory||this.ttsVignetteState?.topic?.category==='carbon-history')document.querySelector('[data-carbon-history-video]')?.pause();
    const vignetteId = this.ttsVignetteState?.id;
    const recorded=this.ttsVignetteState?.recordedAudio;
    const useRecorded=recorded?.language===String(speechLang).split('-')[0] && plainTopicText(text).replace(/\s+/g,' ').trim()===plainTopicText(recorded.sourceText).replace(/\s+/g,' ').trim();
    const carbonRun=this.ttsVignetteState?.carbonRun;
    if(carbonRun) carbonRun.started=false;
    this.updateTTSVignette({
      translatedText: text,
      speechLang,
      status: this.ttsVignetteState?.status || 'Reading...',
      cancelled: false
    });

    console.info('[Read] Speech requested.', {
      speechLang,
      linkedSpeech: this.ttsManager?.canSaveMP3?.() || false,
      source: 'selection-vignette'
    });
    this.ttsManager?.speak(text, speechLang, {
      priority: 'manual',
      channel: 'selection',
      skipAudioCache: !useRecorded,
      recordedAudio: useRecorded?recorded:null,
      recordedOnly: Boolean(useRecorded),
      forceBrowser: Boolean(carbonRun) || !this.ttsManager?.canSaveMP3?.(),
      aiVoiceFallbackToBrowser: true,
      onAudioReady: blob => {
        if (this.ttsVignetteState?.id === vignetteId) {
          this.updateTTSVignette({ audioBlob: blob });
          const state=this.ttsVignetteState;
          void saveUserMedia({topicId:state.topic?.id||'selected-text',language:String(speechLang).split('-')[0],kind:'reading-audio',blob,filename:'reading.mp3',restore:false,sourceId:state.sttSourceId,text}).catch(()=>{this.updateTTSVignette({status:'Audio storage unavailable. Use Save MP3.'});});
        }
      },
      onStart: ({ source, voiceName, voiceLanguage } = {}) => {
        if (!this.isActiveTTSVignette(vignetteId)) return;
        if(carbonRun) carbonRun.started=true;
        this.startTTSHighlight();
        const statusBySource = {
          ai: 'Reading with linked OpenAI voice...',
          cache: 'Reading cached repo audio...',
          browser: 'Reading with browser voice...'
        };
        const labelBySource = {
          ai: 'LINKED AI TTS',
          cache: 'CACHED AUDIO',
          browser: String(voiceLanguage || speechLang).split(/[-_]/)[0].toUpperCase()
        };
        const toneBySource = {
          ai: 'paid',
          cache: 'done',
          browser: 'local'
        };
        this.updateTTSVignette({
          status: statusBySource[source] || statusBySource.browser,
          voiceTitle: voiceName ? [voiceName, voiceLanguage].join(' · ') : '',
          debugLabel: labelBySource[source] || labelBySource.browser,
          debugTone: toneBySource[source] || toneBySource.browser
        });
      },
      onBoundary: (event) => {
        if (!this.isActiveTTSVignette(vignetteId)) return;
        this.handleTTSBoundary(event.charIndex || 0);
      },
      onEnd: () => {
        if (!this.isActiveTTSVignette(vignetteId)) return;
        this.stopTTSHighlight();
        this.updateTTSVignette({
          status: 'Finished',
          debugLabel: this.ttsVignetteState.debugLabel || 'READ COMPLETE',
          debugTone: 'done'
        });
        if(carbonRun && this.carbonHistoryRead===carbonRun && this.currentLayerFilter==='main' && this.detailPanel?.currentPoint?.id===carbonRun.queue[carbonRun.index]?.id) {
          carbonRun.index++;
          if(carbonRun.index<carbonRun.queue.length) this.playCarbonHistoryChapter(carbonRun);
          else {carbonRun.index=carbonRun.queue.length-1;carbonRun.stopped=true;this.stopCarbonHistoryRead();this.updateTTSVignette({status:'Carbon History complete'});}
        }
      },
      onError: (error) => {
        if (!this.isActiveTTSVignette(vignetteId)) return;
        this.stopTTSHighlight();
        if(carbonRun) carbonRun.stopped=true;
        this.stopCarbonHistoryRead();
        console.warn('[Read Test] Browser speech failed:', error?.message || error);
        this.updateTTSVignette({
          status: `Voice unavailable: ${error?.message || 'check voice settings'}`,
          debugLabel: 'VOICE ERROR',
          debugTone: 'error'
        });
      }
    });

  }

  async openFeverMonitorPanel() {
    if (!this.globe) {
      this.showWebGLFallbackNotice();
      return;
    }
    if (this.currentLayerFilter !== 'fever') {
      this.topBar?.setLayerFilter?.('fever');
    }
    await this.enterFeverMode(this.modeTransitionToken);
    if (this.currentLayerFilter === 'fever') {
      this.showFeverSimulation();
      this.detailPanel.setPanelSize('top');
      this.detailPanel.container.querySelector('#detail-content')?.scrollTo({ top: 0 });
    }
  }

  startTTSHighlight() {
    this.stopTTSHighlight();
    this.ttsHighlightUsesBoundary = false;

    const translatedTokens = this.ttsVignetteState?.translatedTokens || [];
    if (!translatedTokens.length) return;

    let index = 0;
    const interval = Math.max(260, Math.min(650, 9000 / translatedTokens.length));
    this.highlightTTSWords(index);

    this.ttsHighlightTimer = window.setInterval(() => {
      if (this.ttsHighlightUsesBoundary) return;
      index += 1;
      if (index >= translatedTokens.length) {
        this.stopTTSHighlight({ clear: false });
        return;
      }
      this.highlightTTSWords(index);
    }, interval);
  }

  handleTTSBoundary(charIndex) {
    const translatedTokens = this.ttsVignetteState?.translatedTokens || [];
    if (!translatedTokens.length) return;

    if (!this.ttsHighlightUsesBoundary) {
      this.stopTTSHighlightTimer();
      this.ttsHighlightUsesBoundary = true;
    }

    const index = translatedTokens.findIndex(token => charIndex >= token.start && charIndex < token.end);
    this.highlightTTSWords(index >= 0 ? index : translatedTokens.length - 1);
  }

  highlightTTSWords(translatedIndex) {
    if (!this.ttsVignette || translatedIndex < 0) return;

    this.ttsVignette.querySelectorAll('.tts-vignette-word').forEach(word => {
      word.classList.remove('active', 'matched');
    });

    const translatedTokens = this.ttsVignetteState?.translatedTokens || [];
    const originalTokens = this.ttsVignetteState?.originalTokens || [];
    const translatedWord = this.ttsVignette.querySelector(
      `[data-tts-vignette-translated] .tts-vignette-word[data-tts-word-index="${translatedIndex}"]`
    );

    translatedWord?.classList.add('active');
    translatedWord?.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    if (!originalTokens.length || !translatedTokens.length) return;

    const originalIndex = Math.round(
      (translatedIndex / Math.max(1, translatedTokens.length - 1)) * Math.max(0, originalTokens.length - 1)
    );
    const originalWord = this.ttsVignette.querySelector(
      `[data-tts-vignette-original] .tts-vignette-word[data-tts-word-index="${originalIndex}"]`
    );

    originalWord?.classList.add('matched');
    originalWord?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  stopTTSHighlight({ clear = true } = {}) {
    this.stopTTSHighlightTimer();
    this.ttsHighlightUsesBoundary = false;

    if (clear && this.ttsVignette) {
      this.ttsVignette.querySelectorAll('.tts-vignette-word').forEach(word => {
        word.classList.remove('active', 'matched');
      });
    }
  }

  stopTTSHighlightTimer() {
    if (this.ttsHighlightTimer) {
      window.clearInterval(this.ttsHighlightTimer);
      this.ttsHighlightTimer = null;
    }
  }

  removeTTSVignette({ stopAudio = false, preserveCarbonRun = false } = {}) {
    this.ttsVignetteState?.transcriptionAbort?.abort();
    if(!preserveCarbonRun) this.stopCarbonHistoryRead();
    if (stopAudio) {
      if(this.ttsVignetteState) this.ttsVignetteState.cancelled=true;
      this.ttsManager?.stop();
    }

    this.stopTTSHighlight();

    if (this.ttsVignette) {
      this.disposeReadingPosition?.();
      this.ttsVignette.remove();
      this.ttsVignette = null;
      this.ttsVignetteState = null;
    }
  }

  showTranscript(text) {
    if (this.ttsVignette) {
      this.updateTTSVignette({
        translatedText: text,
        debugLabel: this.ttsVignetteState?.debugLabel || 'TRANSCRIPT',
        debugTone: this.ttsVignetteState?.debugTone || 'local'
      });
      return;
    }

    console.info('[Read Test] Transcript preview shown.', {
      mode: 'local-transcript',
      paidTts: false
    });

    // Remove existing transcript
    let transcript = document.querySelector('.tts-transcript');
    if (transcript) {
      transcript.remove();
    }
    
    // Create new transcript
    transcript = document.createElement('div');
    transcript.className = 'tts-transcript';
    transcript.innerHTML = `
      <div class="tts-transcript-badge">LOCAL TRANSCRIPT</div>
      <div class="tts-transcript-text"></div>
    `;
    transcript.querySelector('.tts-transcript-text').textContent = text;
    document.body.appendChild(transcript);
    
    // Auto-hide after 8 seconds
    setTimeout(() => {
      if (transcript && transcript.parentNode) {
        transcript.classList.add('fade-out');
        setTimeout(() => transcript.remove(), 500);
      }
    }, 8000);
  }

  initTopBar() {
    const container = document.getElementById('top-bar');
    this.topBar = new TopBar(container);
    
    // Listen for interaction mode changes
    window.addEventListener('interactionModeChanged', (e) => {
      this.setInteractionMode(e.detail.mode);
    });

    window.addEventListener('regionalMoveTopicRequested', () => {
      this.requestRegionalTopicMove();
    });

    window.addEventListener('topicFullscreenToggleRequested', () => {
      this.toggleFullscreenView();
    });
    
    window.addEventListener('expandMobileTopic', () => {
      if (this.currentLayerFilter === 'fever') this.layerPanel?.setClosed(true);
      else this.layerPanel?.setCollapsed(true);
    });
    window.addEventListener('expandMobileLayers', () => this.detailPanel?.setPanelSize('compact'));
    window.addEventListener('resize', () => {
      if (window.innerWidth <= 768 && this.detailPanel && !this.detailPanel.isCompact
        && !this.detailPanel.container.classList.contains('hidden')) {
        if (this.currentLayerFilter === 'fever') this.layerPanel?.setClosed(true);
        else this.layerPanel?.setCollapsed(true);
      }
    });
    window.addEventListener('topicReviewPackageImported', event => {
      if (!AppAccess.isAdminMode()) return;
      const topics = event.detail.topics;
      const existing = new Set(this.customPoints.map(topic => String(topic.id)));
      const additions = topics.filter(topic => !existing.has(String(topic.id))).map(topic => ({ ...topic, createdAt: topic.createdAt || new Date().toISOString() }));
      const points = [...this.customPoints, ...additions];
      const layers = [...this.customLayers];
      for (const topic of additions) {
        if (![...LAYERS, ...layers].some(layer => layer.id === topic.category)) {
          const mode = topic.regionalState || topic.regionalScope ? 'regional' : topic.isPlanet ? 'space' : topic.isFeverWarning || topic.isTippingPoint || topic.isAMOC ? 'fever' : 'main';
          layers.push({ id: topic.category, name: topic.category, icon: 'ðŸ“¥', color: '#00d4ff', enabled: false, modeTabs: [mode], createdAt: new Date().toISOString() });
        }
      }
      const status = this.detailPanel.container.querySelector('#admin-topic-export-status');
      if (!LocalStorage.saveCustomPoints(points)) {
        if (status) status.textContent = 'Browser storage is full. No topics were added.';
        return;
      }
      if (!LocalStorage.saveCustomLayers(layers)) {
        LocalStorage.saveCustomPoints(this.customPoints);
        if (status) status.textContent = 'Could not save layers. No topics were added.';
        return;
      }
      this.customPoints = points;
      this.customLayers = layers;
      this.rebuildAllLayers();
      this.rebuildAllPoints();
      this.layerPanel.updateData(this.allLayers, this.allPoints);
      this.detailPanel.updateLayers(this.allLayers);
      this.updateMarkers();
      this.updateMarkersByFilter(this.currentLayerFilter);
      if (status) status.textContent = `${additions.length} topic(s) added for review; ${topics.length - additions.length} already present.`;
    });

    let previousIdentityRole = null;
    window.addEventListener('topicIdentityChanged', () => {
      const role = GitHubAuth.user?.role || null;
      if (role === previousIdentityRole) return;
      if (role === 'super-admin' && previousIdentityRole !== role) AppAccess.setMode('admin');
      previousIdentityRole = role;
      window.dispatchEvent(new CustomEvent('adminModeChanged', { detail: AppAccess.getState() }));
    });
    window.addEventListener('localWorkspaceAction', event => {
      if (!AppAccess.can('workspace:manage')) return;
      if (event.detail === 'reset') {
        if (!confirm('Restore the default order and all locally removed layers/topics? Local drafts are kept.')) return;
        LocalWorkspace.reset(); this.refreshAdminDataViews(); return;
      }
      if (event.detail === 'export') {
        const payload = { schemaVersion: 1, scope: 'browser-workspace-only', exportedAt: new Date().toISOString(),
          workspace: LocalWorkspace.read(), layers: this.allLayers, topics: this.allPoints };
        const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
        const link = document.createElement('a'); link.href = url; link.download = 'topic-earth-local-workspace.json';
        document.body.appendChild(link); link.click(); link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    });
    // Listen for admin mode changes to update layer panel and initialize debug tools
    window.addEventListener('adminModeChanged', (e) => {
      const accessState = AppAccess.enforceProfile();
      const isAdmin = accessState.isAdminMode;
      this.applyAdminMode(isAdmin);
      this.topBar?.render?.();
      this.layerPanel?.updateData(this.allLayers, this.allPoints);
      this.detailPanel?.handleAdminModeChanged?.(isAdmin);
      if(this.ttsVignette)this.updateTTSVignette({});
      if (isAdmin) {
        this.reinitDebugTools();
      } else {
        // Hide debug bar when admin mode is disabled
        const debugContainer = document.getElementById('fever-debug-bar');
        if (debugContainer) {
          debugContainer.classList.remove('active');
        }
      }
    });
  }

  initLayerPanel() {
    const container = document.getElementById('layer-panel');
    this.layerPanel = new LayerPanel(container, this.allLayers, this.allPoints, {
      onLayerToggle: (layerId, visible) => {
        if (this.currentLayerFilter === 'regional' && this.regionalLayerPreviewActive) {
          this.cancelRegionalLayerPreview();
        }
        if (layerId === 'carbon-history' && !visible && this.detailPanel?.currentPoint?.category === 'carbon-history') {
          this.detailPanel.hide();
          this.removeTTSVignette({stopAudio:true});
        }
        if (layerId === 'janus-system') {
          if (!this.globe) return;
          this.globe.janusLayer.setVisible(visible && this.currentLayerFilter === 'space').catch((error) => {
            console.error('[Janus System] Could not load layer:', error);
            this.layerPanel.setLayerActive('janus-system', false);
            this.layerPanel.updateData(this.allLayers, this.allPoints);
          });
          return;
        }
        if (layerId === 'regional-wind-watch') {
          if (visible) this.refreshEuropeStormWarnings({force:!this.europeStormSnapshot});
          this.refreshRegionalMap();
          return;
        }
        if (layerId === 'atlantic-storms' && visible) this.refreshEuropeStormWarnings({force:!this.europeStormSnapshot});
        if (layerId === CYCLONE_LAYER_ID) {
          if (visible) this.refreshTropicalCyclones({force:!this.cycloneSnapshot});
          this.updateMarkersByFilter(this.currentLayerFilter);
          return;
        }
        if (this.handleRealtimeMeteoLayerToggle(layerId, visible)) {
          return;
        }
        if (this.handleClimateIndicatorLayerToggle(layerId, visible)) {
          return;
        }
        if (this.handleGoodInitiativeLayerToggle(layerId, visible)) {
          return;
        }

        if (layerId === 'amoc-watch') {
          if (!this.globe) return;
          console.log(`[AMOC Layer] ${visible ? 'Showing' : 'Hiding'} AMOC overlay from layer panel`);
          
          if (visible && !this.globe.inFeverMode) {
            this.globe.toggleFeverMode().then(() => {
              this.globe.setAMOCOverlayVisible(true);
            }).catch(err => {
              console.error('[AMOC] Failed to enter Fever mode:', err);
            });
          } else {
            this.globe.setAMOCOverlayVisible(visible);
          }
        } else {
          this.updateMarkersByFilter(this.currentLayerFilter);
          if (this.currentLayerFilter === 'regional') {
            this.refreshRegionalMap();
          }
        }
      },
      onPointSelect: (point) => {
        this.selectPointFromPanel(point);
      },
      onResearchOpen: (point) => {
        this.showPointResearch(point);
      },
      onNewLayer: () => {
        if (!this.isAdminMode()) {
          this.detailPanel.blockUserMutation('create layers');
          this.layerPanel.updateData(this.allLayers, this.allPoints);
          return;
        }
        this.detailPanel.showCreateLayer();
      },
      onNewTopic: (request = null) => {
        if (request?.mode === 'regional-proposal') {
          this.openRegionalProposal(request);
          return;
        }
        if (!this.isAdminMode()) {
          this.detailPanel.blockUserMutation('open the manual +Topic builder');
          this.layerPanel.updateData(this.allLayers, this.allPoints);
          return;
        }
        this.detailPanel.showCreateTopic({ ...request, mode:this.currentLayerFilter, defaultLayerId:request?.defaultLayerId, location:this.regionalContext });
      },
      onDeleteTopic: (topic) => {
        this.handleDeleteTopic(topic);
      },
      onDeleteLayer: (layer) => {
        this.handleDeleteLayer(layer);
      },
      onWorkspaceItem: ({ kind, item, operation, siblings }) => {
        if (!AppAccess.can('workspace:manage')) return;
        if (operation === 'hide') {
          if (!confirm(`Remove "${item.name || item.title}" from this browser workspace? Restore it in Super Admin settings. Published data is unchanged.`)) return;
          LocalWorkspace.hide(kind, item.id);
        } else if (operation === 'up' || operation === 'down') {
          LocalWorkspace.move(kind, item.id, operation === 'up' ? -1 : 1, siblings);
        }
        this.refreshAdminDataViews();
      }
    });
  }

  selectPointFromPanel(point) {
    if (this.hasRestorableRegionalTopicState(point)) {
      this.openRegionalTopicState(point, { openDetail: true });
      return;
    }

    if (this.currentLayerFilter === 'regional' && this.regionalMap?.visible && this.isRegionalTopic(point)) {
      this.focusRegionalTopic(point, { openDetail: true });
      return;
    }

    this.showPointDetail(point);
  }

  focusRegionalTopic(point, options = {}) {
    const shouldOpenDetail = options.openDetail !== false;
    let focused = this.currentLayerFilter === 'regional'
      && this.regionalMap?.visible
      && this.regionalMap.focusTopic(point);

    const lat = Number(point?.lat);
    const lon = Number(point?.lon);
    const hasCoordinates = Number.isFinite(lat) && Number.isFinite(lon);

    if (!focused && hasCoordinates) {
      if (this.currentLayerFilter === 'regional' && this.regionalMap?.visible) {
        focused = this.regionalMap.focusCoordinate(lat, lon, point.title || 'Topic coordinate');
      }

      if (!focused) {
        this.globe.focusOnPoint(lat, lon, this.getGlobeFocusOptions());
      }
    }

    if (shouldOpenDetail) {
      this.detailPanel?.show(point);
    }

    if (focused) {
      this.restoreRegionalTopicState(point);
    }

    return focused;
  }

  toggleFullscreenView() {
    const target = document.documentElement;
    try {
      if (!document.fullscreenElement) {
        target.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    } catch (error) {
      console.warn('[Fullscreen] Could not toggle fullscreen:', error);
    }
  }

  restoreRegionalTopicState(point = {}) {
    if (!point?.regionalState || this.currentLayerFilter !== 'regional' || !this.regionalMap?.visible) {
      return false;
    }

    return this.regionalMap.restoreTopicState(point.regionalState);
  }

  getGlobeFocusOptions() {
    const compactViewport = window.matchMedia?.('(max-width: 768px), (max-height: 650px)').matches
      || window.innerWidth <= 768
      || window.innerHeight <= 650;
    const detailOpen = document.body.classList.contains('detail-panel-open');

    return {
      preferUpperViewport: compactViewport || (detailOpen && window.innerWidth <= 1024)
    };
  }

  focusGlobePoint(point = {}) {
    if (point.hideGlobeMarker) return false;
    const lat = Number(point?.lat);
    const lon = Number(point?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
    this.globe.focusOnPoint(lat, lon, this.getGlobeFocusOptions());
    return true;
  }

  getLayerTopicsForNavigation(point = {}) {
    const layer = this.allLayers.find(item => item.id === point?.category);
    if (!layer) return [];

    return this.allPoints
      .filter(item => item && item.category === point.category && item.id && !item.isCluster && !item.isCountry)
      .filter(item => layer.ignoreRegionalRadius || this.currentLayerFilter !== 'regional' || !this.regionalContext || !Settings.get().regionalRadiusKm || RegionalLocationManager.distance(item, this.regionalContext) <= Settings.get().regionalRadiusKm)
      .slice()
      .sort((a, b) => {
        if (layer.topicOrderField) return (a[layer.topicOrderField] ?? Infinity) - (b[layer.topicOrderField] ?? Infinity);
        if (this.currentLayerFilter === 'regional' && this.regionalContext) {
          const da = RegionalLocationManager.distance(a, this.regionalContext), db = RegionalLocationManager.distance(b, this.regionalContext);
          if (da !== db) return da < db ? -1 : 1;
        }
        if (layer.id === 'space') {
          const orderDelta = (a.spaceOrder ?? Number.POSITIVE_INFINITY) - (b.spaceOrder ?? Number.POSITIVE_INFINITY);
          if (orderDelta !== 0) return orderDelta;
        }
        const dateA = new Date(a.date || 0).getTime();
        const dateB = new Date(b.date || 0).getTime();
        const safeDateA = Number.isFinite(dateA) ? dateA : 0;
        const safeDateB = Number.isFinite(dateB) ? dateB : 0;
        const dateDelta = safeDateA - safeDateB;
        if(layer.id==='carbon-history' && Boolean(a.isCarbonHistoryIntro)!==Boolean(b.isCarbonHistoryIntro)) return Number(Boolean(b.isCarbonHistoryIntro))-Number(Boolean(a.isCarbonHistoryIntro));
        const direction = layer.chronologySort === 'asc' ? 1 : -1;
        if (dateDelta !== 0) return direction * dateDelta;
        return String(a.title || '').localeCompare(String(b.title || ''));
      });
  }

  getAdjacentTopic(point = {}, direction = 'next') {
    const topics = this.getLayerTopicsForNavigation(point);
    const currentIndex = topics.findIndex(item => String(item.id) === String(point?.id));
    if (currentIndex === -1) return null;

    const offset = direction === 'previous' ? -1 : 1;
    return topics[currentIndex + offset] || null;
  }

  getRegionalTopicState(options = {}) {
    if (!this.regionalMap?.visible) return null;

    return this.regionalMap.getTopicRegionalState({
      ...options,
      activeLayers: Array.from(this.layerPanel?.getActiveLayers?.() || [])
    });
  }

  initDetailPanel() {
    const container = document.getElementById('detail-panel');
    this.detailPanel = new DetailPanel(container, this.allLayers, {
      onReadTopic: topic => this.openTopicReadPopup(topic),
      onReadCarbonHistory: topic => this.startCarbonHistoryRead(topic),
      onReadTranscript: ({ text, language, topic, cues, recordedAudio,sttAllowed,sttSource,sourceId,refresh }) => {if(refresh&&(!this.ttsVignette||!this.ttsVignetteState?.topic?.carbonHistory))return;return this.openReadingPopup({ originalText: text, sourceLanguage: language, topic, subtitleCues:cues, recordedAudio,sttAllowed,sttSource,sourceId, translate: true, autoRead: false });},
      onReadStory: (topic,story) => this.openStoryReadingPopup(topic,story),
      onRelatedTopic: id => { const point=this.allPoints.find(item=>String(item.id)===String(id)); if(point) this.selectPointFromPanel(point); },
      onExploreCarbonHistory: () => {
        this.switchLayerFilter('main');
        this.layerPanel?.setLayerActive?.('carbon-history',true);
        this.layerPanel?.updateData?.(this.allLayers,this.allPoints);
        this.updateMarkersByFilter('main');
        const first=CARBON_HISTORY_TOPICS[0]; if(first) this.selectPointFromPanel(first);
      },
      onRefreshCyclones: () => this.refreshTropicalCyclones({force:true}),
      onShow: (point) => {
        if (this.currentLayerFilter === 'regional' && this.regionalMap?.visible && this.isRegionalTopic(point)) {
          const lat = Number(point?.lat);
          const lon = Number(point?.lon);
          const hasCoordinates = Number.isFinite(lat) && Number.isFinite(lon);
          const focused = this.regionalMap.focusTopic(point)
            || (hasCoordinates && this.regionalMap.focusCoordinate(lat, lon, point.title || 'Topic coordinate'));
          if (focused) {
            this.restoreRegionalTopicState(point);
          }
          if (!focused && hasCoordinates) {
            this.globe?.focusOnPoint(lat, lon, this.getGlobeFocusOptions());
          }
        } else {
          this.focusGlobePoint(point);
        }
        // Mobile: hide layer panel when detail opens
        document.getElementById('layer-panel')?.classList.remove('mobile-hidden');
      },
      onHide: () => {
        if(this.carbonHistoryRead) this.removeTTSVignette({stopAudio:true});
        this.globe.clearCurrentTopic?.();
        this.globe.resetView();
        // Remove location marker when panel closes
        if (this.currentLocationMarker) {
          this.globe.removeLocationMarker();
          this.currentLocationMarker = null;
        }
        document.getElementById('layer-panel')?.classList.remove('mobile-hidden');
        this.layerPanel?.reopen?.();
      },
      onLayerCreate: (layer) => {
        this.handleNewLayer(layer);
      },
      onTopicCreate: (topic) => {
        this.handleNewTopic(topic);
      },
      onTopicUpdate: (topic) => {
        this.handleUpdateTopic(topic);
      },
      onTopicDelete: (topic) => {
        this.handleDeleteTopic(topic);
      },
      onCheckTopicUpdate: (topic) => {
        this.detailPanel.showNewsUpdate([topic], { topic, scoped: true });
      },
      onRegionalInitiativeAction: (point, actionRequest) => {
        this.handleRegionalInitiativeAction(point, actionRequest);
      },
      getAdjacentTopic: (point, direction) => {
        return this.getAdjacentTopic(point, direction);
      },
      onOpenLinkedTopic: (id, mode) => {
        const topic = this.allPoints.find(point => point.id === id);
        if (!topic) return;
        if (mode) this.switchLayerFilter(mode);
        this.showPointDetail(topic);
      },
      onNavigateTopic: (topic) => {
        this.showPointDetail(topic);
      },
      getRegionalTopicState: (options = {}) => {
        return this.getRegionalTopicState(options);
      }
    });
  }

  showWebGLFallbackNotice() {
    if (!this.webglUnavailable || document.getElementById('webgl-fallback-notice')) return;
    const notice = document.createElement('aside');
    notice.id = 'webgl-fallback-notice';
    notice.className = 'webgl-fallback-notice';
    notice.setAttribute('role', 'status');
    notice.innerHTML = `<div><strong>3D globe unavailable in this browser.</strong><br>
      Regional 2D maps and topic layers remain available. Check Firefox
      <code>about:support</code> → Graphics → WebGL 2, then reload to restore World, Space and Fever.</div>
      <button type="button" aria-label="Dismiss WebGL notice">×</button>`;
    notice.querySelector('button').addEventListener('click', () => notice.remove());
    document.body.appendChild(notice);
  }

  enableRegionalWebGLFallback(reason = '') {
    this.globe = null;
    window.currentGlobe = null;
    this.webglUnavailable = true;
    window.topicEarthWebglUnavailable = true;
    console.warn('[App Init] WebGL2 unavailable; enabling the independent Regional 2D map.', reason);
    const globeContainer = document.getElementById('globe-container');
    if (!this.regionalMap && globeContainer) this.initRegionalMap(globeContainer);
    this.topBar?.render?.();
    this.showWebGLFallbackNotice();
  }

  initGlobe() {
    const globeContainer = document.getElementById('globe-container');
    const isSmallScreen = window.matchMedia?.('(max-width: 768px)').matches;
    
    try {
      this.globe = new GlobeRenderer(globeContainer, {
        earthTexture: './assets/textures/main/Material.001_baseColor_1k.jpeg',
        minDistance: 1.3,
        maxDistance: isSmallScreen ? 7 : 6,
        initialDistance: isSmallScreen ? 3.15 : 2.5,
        autoRotate: true,
        rotationSpeed: Settings.get().rotationSpeed
      });
    } catch (error) {
      this.enableRegionalWebGLFallback(error.message);
      return;
    }

    if (isSmallScreen) {
      this.topBar?.setInteractionMode?.('interaction');
    }
    
    // Make globe globally accessible for fever mode
    window.currentGlobe = this.globe;
    this.globe.planetaryBoundariesOverlay=new PlanetaryBoundariesOverlay(this.globe);
    
    this.globe.markerClickCallback = (point) => {
      if (point.isCluster) {
        this.showClusterDetail(point);
      } else {
        this.showPointDetail(point);
      }
    };
    
    this.globe.countryClickCallback = (latLon) => {
      this.offerPointWeather(latLon);
      const country = getCountryFromCoordinates(latLon.lat, latLon.lon);
      if (country) {
        this.showCountryDetail(country);
      } else {
        this.showLocationInfo(latLon);
      }
    };
    
    this.globe.countryHoverCallback = (latLon, x, y) => {
      this.showCountryHover(latLon, x, y);
    };
    
    this.globe.planetClickCallback = (planetInfo) => {
      this.showPlanetDetail(planetInfo);
    };
    
    this.currentCountryTooltip = null;
    this.initRegionalMap(globeContainer);
  }

  initRegionalMap(globeContainer) {
    this.regionalMap = new RegionalMap(globeContainer, {
      onTopicSelect: (point) => this.focusRegionalTopic(point, { openDetail: true }),
      onMeteoTopicDraft: (point) => this.openMeteoTopicDraft(point),
      onLocationFocus: (context) => this.handleRegionalContextChange(context),
      onMapPointDraft: (context) => this.handleRegionalMapPointDraft(context),
      onDrawingComplete: ({ topicId, state, lat, lon }) => {
        if (['create-topic', 'edit-topic'].includes(this.detailPanel?.mode)) return;
        const topic = this.allPoints.find(point => String(point.id) === String(topicId));
        if (topic && AppAccess.canModifyTopic(topic)) {
          state.layerId = topic.category;
          this.handleRegionalTopicStateRecord(topic, state);
        } else {
          this.openRegionalProposal({ regionalContext: { lat, lon, precision: 'address', source: 'map-path' }, defaultLayerId: 'community-projects' });
        }
      },
      onTopicMove: (point, context) => this.handleRegionalTopicMove(point, context),
      onTopicRegionalStateChange: (point, state) => this.handleRegionalTopicStateRecord(point, state)
    });
  }

  openMeteoTopicDraft(point = {}) {
    if (!point) return;
    if (this.currentLayerFilter !== 'regional') {
      this.switchLayerFilter('regional', { force: true });
    }
    this.detailPanel?.showMeteoTopicDraft?.(point, {
      regionalContext: this.regionalContext || null
    });
    const lat = Number(point.lat);
    const lon = Number(point.lon);
    if (this.regionalMap?.visible && Number.isFinite(lat) && Number.isFinite(lon)) {
      this.regionalMap.focusCoordinate(lat, lon, point.title || 'Live meteo signal');
    }
  }

  updateMarkers() {
    if (!this.globe) return;
    this.globe.removeAllMarkers();
    
    const markerPoints = this.allPoints.filter(point =>
      !point.hideGlobeMarker &&
      !point.isSpaceTopic &&
      Number.isFinite(Number(point.lat)) &&
      Number.isFinite(Number(point.lon))
    );

    // Cluster dense regions
    const clustered = this.clusterPoints(markerPoints);
    
    clustered.forEach(item => {
      const layer = this.allLayers.find(l => l.id === item.category);
      if (layer) {
        this.globe.addMarker(item, layer.color, item.isCluster);
      }
    });
    
    // Apply filter if one is active
    if (this.currentLayerFilter) {
      this.updateMarkersByFilter(this.currentLayerFilter);
    }

    if (this.currentLayerFilter === 'regional' && this.regionalMap?.visible) {
      this.refreshRegionalMap();
    }
  }
  
  updateMarkersByFilter(filter) {
    if (!this.globe) return;
    // Show/hide markers based on active filter
    // Requirements:
    // - Fever mode shows all fever-related markers including 'earths-fever', 'tipping-points', 'amoc-watch',
    //   and markers flagged with isFeverWarning / isTippingPoint / isAMOC
    // - Space mode remains restricted to space markers only
    // - Main mode hides fever-only markers/overlays but otherwise respects layer toggles

    const activeLayers = this.getActiveLayersForFilter(filter);
    if (filter !== 'space') this.globe.janusLayer.setVisible(false);

    this.globe.markers.forEach(marker => {
      const category = marker.userData.category;

      if (filter === 'fever') {
        // Show fever-related markers:
        // - explicit fever categories
        // - markers that are labeled as fever warnings, tipping points, or AMOC items
        const isFeverCategory = category === 'earths-fever' || category === 'fever-scenarios' || category === 'tipping-points' || category === 'amoc-watch';
        const isFeverMarkerFlag = !!marker.userData.isFeverWarning || !!marker.userData.isTippingPoint || !!marker.userData.isAMOC;
        marker.visible = isFeverCategory || isFeverMarkerFlag;
      } else if (filter === 'space') {
        // Space mode: only show space markers
        marker.visible = category === 'space';
      } else if (filter === 'regional') {
        // Regional mode uses the 2D topic map, so hide globe markers behind it.
        marker.visible = false;
      } else {
        // Main mode: hide fever-only markers and overlays, otherwise respect layer toggles
        const isFeverOnly = category === 'earths-fever' || category === 'fever-scenarios' || category === 'tipping-points' || category === 'amoc-watch'
                            || !!marker.userData.isFeverWarning || !!marker.userData.isTippingPoint || !!marker.userData.isAMOC;
        if (isFeverOnly) {
          marker.visible = false;
        } else {
          // Respect the current tab's layer ownership and toggle state.
          const isHiddenWorldMeteo = filter === 'main'
            && category === METEO_REALTIME_LAYER_ID
            && marker.userData.visibleInWorldMeteo === false;
          const isActive = !isHiddenWorldMeteo
            && activeLayers.has(category)
            && this.layerBelongsToFilter(this.getLayerById(category), filter);
          marker.visible = isActive;
        }
      }
    });

    this.globe.updateMarkerVisibility(CYCLONE_LAYER_ID, filter === 'main' && activeLayers.has(CYCLONE_LAYER_ID));
    this.syncRealtimeMeteoLayers(filter, activeLayers);
  }
  

  getLayerById(layerId) {
    return this.allLayers.find(layer => layer.id === layerId);
  }

  handleRealtimeMeteoLayerToggle(layerId, visible) {
    if (layerId !== METEO_CLOUD_LAYER_ID && layerId !== METEO_REALTIME_LAYER_ID) {
      return false;
    }

    this.syncRealtimeMeteoLayers(this.currentLayerFilter);

    if (visible) {
      this.refreshRealtimeMeteo({ force: !this.realtimeMeteoPoints.length });
    }

    if (layerId === METEO_REALTIME_LAYER_ID) {
      this.globe?.updateMarkerVisibility(METEO_REALTIME_LAYER_ID, visible && this.currentLayerFilter === 'main');
    }

    if (this.currentLayerFilter === 'regional') {
      this.refreshRegionalMap();
    }

    return true;
  }

  handleClimateIndicatorLayerToggle(layerId, visible) {
    if (layerId !== CLIMATE_LAYER_ID) {
      return false;
    }

    if (visible) {
      this.refreshClimateIndicators({ force: !this.climateIndicatorPoints.length });
    }

    this.updateMarkersByFilter(this.currentLayerFilter);
    if (this.currentLayerFilter === 'regional') {
      this.refreshRegionalMap();
    }

    return true;
  }

  handleGoodInitiativeLayerToggle(layerId, visible) {
    const initiativeLayerIds = new Set(['good-initiatives-world', 'good-initiatives-eu', 'community-projects']);
    if (!initiativeLayerIds.has(layerId)) {
      return false;
    }

    if (visible) {
      this.refreshGoodInitiatives({ force: !this.goodInitiativePoints.length });
    }

    this.updateMarkersByFilter(this.currentLayerFilter);
    if (this.currentLayerFilter === 'regional') {
      this.refreshRegionalMap();
    }

    return true;
  }

  syncRealtimeMeteoLayers(filter = this.currentLayerFilter, activeLayers = null) {
    if (!this.globe) return;

    const active = activeLayers || this.getActiveLayersForFilter(filter);
    const inMainMode = filter === 'main';
    const cloudLayer = this.getLayerById(METEO_CLOUD_LAYER_ID);
    const showClouds = inMainMode && active.has(METEO_CLOUD_LAYER_ID);
    const showLiveMeteo = inMainMode && active.has(METEO_REALTIME_LAYER_ID);

    this.globe.setCloudLayerVisible(showClouds, cloudLayer?.renderer || {});
    this.globe.updateMarkerVisibility(METEO_REALTIME_LAYER_ID, showLiveMeteo);
  }

  rebuildRegionalWindWatch() {
    const settings=Settings.get();
    const context=RegionalLocationManager.normalize(settings.regionalHomeLocation)
      || this.regionalContext || null;
    this.regionalWindWatchPoints=buildRegionalWindWatchTopics(this.europeStormSnapshot,context);
    this.rebuildAllPoints();
    this.layerPanel?.updateData(this.allLayers,this.allPoints);
    if(this.currentLayerFilter==='regional' && this.regionalMap?.visible)
      this.refreshRegionalMap();
    return this.regionalWindWatchPoints;
  }

  startEuropeStormRefresh() {
    this.refreshEuropeStormWarnings({force:true});
    if(this.europeStormTimer)clearInterval(this.europeStormTimer);
    this.europeStormTimer=setInterval(()=>{
      if(!document.hidden && (this.currentLayerFilter==='main' && this.getActiveLayersForFilter('main').has('atlantic-storms')
        || this.currentLayerFilter==='regional' && this.getActiveLayersForFilter('regional').has('regional-wind-watch')))this.refreshEuropeStormWarnings();
    },15*60*1000);
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden && (this.currentLayerFilter==='main' && this.getActiveLayersForFilter('main').has('atlantic-storms')
        || this.currentLayerFilter==='regional' && this.getActiveLayersForFilter('regional').has('regional-wind-watch')))this.refreshEuropeStormWarnings();
    });
  }

  async refreshEuropeStormWarnings({force=false}={}) {
    if(this.europeStormRefreshPromise)return this.europeStormRefreshPromise;
    if(!force && Date.now()-this.europeStormLastFetchTime<15*60*1000)return this.europeStormSnapshot;
    this.europeStormRefreshPromise=fetchEuropeStormTopics().then(({snapshot,points})=>{
      this.europeStormSnapshot=snapshot;
      this.europeStormPoints=points;
      this.regionalWindWatchPoints=buildRegionalWindWatchTopics(snapshot,RegionalLocationManager.normalize(Settings.get().regionalHomeLocation)||this.regionalContext);
      this.europeStormLastFetchTime=Date.now();
      this.rebuildAllPoints();
      this.layerPanel?.updateData(this.allLayers,this.allPoints);
      this.updateMarkers();
      if(this.currentLayerFilter==='regional')this.refreshRegionalMap();
      return snapshot;
    }).catch(error=>{
      console.warn('[European storm watch] Official warning feed unavailable:',error);
      return this.europeStormSnapshot;
    }).finally(()=>{this.europeStormRefreshPromise=null});
    return this.europeStormRefreshPromise;
  }

  startCycloneRefresh() {
    try {
      const saved=window.localStorage.getItem('topicEarthCyclonesV1');
      if (saved) { this.cycloneSnapshot=validateCycloneSnapshot(JSON.parse(saved)); this.cycloneSnapshot.storms=this.cycloneSnapshot.storms.map(storm=>({...storm,sourceUnavailable:true})); }
    } catch { this.cycloneSnapshot=null; }
    this.refreshTropicalCyclones({force:true});
    if (this.cycloneRefreshTimer) window.clearInterval(this.cycloneRefreshTimer);
    this.cycloneRefreshTimer=window.setInterval(()=>{
      if (!document.hidden && this.currentLayerFilter === 'main' && this.getActiveLayersForFilter('main').has(CYCLONE_LAYER_ID)) this.refreshTropicalCyclones();
    },10*60*1000);
    document.addEventListener('visibilitychange',()=>{
      if (!document.hidden && this.currentLayerFilter === 'main' && this.getActiveLayersForFilter('main').has(CYCLONE_LAYER_ID)) this.refreshTropicalCyclones();
    });
  }

  async refreshTropicalCyclones({force=false}={}) {
    if (this.cycloneRefreshPromise) return this.cycloneRefreshPromise;
    if (!force && this.cycloneSnapshot && Date.now()-this.cycloneLastFetchTime < 10*60*1000) return this.cycloneSnapshot;
    this.cycloneRefreshPromise=fetchLiveCyclones({previous:this.cycloneSnapshot}).then(snapshot=>{
      this.cycloneSnapshot=snapshot; this.cycloneLastFetchTime=Date.now();
      this.cyclonePoints=buildCycloneTopics(snapshot);
      window.topicEarthCycloneSnapshot=snapshot;
      try { window.localStorage.setItem('topicEarthCyclonesV1',JSON.stringify(snapshot)); } catch { /* Public last-good cache is optional. */ }
      this.rebuildAllPoints(); this.layerPanel?.updateData(this.allLayers,this.allPoints); this.detailPanel?.updateLayers?.(this.allLayers);
      this.updateMarkers();
      if (this.detailPanel?.mode === 'detail' && this.detailPanel.currentPoint?.category === CYCLONE_LAYER_ID) {
        const current=this.cyclonePoints.find(point=>point.id===this.detailPanel.currentPoint.id);
        if (current) this.detailPanel.show(current);
        else this.detailPanel.show({...this.detailPanel.currentPoint,cyclone:{...this.detailPanel.currentPoint.cyclone,stale:true},summary:'This system is no longer present in the latest active feed. Last report retained for this open topic.',topicStory:{enabled:true,title:'Tracking ended',themeMode:'world',html:'<article><h1>Tracking ended</h1><p>This system is no longer in the current agency feed. Its previous location must not be treated as a current position. Open the Cyclone watch sources topic for current systems.</p></article>'}});
      }
      return snapshot;
    }).catch(error=>{ console.error('[Cyclones] Refresh failed:',error); return null; }).finally(()=>{this.cycloneRefreshPromise=null;});
    return this.cycloneRefreshPromise;
  }

  startMeteoRefresh() {
    clearInterval(this.meteoRefreshTimer);
    this.meteoRefreshTimer=setInterval(()=>{
      if(document.hidden)return;
      const active=this.getActiveLayersForFilter(this.currentLayerFilter);
      if(active.has(METEO_REALTIME_LAYER_ID)||active.has(METEO_CLOUD_LAYER_ID)) this.refreshRealtimeMeteo({reason:'scheduled-screening'});
    },15*60*1000);
  }

  async refreshRealtimeMeteo(options = {}) {
    const active = this.layerPanel?.getActiveLayers?.() || new Set();
    const wantsMeteo = active.has(METEO_CLOUD_LAYER_ID) || active.has(METEO_REALTIME_LAYER_ID);
    const shouldRefresh = wantsMeteo || options.force || options.launchAuto || this.currentLayerFilter === 'regional';
    if (!shouldRefresh) return null;

    const now = Date.now();
    const maxAge = 15 * 60 * 1000;
    if (!options.force && this.meteoRealtimeStatus && now - this.meteoLastFetchTime < maxAge) {
      this.syncRealtimeMeteoLayers();
      return this.meteoRealtimeStatus;
    }

    if (this.meteoRefreshPromise) {
      return this.meteoRefreshPromise;
    }

    this.meteoRefreshPromise = Promise.resolve().then(async () => {
      const regionalContext = options.regionalContext
        || this.regionalContext
        || (Settings.get().regionalAutoLocate
          ? await this.fetchRegionalIpLocation(Settings.get().regionalLocationPrecision || 'region').catch(() => null)
          : null);

      return fetchRealtimeMeteoSnapshot({
        regionalContext,
        pastHours: options.pastHours || 12,
        forecastHours: options.forecastHours || 36
      });
    })
      .then(snapshot => {
        this.meteoRealtimeStatus = snapshot;
        this.meteoLastFetchTime = Date.now();
        this.realtimeMeteoPoints = snapshot.points || [];
        window.topicEarthMeteoSnapshot = snapshot;
        window.topicEarthWorldMeteoWatch = snapshot.worldMeteoWatch || null;

        const cloudLayer = this.getLayerById(METEO_CLOUD_LAYER_ID);
        this.globe?.updateCloudLayer(snapshot.cloudSamples || [], cloudLayer?.renderer || {});
        this.rebuildAllPoints();
        this.layerPanel?.updateData(this.allLayers, this.allPoints);
        this.detailPanel?.updateLayers?.(this.allLayers);
        this.updateMarkers();
        this.syncRealtimeMeteoLayers();
        if (this.currentLayerFilter === 'regional') this.refreshRegionalMap();

        if (window.TOPIC_EARTH_DEBUG === true) console.debug(`[Meteo] Loaded ${snapshot.livePoints?.length || 0} ${snapshot.live ? 'realtime' : 'fallback'} meteo samples and ${snapshot.eventPoints?.length || 0} auto event(s)`);
        return snapshot;
      })
      .catch(error => {
        console.error('[Meteo] Could not refresh realtime meteo layer:', error);
        return null;
      })
      .finally(() => {
        this.meteoRefreshPromise = null;
      });

    return this.meteoRefreshPromise;
  }

  startClimateIndicatorRefresh() {
    if (this.climateIndicatorTimer) return;
    const refresh = () => { if (!document.hidden) this.refreshClimateIndicators({ launchAuto: true }); };
    this.climateIndicatorTimer = window.setInterval(refresh, 60 * 60 * 1000);
    document.addEventListener('visibilitychange', refresh);
  }

  async refreshClimateIndicators(options = {}) {
    const active = this.layerPanel?.getActiveLayers?.() || new Set();
    const wantsClimate = active.has(CLIMATE_LAYER_ID);
    const shouldRefresh = wantsClimate || options.force || options.launchAuto;
    if (!shouldRefresh) return null;

    const now = Date.now();
    const maxAge = 6 * 60 * 60 * 1000;
    if (!options.force && this.climateIndicatorStatus && now - this.climateIndicatorLastFetchTime < maxAge) {
      return this.climateIndicatorStatus;
    }

    if (this.climateIndicatorRefreshPromise) {
      return this.climateIndicatorRefreshPromise;
    }

    this.climateIndicatorRefreshPromise = fetchClimateIndicatorSnapshot()
      .then(snapshot => {
        const points = snapshot.points || [];
        const co2Id = 'climate-noaa-co2-mauna-loa';
        const storageKey = 'topicEarthLastNoaaCo2V1';
        const fresh = points.find(point => point.id === co2Id);
        if (fresh) {
          try { localStorage.setItem(storageKey, JSON.stringify(fresh)); } catch { /* storage optional */ }
        } else {
          let previous = this.climateIndicatorPoints.find(point => point.id === co2Id);
          if (!previous) { try { previous = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch { /* storage optional */ } }
          if (previous?.id === co2Id && Number.isFinite(previous.climateIndicator?.value) && previous.climateIndicator.value > 0) {
            const note = ' Last successful NOAA retrieval: ' + String(previous.updatedAt).slice(0, 10) + '. Source currently unavailable; retained measurement.';
            points.push({...previous, title: previous.title.replace(/ · cached$/, '') + ' · cached', summary: previous.summary.split(' Last successful NOAA retrieval:')[0] + note, confidence:'cached', stale:true});
          }
        }
        this.climateIndicatorStatus = snapshot;
        this.climateIndicatorLastFetchTime = Date.now();
        this.climateIndicatorPoints = points;
        window.topicEarthClimateIndicatorSnapshot = snapshot;

        this.rebuildAllPoints();
        this.layerPanel?.updateData(this.allLayers, this.allPoints);
        this.detailPanel?.updateLayers?.(this.allLayers);
        this.updateMarkers();

        if (this.detailPanel?.mode === 'detail' && this.detailPanel.currentPoint?.id === 'climate-noaa-co2-mauna-loa') {
          const current = points.find(point => point.id === 'climate-noaa-co2-mauna-loa');
          if (current) this.detailPanel.show(current);
        }
        if (window.TOPIC_EARTH_DEBUG === true) console.debug(`[Climate Indicators] Loaded ${snapshot.points?.length || 0} ${snapshot.sourceStatus || 'runtime'} climate signal(s)`);
        if (Array.isArray(snapshot.errors) && snapshot.errors.length) {
          console.warn('[Climate Indicators] Source warnings:', snapshot.errors);
        }
        return snapshot;
      })
      .catch(error => {
        console.error('[Climate Indicators] Could not refresh climate indicator layer:', error);
        return null;
      })
      .finally(() => {
        this.climateIndicatorRefreshPromise = null;
      });

    return this.climateIndicatorRefreshPromise;
  }

  async refreshGoodInitiatives(options = {}) {
    const active = this.layerPanel?.getActiveLayers?.() || new Set();
    const wantsInitiatives = active.has('good-initiatives-world')
      || active.has('good-initiatives-eu')
      || active.has('community-projects');
    const shouldRefresh = wantsInitiatives || options.force || options.launchAuto || this.currentLayerFilter === 'regional';
    if (!shouldRefresh) return null;

    const now = Date.now();
    const maxAge = 6 * 60 * 60 * 1000;
    if (!options.force && this.goodInitiativeStatus && now - this.goodInitiativeLastFetchTime < maxAge) {
      return this.goodInitiativeStatus;
    }

    const snapshot = fetchGoodInitiativesSnapshot({
      regionalContext: options.regionalContext || this.regionalContext
    });

    this.goodInitiativeStatus = snapshot;
    this.goodInitiativeLastFetchTime = Date.now();
    this.goodInitiativePoints = snapshot.points || [];
    window.topicEarthGoodInitiativesSnapshot = snapshot;

    this.rebuildAllPoints();
    this.layerPanel?.updateData(this.allLayers, this.allPoints);
    this.detailPanel?.updateLayers?.(this.allLayers);
    this.updateMarkers();
    if (this.currentLayerFilter === 'regional') {
      this.refreshRegionalMap();
    }

    console.log(`[Good Initiatives] Loaded ${snapshot.points?.length || 0} ${snapshot.sourceStatus || 'runtime'} source-watch signal(s)`);
    return snapshot;
  }

  clusterPoints(points) {
    // Globe is for world/country intelligence, not dense local events
    // Cluster only when events truly overlap at world/country scale
    const CLUSTER_THRESHOLD = 2.0; // degrees of separation (larger area, less aggressive clustering)
    const MIN_CLUSTER_SIZE = 5; // minimum points to form a cluster (require more events)
    
    const clusters = [];
    const processed = new Set();
    
    points.forEach((point, i) => {
      if (processed.has(i)) return;
      if (point.isTropicalCyclone || point.isRealtimeMeteo || point.isEuropeanWindWarning || point.isAtlanticStorm) { clusters.push(point); processed.add(i); return; }
      
      // Find nearby points
      const nearby = [point];
      const nearbyIndices = [i];
      
      points.forEach((other, j) => {
        if (i === j || processed.has(j)) return;
        if (point.category !== other.category) return;
        
        const dist = Math.sqrt(
          Math.pow(point.lat - other.lat, 2) + 
          Math.pow(point.lon - other.lon, 2)
        );
        
        if (dist < CLUSTER_THRESHOLD) {
          nearby.push(other);
          nearbyIndices.push(j);
        }
      });
      
      if (nearby.length >= MIN_CLUSTER_SIZE) {
        // Create cluster
        const avgLat = nearby.reduce((sum, p) => sum + p.lat, 0) / nearby.length;
        const avgLon = nearby.reduce((sum, p) => sum + p.lon, 0) / nearby.length;
        
        clusters.push({
          id: `cluster_${i}`,
          lat: avgLat,
          lon: avgLon,
          category: point.category,
          country: point.country,
          region: point.region,
          title: `${nearby.length} events`,
          isCluster: true,
          count: nearby.length,
          points: nearby
        });
        
        nearbyIndices.forEach(idx => processed.add(idx));
      } else {
        // Single point
        clusters.push(point);
        processed.add(i);
      }
    });
    
    return clusters;
  }

  handleNewLayer(layer) {
    if (!AppAccess.can('layer:create')) {
      console.warn('[Layer Create] Blocked create outside admin mode:', layer?.id || layer?.name || 'unknown layer');
      return;
    }

    this.customLayers.push({ ...layer, createdAt: layer.createdAt || new Date().toISOString() });
    LocalStorage.saveCustomLayers(this.customLayers);
    this.rebuildAllLayers();
    
    // Update UI
    this.layerPanel.updateData(this.allLayers, this.allPoints);
    this.updateRegionalMobilityCheck(this.regionalContext);
    this.detailPanel.updateLayers(this.allLayers);
  }

  rebuildAllLayers() {
    this.allLayers = LocalWorkspace.visibleLayers([...LAYERS, ...this.customLayers]);
    return this.allLayers;
  }

  persistCustomPoints(context = 'topics') {
    const saved = LocalStorage.saveCustomPoints(this.customPoints);
    if (!saved) {
      alert(`Browser storage could not save ${context}. Download an admin package now, then reduce embedded media before adding more topics.`);
    }
    return saved;
  }

  handleNewTopic(topic) {
    if (!AppAccess.canSaveTopic(topic)) {
      console.warn('[Topic Create] Blocked create outside admin mode:', topic?.id || topic?.title || 'unknown topic');
      return;
    }

    topic = { ...topic, createdAt: topic.createdAt || new Date().toISOString() };
    this.customPoints.push(topic);
    this.persistCustomPoints('the new topic');
    this.rebuildAllPoints();
    
    // Ensure the topic's layer is active (UI)
    this.layerPanel.activatLayer(topic.category);
    
    // Update UI
    this.layerPanel.updateData(this.allLayers, this.allPoints);
    
    // If this is AMOC topic, do overlay logic instead of adding markers
    if (topic.isAMOC || topic.category === 'amoc-watch') {
      // Do not add markers for AMOC canonical topic; enable AMOC overlay
      console.log('[AMOC] Enabling overlay for saved AMOC topic');
      this.globe.setAMOCOverlayVisible(true);
    } else {
      // Add markers and update visibility for regular topics
      this.updateMarkers();
      this.updateMarkersByFilter(this.currentLayerFilter);
    }
    
      const shouldRevealRegional = AppAccess.isRegionalProposalTopic(topic)
        || this.hasRestorableRegionalTopicState(topic)
        || (this.currentLayerFilter === 'regional' && this.isRegionalTopic(topic));
      if (shouldRevealRegional) {
        this.revealRegionalTopic(topic);
      } else if (this.currentLayerFilter === 'regional' && this.regionalMap?.visible && this.isRegionalTopic(topic)) {
      this.refreshRegionalMap(true);
      this.focusRegionalTopic(topic, { openDetail: false });
    } else if (topic.lat && topic.lon && !isNaN(topic.lat) && !isNaN(topic.lon)) {
      this.focusGlobePoint(topic);
    }
    this.showPointDetail(topic);
  }

  handleDeleteTopic(topic) {
    if (!AppAccess.canDeleteTopic(topic)) {
      console.warn('[Topic Delete] Blocked delete outside admin mode:', topic?.id || topic?.title || 'unknown topic');
      return;
    }

    const index = this.customPoints.findIndex(point => String(point.id) === String(topic?.id));
    if (index === -1) {
      alert('Only browser/custom topics can be removed in this phase. Built-in app topics are protected.');
      return;
    }

    const title = topic.title || 'this topic';
    if (!confirm(`Remove "${title}" from this browser workspace?`)) return;

    this.customPoints.splice(index, 1);
    this.persistCustomPoints('the topic removal');
    this.refreshAdminDataViews();

    if (String(this.detailPanel.currentPoint?.id) === String(topic.id)) {
      this.detailPanel.hide();
    }
  }

  handleDeleteLayer(layer) {
    if (!AppAccess.can('layer:delete')) {
      console.warn('[Layer Delete] Blocked delete outside admin mode:', layer?.id || layer?.name || 'unknown layer');
      return;
    }

    const layerIndex = this.customLayers.findIndex(item => item.id === layer?.id);
    if (layerIndex === -1) {
      alert('Only custom browser layers can be removed in this phase. Built-in app layers are protected.');
      return;
    }

    const topicCount = this.customPoints.filter(point => point.category === layer.id).length;
    const topicText = topicCount === 1 ? '1 browser topic' : `${topicCount} browser topics`;
    const message = topicCount > 0
      ? `Remove custom layer "${layer.name}" and ${topicText} inside it?`
      : `Remove custom layer "${layer.name}"?`;
    if (!confirm(message)) return;

    this.customLayers.splice(layerIndex, 1);
    this.customPoints = this.customPoints.filter(point => point.category !== layer.id);
    LocalStorage.saveCustomLayers(this.customLayers);
    this.persistCustomPoints('the layer removal');
    this.layerPanel.activeLayers.delete(layer.id);
    this.layerPanel.expandedLayers.delete(layer.id);
    this.refreshAdminDataViews();

    if (this.detailPanel.currentPoint?.category === layer.id) {
      this.detailPanel.hide();
    }
  }

  refreshAdminDataViews() {
    this.rebuildAllLayers();
    this.rebuildAllPoints();
    this.layerPanel.updateData(this.allLayers, this.allPoints);
    this.detailPanel.updateLayers(this.allLayers);
    this.updateMarkers();
    this.updateMarkersByFilter(this.currentLayerFilter);
    this.updateRegionalMobilityCheck(this.regionalContext);
    if (this.currentLayerFilter === 'regional') {
      this.refreshRegionalMap(true);
    }
  }

  handleUpdateTopic(topic) {
    if (!AppAccess.canModifyTopic(topic)) {
      console.warn('[Topic Update] Blocked update outside admin mode:', topic?.id || topic?.title || 'unknown topic');
      return;
    }

    const previous = this.allPoints.find(point => String(point.id) === String(topic.id));
    if (previous?.createdAt) topic = { ...topic, createdAt: previous.createdAt };

    // Check if it's a tipping point topic
    if (topic.isTippingPoint && topic.boundary) {
      console.log(`[Tipping] Updating tipping topic: ${topic.id} (boundary: ${topic.boundary})`);
      
      // Update canonical boundary data if milestone data changed
      if (topic.scenarios) {
        const boundary = TIPPING_BOUNDARIES[topic.boundary];
        if (boundary) {
          // Merge topic scenario data into canonical boundary
          Object.keys(topic.scenarios).forEach(scenario => {
            if (!boundary.scenarios[scenario]) {
              boundary.scenarios[scenario] = {};
            }
            Object.assign(boundary.scenarios[scenario], topic.scenarios[scenario]);
          });
          console.log(`[Tipping] Updated canonical boundary data for ${topic.boundary}`);
        }
      }
      
      // Update in TIPPING_POINT_TOPICS
      const tippingIndex = TIPPING_POINT_TOPICS.findIndex(p => p.id === topic.id);
      if (tippingIndex !== -1) {
        TIPPING_POINT_TOPICS[tippingIndex] = topic;
      }
      
      // Store in custom points for persistence
      const customIndex = this.customPoints.findIndex(p => p.id === topic.id);
      if (customIndex !== -1) {
        this.customPoints[customIndex] = topic;
      } else {
        this.customPoints.push(topic);
      }
      this.persistCustomPoints('the tipping topic update');
      this.rebuildAllPoints();
      
      // Force tipping overlay update to reflect changes
      if (this.globe.inFeverMode) {
        const currentYear = this.globe.getFeverCurrentYear();
        const progress = this.globe.getFeverProgress();
        this.globe.updateTippingOverlay(currentYear, this.globe.feverYears[this.globe.feverCurrentIndex], progress);
        console.log(`[Tipping] Forced overlay update after boundary edit`);
      }
    }
    // Check if it's a fever warning topic
    else if (topic.isFeverWarning) {
      // Update in FEVER_TOPICS if it's an original fever topic
      const feverIndex = FEVER_TOPICS.findIndex(p => p.id === topic.id);
      if (feverIndex !== -1) {
        FEVER_TOPICS[feverIndex] = topic;
      }
      // Also store in custom points for persistence
      const customIndex = this.customPoints.findIndex(p => p.id === topic.id);
      if (customIndex !== -1) {
        this.customPoints[customIndex] = topic;
      } else {
        this.customPoints.push(topic);
      }
      this.persistCustomPoints('the fever topic update');
      this.rebuildAllPoints();
      
      // Update in fever warnings storage for layer panel access
      try {
        const feverWarnings = JSON.parse(localStorage.getItem('euroearth_fever_warnings') || '{}');
        const key = `${topic.year}_${topic.scenario}`;
        feverWarnings[key] = topic;
        localStorage.setItem('euroearth_fever_warnings', JSON.stringify(feverWarnings));
        
        // Notify layer panel to refresh fever warnings
        const warnings = Object.values(feverWarnings);
        if (this.layerPanel) {
          this.layerPanel.updateFeverWarnings(warnings);
        }
      } catch (error) {
        console.error('Error updating fever warnings:', error);
      }
    } else {
      // Find and update the topic in customPoints
      const index = this.customPoints.findIndex(p => p.id === topic.id);
      if (index !== -1) {
        const oldTopic = this.customPoints[index];
        const coordsChanged = oldTopic.lat !== topic.lat || oldTopic.lon !== topic.lon;
        
        this.customPoints[index] = topic;
        this.persistCustomPoints('the topic update');
        this.rebuildAllPoints();
      } else {
        this.customPoints.push({
          ...topic,
          isCustom: true,
          originalTopicId: topic.originalTopicId || topic.id,
          originalTitle: topic.originalTitle || topic.title || ''
        });
        this.persistCustomPoints('the topic update');
        this.rebuildAllPoints();
      }
    }
    
    // Common update logic
    const allIndex = this.allPoints.findIndex(p => p.id === topic.id);
    if (allIndex !== -1) {
      const oldTopic = this.allPoints[allIndex];
      const coordsChanged = oldTopic.lat !== topic.lat || oldTopic.lon !== topic.lon;
      this.allPoints[allIndex] = topic;
      
      // Update UI and globe
      this.layerPanel.updateData(this.allLayers, this.allPoints);
      this.updateRegionalMobilityCheck(this.regionalContext);
      
      // If coordinates changed, force marker re-render
      if (coordsChanged) {
        this.updateMarkers();
      }
      
      this.globe.setAMOCOverlayVisible(
        this.currentLayerFilter === 'fever' && this.getActiveLayersForFilter('fever').has('amoc-watch')
      );
      this.updateMarkersByFilter(this.currentLayerFilter);
      
      // Focus on updated point
      const shouldRevealRegional = AppAccess.isRegionalProposalTopic(topic)
        || this.hasRestorableRegionalTopicState(topic)
        || (this.currentLayerFilter === 'regional' && this.isRegionalTopic(topic));
      if (shouldRevealRegional) {
        this.revealRegionalTopic(topic);
      } else if (topic.lat && topic.lon && !isNaN(topic.lat) && !isNaN(topic.lon)) {
        this.focusGlobePoint(topic);
      }
    }
  }

  showPointDetail(point) {
    if(this.carbonHistoryRead && point?.id!==this.carbonHistoryRead.queue[this.carbonHistoryRead.index]?.id) this.removeTTSVignette({stopAudio:true});
    // Keep the selected forest-loss example open while it is inspected.
    if (point.isFeverLandCover && this.globe?.inFeverMode) this.globe.pauseFeverLoop();
    if (point.isSpaceTopic || point.solarSystemObject) {
      if (!this.globe) {
        this.detailPanel.show(point);
        return;
      }
      const showAndFocusSpaceObject = () => {
        this.detailPanel.show(point);
        if (point.isJanus) {
          this.layerPanel.setLayerActive('janus-system', true);
          this.layerPanel.updateData(this.allLayers, this.allPoints);
          this.globe.janusLayer.setVisible(true).catch(error => console.error('[Janus System]', error));
          return;
        }
        if (this.globe.janusLayer.requested) {
          this.layerPanel.setLayerActive('janus-system', false);
          this.layerPanel.updateData(this.allLayers, this.allPoints);
          this.globe.janusLayer.setVisible(false);
        }
        setTimeout(() => {
          const focused = this.globe.focusSolarSystemObject?.(point.solarSystemObject || point.planetData?.name || point.title);
          if (!focused) {
            console.warn('[Space] Could not focus solar-system object:', point.solarSystemObject || point.title);
          }
        }, 0);
      };

      if (!this.globe.inSolarSystemView) {
        this.globe.loadSolarSystem()
          .then(() => {
            if (!this.globe.inSolarSystemView) {
              this.globe.transitionToSolarSystem();
              setTimeout(showAndFocusSpaceObject, 2700);
            } else {
              showAndFocusSpaceObject();
            }
          })
          .catch(error => {
            console.error('[Space] Failed to load solar-system object topic:', error);
            this.detailPanel.show(point);
          });
      } else {
        showAndFocusSpaceObject();
      }
      return;
    }

    if (
      Number.isFinite(Number(point?.lat))
      && Number.isFinite(Number(point?.lon))
      && !point?.isCluster
    ) {
      this.globe.setCurrentTopic?.(point);
    }

    if (point?.isTippingPoint && point.boundary) {
      this.updateLogoBoundarySignal(point.boundary);
    }

    // AMOC topic: ensure Fever mode, show monitoring and enable AMOC overlay
    if (point.isAMOC) {
      const openAMOC = () => {
        // Force AMOC overlay visible
        console.log('[AMOC] Opening AMOC topic and enabling overlay');
        try {
          this.globe.setAMOCOverlayVisible(true);
        } catch (err) {
          console.warn('Failed to set AMOC overlay visible:', err);
        }
        // Show fever simulation panel and AMOC monitoring content (preserve Fever workflow)
        this.showFeverSimulation();
        this.detailPanel.showFeverSimulation(this.globe);
        this.detailPanel.updateAMOCMonitoring();
        // Show the detail view for the AMOC topic
        this.detailPanel.show(point);
      };
      
      if (!this.globe.inFeverMode) {
        this.globe.toggleFeverMode().then(openAMOC).catch(err => {
          console.error('Failed to enter Fever mode for AMOC topic:', err);
          // Attempt to open AMOC UI anyway if possible
          openAMOC();
        });
      } else {
        openAMOC();
      }
      return;
    }
    
    // If clicking a tipping point topic, enter fever mode, select boundary, sync to milestone year
    if (point.isTippingPoint && point.boundary) {
      const boundaryData = TIPPING_BOUNDARIES[point.boundary];
      if (!boundaryData) {
        console.warn(`[Tipping] No boundary data for ${point.boundary}`);
        this.detailPanel.show(point);
        return;
      }
      
      // Resolve to nearest Fever milestone year (25-year system)
      const feverMilestones = [1950, 1975, 2000, 2025, 2050, 2075, 2100, 2125];
      const currentScenario = this.globe.getFeverScenario();
      
      // Find first threshold crossing year for this boundary in current scenario
      let targetYear = 2025; // default
      const scenarioData = boundaryData.scenarios?.[currentScenario];
      if (scenarioData) {
        for (const year of feverMilestones) {
          const milestone = scenarioData[year];
          if (milestone && milestone.threshold) {
            targetYear = year;
            break;
          }
        }
      }
      
      console.log(`[Tipping] Opening topic for boundary: ${point.boundary}, syncing to milestone year ${targetYear}`);
      
      const syncToMilestone = () => {
        // Seek to the milestone year to sync Fever texture and tipping overlay
        this.globe.seekToYear(targetYear);
        // Select the boundary for highlighting
        this.globe.selectBoundary(point.boundary);
        // Pause to allow inspection
        this.globe.pauseFeverLoop();
        // Show the detail panel
        this.detailPanel.show(point);
      };
      
      if (!this.globe.inFeverMode) {
        // Enter Fever mode first
        this.globe.toggleFeverMode().then(syncToMilestone);
      } else {
        // Already in fever mode - just sync
        syncToMilestone();
      }
      return;
    }
    
    // If clicking a fever topic, enter fever mode and sync to that year
    if (point.isFeverWarning) {
      if (!this.globe.inFeverMode) {
        this.globe.toggleFeverMode().then(() => {
          this.globe.seekToYear(point.year);
          this.detailPanel.show(point);
        });
      } else {
        // Seek to the year and show detail
        this.globe.seekToYear(point.year);
        this.detailPanel.show(point);
      }
      return;
    }

    if (this.hasRestorableRegionalTopicState(point)) {
      this.openRegionalTopicState(point, { openDetail: true });
      return;
    }
    
    // Default: show detail
    this.detailPanel.show(point);
  }
  
  showClusterDetail(cluster) {
    // Show cluster summary - globe handles regional/country-level groupings
    // For deeper local detail, will transition to Google Maps mode
    const clusterInfo = {
      id: cluster.id,
      lat: cluster.lat,
      lon: cluster.lon,
      title: `${cluster.count} Events in ${cluster.region}`,
      category: cluster.category,
      country: cluster.country,
      region: cluster.region,
      date: new Date().toISOString().split('T')[0],
      source: 'Event Cluster',
      summary: `This cluster contains ${cluster.count} related events in ${cluster.region}, ${cluster.country}. Click individual markers or zoom in for detailed information.`,
      insight: cluster.points.map(p => `- ${p.title} (${p.category})`).join('<br>'),
      isCluster: true,
      points: cluster.points
    };
    
    this.detailPanel.show(clusterInfo);
  }
  
  showCountryDetail(country) {
    // Show country-level intelligence
    const countryInfo = {
      id: `country_${country.code}`,
      lat: country.capital.lat,
      lon: country.capital.lon,
      title: country.name,
      category: 'world',
      country: country.name,
      region: country.continent,
      date: new Date().toISOString().split('T')[0],
      source: 'Country Intelligence',
      summary: country.summary,
      insight: `<p><strong>Population:</strong> ${country.population}</p><p><strong>Area:</strong> ${country.area}</p><p><strong>Capital Coordinates:</strong> ${country.capital.lat.toFixed(4)}, ${country.capital.lon.toFixed(4)}</p>`, 
      isCountry: true
    };
    
    this.detailPanel.show(countryInfo);
  }
  
  offerPointWeather({lat, lon}) {
    this.pointWeatherController?.abort();
    this.pointWeatherAction?.remove();
    if (Settings.get().liveWeatherOnClick === false) return;
    const panel = document.createElement('div');
    panel.className = 'globe-weather-action';
    const status = document.createElement('span');
    status.setAttribute('role','status');
    status.textContent = `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
    const button = document.createElement('button');
    button.textContent = '🌦️ Live weather here';
    const close = document.createElement('button');
    close.textContent = '×'; close.setAttribute('aria-label','Close weather action');
    close.onclick = () => { this.pointWeatherController?.abort(); panel.remove(); };
    button.onclick = async () => {
      button.disabled = true; status.textContent = 'Loading weather…';
      const controller = new AbortController();
      this.pointWeatherController = controller;
      const timer = setTimeout(() => controller.abort(),15000);
      try {
        this.pointWeatherCache ||= new Map();
        const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
        const cached = this.pointWeatherCache.get(key);
        const point = cached && Date.now()-cached.time < 900000 ? cached.point : await fetchMeteoAtPoint(lat,lon,{signal:controller.signal});
        if (!panel.isConnected || controller.signal.aborted) return;
        if (this.pointWeatherCache.size >= 24) this.pointWeatherCache.delete(this.pointWeatherCache.keys().next().value);
        this.pointWeatherCache.set(key,{point,time:Date.now()});
        this.realtimeMeteoPoints = [...this.realtimeMeteoPoints.filter(item=>!item.id.startsWith('meteo_live_clicked-')),point];
        this.rebuildAllPoints(); this.updateMarkers();
        this.showPointDetail(point);
        status.textContent = 'Open-Meteo model · updated '+point.meteo.time;
      } catch (error) {
        if (panel.isConnected) status.textContent = 'Weather unavailable. Try again.';
      } finally { clearTimeout(timer); button.disabled = false; }
    };
    panel.append(status,button,close); document.body.append(panel);
    this.pointWeatherAction = panel;
  }

  showCountryHover(latLon, x, y) {
    // Check if country hover is enabled
    const settings = Settings.get();
    if (!settings.showCountryHover) return;
    
    const country = getCountryFromCoordinates(latLon.lat, latLon.lon);
    
    if (country) {
      // Remove existing tooltip
      if (this.currentCountryTooltip) {
        this.currentCountryTooltip.remove();
        this.currentCountryTooltip = null;
      }
      
      // Create lightweight country tooltip
      const tooltip = document.createElement('div');
      tooltip.className = 'globe-tooltip country-hover-tooltip';
      tooltip.innerHTML = `
        <div class="tooltip-header" style="border-left: 3px solid #64b5f6">
          <div class="tooltip-title">${country.name}</div>
          <div class="tooltip-meta">${country.continent} - ${country.code}</div>
        </div>
      `;
      tooltip.style.left = x + 15 + 'px';
      tooltip.style.top = y + 15 + 'px';
      document.body.appendChild(tooltip);
      this.currentCountryTooltip = tooltip;
      
      // Auto-hide after short delay
      setTimeout(() => {
        if (tooltip.parentNode) {
          tooltip.remove();
        }
        if (this.currentCountryTooltip === tooltip) {
          this.currentCountryTooltip = null;
        }
      }, 2000);
    }
  }
  
  showPlanetDetail(planetInfo) {
    const matchingSpaceTopic = SPACE_TOPICS.find(topic => (
      (topic.isPlanet && topic.solarSystemObject === planetInfo.name) ||
      topic.title === planetInfo.name ||
      topic.id === `planet_${planetInfo.name}`
    ));
    const topicTitle = matchingSpaceTopic?.title || planetInfo.name;

    // Show planet information in detail panel with full scientific data
    const planetData = {
      ...(matchingSpaceTopic || {}),
      id: matchingSpaceTopic?.id || `planet_${planetInfo.name}`,
      title: `${planetInfo.emoji} ${topicTitle}`,
      category: matchingSpaceTopic?.category || 'space',
      date: matchingSpaceTopic?.date || new Date().toISOString().split('T')[0],
      country: matchingSpaceTopic?.country || 'Solar System',
      region: matchingSpaceTopic?.type || planetInfo.type,
      source: matchingSpaceTopic?.source || 'Solar System Explorer',
      sourceUrl: matchingSpaceTopic?.sourceUrl || '',
      summary: matchingSpaceTopic?.summary || planetInfo.description,
      insight: matchingSpaceTopic?.insight || `You are currently viewing ${planetInfo.name} in the solar system. Explore by clicking other planets or Earth-observation satellites; the view stays in Space mode and tracks the selected object.`,
      media: matchingSpaceTopic?.media || [],
      mediaTokens: matchingSpaceTopic?.mediaTokens || [],
      researchSources: matchingSpaceTopic?.researchSources || [],
      isPlanet: true,
      planetData: planetInfo // Pass all the detailed data
    };
    
    this.detailPanel.show(planetData);
  }

  showPointResearch(point) {
    this.detailPanel.showNewsUpdate([point], { topic: point, scoped: true });
  }

  async showLocationInfo(latLon) {
    // Remove previous location marker if exists
    if (this.currentLocationMarker) {
      this.globe.removeLocationMarker();
      this.currentLocationMarker = null;
    }
    
    const locationData = {
      id: 'location_info',
      lat: latLon.lat,
      lon: latLon.lon,
      title: `Location: ${latLon.lat.toFixed(4)}, ${latLon.lon.toFixed(4)}`,
      category: 'world',
      date: new Date().toISOString().split('T')[0],
      country: 'Loading...',
      region: 'Loading...',
      source: 'Globe Click',
      summary: 'Fetching location information...',
      insight: ''
    };
    
    // Add location marker
    this.currentLocationMarker = this.globe.addLocationMarker(latLon.lat, latLon.lon);
    
    this.detailPanel.showLocationInfo(locationData);
    
    // Fetch location name using AI
    try {
      const prompt = `What is the geographic location at coordinates ${latLon.lat.toFixed(4)}, ${latLon.lon.toFixed(4)}?
      
Return ONLY a JSON object with this exact format, no other text:
{
  "country": "Country name",
  "region": "Region/state/province name or city name",
  "summary": "Brief 1-2 sentence description of this location"
}`;
      
      const completion = await window.ourEarthAI.createChatCompletion({
        messages: [
          {
            role: "system",
            content: "You are a geography assistant. Return location data in JSON format only."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        json: true
      });
      
      const result = JSON.parse(completion.content);
      
      locationData.country = result.country || 'Unknown';
      locationData.region = result.region || 'Unknown';
      locationData.summary = result.summary || 'No description available.';
      
      this.detailPanel.showLocationInfo(locationData);
      
    } catch (error) {
      console.error('Error fetching location info:', error);
      locationData.country = 'Unknown';
      locationData.region = 'Unknown';
      locationData.summary = 'Unable to fetch location information.';
      this.detailPanel.showLocationInfo(locationData);
    }
  }

  checkDailyUpdate() {
    const lastUpdate = LocalStorage.getLastUpdate();
    const today = new Date().toISOString().split('T')[0];
    
    if (!lastUpdate) {
      // First time - save today
      LocalStorage.saveLastUpdate(new Date().toISOString());
      return;
    }
    
    const lastUpdateDate = new Date(lastUpdate).toISOString().split('T')[0];
    
    if (lastUpdateDate !== today) {
      // New day - trigger update notification
      console.log('New day detected - updates available');
      
      // Update the button to show there are updates
      const updateBtn = document.getElementById('news-update-btn');
      if (updateBtn) {
        updateBtn.style.animation = 'pulse 2s ease-in-out infinite';
        updateBtn.title = 'New updates available!';
      }
    }
  }

  hideLoadingScreen(delayMs = 1500) {
    const loading = document.getElementById('loading');
    if (!loading || loading.dataset.hideScheduled === 'true') return;
    loading.dataset.hideScheduled = 'true';

    setTimeout(() => {
      if (loading.isConnected) {
        loading.classList.add('fade-out');
        setTimeout(() => loading.remove(), 500);
      }
    }, delayMs);
  }
}

// Initialize application when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new TopicEarthApp();
  });
} else {
  new TopicEarthApp();
}


