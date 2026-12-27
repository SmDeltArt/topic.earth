import { meteoContributorHtml } from '../data/weather-academy-topics.mjs?v=featured-20261130';
import {weatherSymbolSvg,weatherPreviewHtml} from '../lib/weather-visuals.mjs?v=weather-terrain-20261015';
import {meteoMetricLines} from '../lib/meteo-realtime.js?v=weather-terrain-20261015';
import {TerrainMeasureManager,elevationLabel,segmentSlope} from '../lib/terrain-measure.mjs?v=metres-20261016';
import { RegionalLocationManager } from '../lib/regional-location.mjs';
import { Settings } from '../lib/settings.js?v=world-regional-location-20261012';
import { LanguageManager } from '../lib/language.js?v=topic-earth-meteo-draft-20260531';

const EUROPE_BOUNDS = {
  minLat: 34,
  maxLat: 72,
  minLon: -25,
  maxLon: 45
};

const EUROPE_CENTER = [50.5, 10.5];
const LEAFLET_CSS_URL = './vendor/leaflet/leaflet.css';
const LEAFLET_JS_URL = './vendor/leaflet/leaflet.js';
const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OPEN_TOPO_TILE_URL = 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png';
const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
const ELEVATION_API_URL = 'https://api.open-meteo.com/v1/elevation';
const METEO_CLOUD_LAYER_ID = 'meteo-clouds';
const METEO_REALTIME_LAYER_ID = 'meteo-live';
const REGIONAL_RELIEF_LAYER_ID = 'regional-relief';
const ROUTING_PROFILES = {
  bike: {
    endpoint: 'https://routing.openstreetmap.de/routed-bike',
    profile: 'bike'
  },
  foot: {
    endpoint: 'https://routing.openstreetmap.de/routed-foot',
    profile: 'foot'
  },
  driving: {
    endpoint: 'https://routing.openstreetmap.de/routed-car',
    profile: 'driving'
  }
};

const EXCLUDED_CATEGORIES = new Set([
  'space',
  'earths-fever',
  'fever-scenarios',
  'tipping-points',
  'amoc-watch'
]);

const COUNTRY_FALLBACKS = {
  Belgium: { lat: 50.8503, lon: 4.3517 },
  France: { lat: 48.8566, lon: 2.3522 },
  Germany: { lat: 52.52, lon: 13.405 },
  Italy: { lat: 41.9028, lon: 12.4964 },
  Spain: { lat: 40.4168, lon: -3.7038 },
  Portugal: { lat: 38.7223, lon: -9.1393 },
  Netherlands: { lat: 52.3676, lon: 4.9041 },
  Luxembourg: { lat: 49.6116, lon: 6.1319 },
  Switzerland: { lat: 47.3769, lon: 8.5417 },
  Austria: { lat: 48.2082, lon: 16.3738 },
  Denmark: { lat: 55.6761, lon: 12.5683 },
  Sweden: { lat: 59.3293, lon: 18.0686 },
  Norway: { lat: 59.9139, lon: 10.7522 },
  Finland: { lat: 60.1699, lon: 24.9384 },
  Poland: { lat: 52.2297, lon: 21.0122 },
  Ireland: { lat: 53.3498, lon: -6.2603 },
  'United Kingdom': { lat: 51.5074, lon: -0.1278 },
  Greece: { lat: 37.9838, lon: 23.7275 }
};

export class RegionalMap {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.visible = false;
    this.sourcePoints = [];
    this.points = [];
    this.layers = [];
    this.activeLayers = null;
    this.meteoOverlayLayer = null;
    this.meteoLegendControl = null;
    this.reliefTileLayer = null;
    this.reliefElevationCache = new Map();
    this.reliefElevationPromise = null;
    this.meteoDigestDismissed = false;
    this.meteoCloudSurfaceHidden = false;
    this.meteoWarningSurfaceHidden = false;
    this.statusTimer = null;
    this.pendingView = null;
    this.markerByTopicId = new Map();
    this.activeTopicId = null;
    this.searchMarker = null;
    this.authorMode = 'drag';
    this.pathPoints = [];
    this.pathLayer = null;
    this.pathPointMarkers = [];
    this.draftPointMarker = null;
    this.draftPointContext = null;
    this.routePoints = [];
    this.routeMarkers = [];
    this.routeLayer = null;
    this.routeProfile = 'bike';
    this.routePreference = 'shortest';
    this.routeRequestId = 0;
    this.lastRouteRequestAt = 0;
    this.actionHistory = [];
    this.redoHistory = [];
    this.searchPanelCollapsed = false;
    this.drawingToolsExpanded = false;
    this.handleClick = this.handleClick.bind(this);
    this.handleChange = this.handleChange.bind(this);
    this.handleSearchSubmit = this.handleSearchSubmit.bind(this);
    this.handleDocumentClick = this.handleDocumentClick.bind(this);
    document.addEventListener('click', this.handleDocumentClick);
    window.addEventListener('topBarRendered', () => this.syncDrawingToolbar());
    window.addEventListener('regionalMapControlRequested', event => {
      if (!this.visible || !this.map) return;
      const { action, button } = event.detail;
      if (action === 'regional-zoom-in') this.map.zoomIn();
      else if (action === 'regional-zoom-out') this.map.zoomOut();
      else if (action === 'regional-search') {
        this.searchToggleButton = button;
        this.toggleSearchPanel(button);
      }
    });
  }

  getCurrentLanguage() {
    const settings = Settings.get();
    const detectedLang = settings.detectedBrowserLanguage || LanguageManager.detectBrowserLanguage();
    return settings.autoDetectLanguage ? detectedLang : (settings.uiLanguage || detectedLang);
  }

  t(key, values = null) {
    const langCode = this.getCurrentLanguage();
    return values
      ? LanguageManager.formatLabel(key, langCode, values)
      : LanguageManager.getLabel(key, langCode);
  }

  show(points = [], layers = [], activeLayers = null, options = {}) {
    const shouldUpdateInPlace = !!options.preserveView && !!this.map && !!this.L && this.visible;
    const previousView = shouldUpdateInPlace ? this.getCurrentView() : null;
    this.layers = layers;
    this.activeLayers = activeLayers ? new Set(activeLayers) : null;
    this.sourcePoints = points;
    this.points = this.getRegionalPoints(points);
    this.pendingView = previousView;
    if (this.activeTopicId && !this.points.some(point => this.getTopicKey(point) === this.activeTopicId)) {
      this.activeTopicId = null;
    }
    this.ensureElement();

    if (shouldUpdateInPlace && this.refreshLeafletLayers(previousView)) {
      this.element.classList.remove('hidden');
      this.container.classList.add('regional-map-active');
      return;
    }

    this.destroyLeafletMap();
    this.render();
    this.element.classList.remove('hidden');
    this.container.classList.add('regional-map-active');
    this.visible = true;
    this.syncDrawingToolbar();
    this.mountLeafletMap();
  }

  hide() {
    if (this.element) {
      this.element.classList.add('hidden');
    }
    document.body.classList.remove('regional-map-search-open', 'regional-drawing-active');
    this.destroyLeafletMap();
    this.container.classList.remove('regional-map-active');
    this.visible = false;
    this.terrainReadoutVersion = (this.terrainReadoutVersion || 0)+1;
    this.syncDrawingToolbar();
  }

  ensureElement() {
    if (this.element) return;

    this.element = document.createElement('section');
    this.element.id = 'regional-map-view';
    this.element.className = 'regional-map-view hidden';
    this.element.setAttribute('aria-label', 'Regional 2D map');
    this.element.addEventListener('click', this.handleClick);
    this.element.addEventListener('change', this.handleChange);
    this.element.addEventListener('submit', this.handleSearchSubmit);
    this.container.appendChild(this.element);
  }

  render() {
    this.element.innerHTML = `
      <div class="regional-map-shell">
        <div class="regional-map-canvas" aria-label="${this.escapeHtml(this.t('auto.componentsRegionalmap.openstreetmapEuropeMapWithTopicPins'))}">
          ${this.renderSearchControl()}
          ${this.renderMeteoDigest()}
          <div id="regional-leaflet-map" class="regional-leaflet-map"></div>
          <div id="regional-map-status" class="regional-map-status" aria-live="polite"></div>
          <output id="regional-terrain-readout" class="regional-terrain-readout" aria-live="polite" hidden></output>
          <div id="regional-map-fallback" class="regional-map-fallback hidden" role="img" aria-label="Fallback schematic Europe map with topic pins">
            ${this.renderEuropeSvg()}
            <div class="regional-map-pins">
              ${this.points.map((point, index) => this.renderPin(point, index)).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
    this.updateToolButtons();
  }

  renderAuthorToolbar() {
    const routeProfile = (profile, labelKey, icon) => `
      <button
        type="button"
        class="regional-map-tool regional-map-tool-small ${this.routeProfile === profile ? 'active' : ''}"
        data-action="set-regional-route-profile"
        data-route-profile="${this.escapeHtml(profile)}"
      ><span aria-hidden="true">${this.escapeHtml(icon)}</span><span>${this.escapeHtml(this.t(labelKey))}</span></button>
    `;
    const routePreference = (preference, labelKey) => `
      <button
        type="button"
        class="regional-map-tool regional-map-tool-small ${this.routePreference === preference ? 'active' : ''}"
        data-action="set-regional-route-preference"
        data-route-preference="${this.escapeHtml(preference)}"
      >${this.escapeHtml(this.t(labelKey))}</button>
    `;

    return `
      <button type="button" class="regional-map-tool" data-action="collapse-regional-tools" aria-expanded="${this.drawingToolsExpanded ? 'true' : 'false'}">Drawing tools ${this.drawingToolsExpanded ? '▾' : '▸'}</button>
      <div class="regional-route-panel" aria-label="${this.escapeHtml(this.t('regional.routeOptions'))}">
        <div class="regional-route-row">
          <span class="regional-route-label">${this.escapeHtml(this.t('regional.routeProfile'))}</span>
          ${routeProfile('bike', 'regional.routeBike', '🚲')}
          ${routeProfile('foot', 'regional.routeWalk', '🚶')}
          ${routeProfile('driving', 'regional.routeRoad', '🚗')}
        </div>
        <div class="regional-route-row">
          <span class="regional-route-label">${this.escapeHtml(this.t('regional.routePreference'))}</span>
          ${routePreference('shortest', 'regional.routeShortest')}
          ${routePreference('fastest', 'regional.routeFastest')}
          <button type="button" class="regional-map-tool regional-map-tool-small ghost" data-action="clear-regional-route">${this.escapeHtml(this.t('regional.toolClearRoute'))}</button>
        </div>
        <div class="regional-route-hint">${this.escapeHtml(this.t('regional.routeHint'))}</div>
      </div>
    `;
  }

  renderDrawingToolbar() {
    const tool = (mode, key, icon) => `<button type="button" class="regional-map-tool ${this.authorMode === mode ? 'active' : ''}" data-regional-tool="${mode}" aria-label="${this.escapeHtml(this.t(key))}" title="${this.escapeHtml(this.t(key))}"><span aria-hidden="true">${icon}</span><span class="drawing-tool-label">${this.escapeHtml(this.t(key))}</span></button>`;
    return `      <div class="regional-map-toolbar" role="toolbar" aria-label="${this.escapeHtml(this.t('regional.toolsLabel'))}">
        ${tool('drag', 'regional.toolDrag', '✋')}
        ${tool('point', 'regional.toolAddPoint', '📍')}
        ${tool('path', 'regional.toolTracePath', '〰️')}
        ${tool('route', 'regional.toolRoute', '🧭')}
        <button type="button" class="regional-map-tool" data-action="finish-regional-path" aria-label="Finish path" title="Finish path"><span aria-hidden="true">✓</span><span class="drawing-tool-label">${this.escapeHtml(this.t('regional.toolFinishPath'))}</span></button>
        <button type="button" class="regional-map-tool ghost" data-action="undo-regional-tool" aria-label="Undo" title="Undo"><span aria-hidden="true">↶</span><span class="drawing-tool-label">${this.escapeHtml(this.t('regional.toolUndo'))}</span></button>
        <button type="button" class="regional-map-tool ghost" data-action="redo-regional-tool" aria-label="Redo" title="Redo"><span aria-hidden="true">↷</span><span class="drawing-tool-label">${this.escapeHtml(this.t('regional.toolRedo'))}</span></button>
        <button type="button" class="regional-map-tool ghost" data-action="clear-regional-path" aria-label="Clear path" title="Clear path"><span aria-hidden="true">×</span><span class="drawing-tool-label">${this.escapeHtml(this.t('regional.toolClearPath'))}</span></button>
      </div>
`;
  }

  syncDrawingToolbar() {
    const host = document.getElementById('scene-interaction-controls');
    if (!host) return;
    let controls = host.querySelector('#regional-drawing-controls');
    if (!controls) {
      controls = document.createElement('div');
      controls.id = 'regional-drawing-controls';
      controls.addEventListener('click', this.handleClick);
      host.prepend(controls);
    }
    controls.hidden = !this.visible || !this.drawingToolsExpanded;
    controls.innerHTML = this.renderDrawingToolbar();
    this.updateToolButtons();
  }

  getTopicRegionalState(options = {}) {
    if (this.pathPoints.length < 2 && !this.routeGeometry?.length) return null;
    return {
      version: 1, capturedAt: new Date().toISOString(), layerId: options.layerId || options.topic?.category || '',
      restoreMode: options.restoreMode || (this.routeGeometry?.length ? 'route' : 'path'),
      map: { ...this.getCurrentView(), activeLayers: options.activeLayers || Array.from(this.activeLayers || []) },
      path: this.pathPoints.length >= 2 ? { points: this.pathPoints.map(pair => [...pair]), source: 'regional-map-drawn' } : null,
      route: this.routeGeometry?.length ? { ...this.routeDetails, profile: this.routeProfile, preference: this.routePreference,
        waypoints: this.routePoints.map(([lat, lon]) => ({ lat, lon })), geometry: this.routeGeometry.map(pair => [...pair]) } : null
    };
  }

  restoreTopicState(state) {
    if (!state || !this.map) return false;
    this.restorePath(Array.isArray(state.path) ? state.path : state.path?.points || []);
    this.clearRoute({ silent: true });
    if (state.route) {
      this.routeProfile = state.route.profile || 'bike';
      this.routePreference = state.route.preference || 'shortest';
      this.routePoints = (state.route.waypoints || []).map(point => Array.isArray(point) ? point : [point.lat, point.lon]);
      this.routeDetails = { ...state.route };
      this.drawRoute(state.route.geometry || this.routePoints, { fallback: !!state.route.fallback });
    }
    if (state.map) this.restoreMapView(state.map);
    this.updateToolButtons();
    return true;
  }

  linkCompletedDrawing(topicId = this.activeTopicId) {
    const state = this.getTopicRegionalState();
    if (!state) return;
    const first = state.path?.points?.[0] || state.route?.geometry?.[0];
    document.body.classList.remove('regional-drawing-active');
    this.callbacks.onDrawingComplete?.({ topicId, state, lat: first[0], lon: first[1] });
  }

  renderMeteoDigest() {
    // Warning details belong to Live Meteo. The Clouds layer can render its
    // surface without opening a large, unrelated card over the map.
    if (this.meteoDigestDismissed || !this.isMeteoWarningSurfaceActive()) return '';

    const meteoPoints = this.getMeteoAvailablePoints();
    if (!meteoPoints.length) return '';

    const warnings = this.getSortedMeteoWarnings(meteoPoints);
    const primary = this.getPrimaryMeteoSignal(meteoPoints);
    const meteo = primary.meteo || {};
    const cloudSurfaceActive = this.isMeteoCloudSurfaceActive();
    const warningSurfaceActive = this.isMeteoWarningSurfaceActive();
    const warningLabel = warnings.length
      ? `${warnings.length} warning signal${warnings.length === 1 ? '' : 's'}`
      : 'No warning signal';
    const updated = meteo.time
      ? new Date(meteo.time).toLocaleTimeString(this.getCurrentLanguage(), { hour: '2-digit', minute: '2-digit' })
      : '';

    return `
      <div class="regional-meteo-digest ${warnings.length ? 'has-warning' : 'is-live'}" data-tutorial-id="regional-meteo-digest">
        <div class="regional-meteo-digest-top">
          <span>${this.escapeHtml(warningLabel)}</span>
          <div class="regional-meteo-digest-actions">
            ${updated ? `<time>${this.escapeHtml(updated)}</time>` : ''}
            <button type="button" class="${cloudSurfaceActive ? 'active' : ''}" data-action="toggle-regional-meteo-clouds" title="${this.escapeHtml(this.t('regional.meteoCloudsTitle'))}">${this.escapeHtml(this.t('regional.meteoClouds'))}</button>
            <button type="button" class="${warningSurfaceActive ? 'active' : ''}" data-action="toggle-regional-meteo-warnings" title="${this.escapeHtml(this.t('regional.meteoWarningsTitle'))}">${this.escapeHtml(this.t('regional.meteoWarnings'))}</button>
            <button type="button" data-action="open-regional-meteo-topic" title="${this.escapeHtml(this.t('regional.meteoTopicTitle'))}">${this.escapeHtml(this.t('regional.meteoTopic'))}</button>
            <button type="button" data-action="dismiss-regional-meteo-digest" title="${this.escapeHtml(this.t('regional.meteoHideTitle'))}">${this.escapeHtml(this.t('regional.meteoHide'))}</button>
          </div>
        </div>
        <strong>${this.escapeHtml(primary.title || 'Live meteo')}</strong>
        <div class="regional-meteo-digest-grid">
          <span>${Number.isFinite(Number(meteo.temperature)) ? `${Number(meteo.temperature).toFixed(1)} deg C` : 'temp n/a'}</span>
          <span>${Number.isFinite(Number(meteo.precipitationMaxMmH ?? meteo.precipitation)) ? `${Number(meteo.precipitationMaxMmH ?? meteo.precipitation).toFixed(1)} mm/h` : 'rain n/a'}</span>
          <span>${Number.isFinite(Number(meteo.windGustMaxKmh ?? meteo.windGust)) ? `${Number(meteo.windGustMaxKmh ?? meteo.windGust).toFixed(0)} km/h gust` : 'wind n/a'}</span>
          <span>${this.escapeHtml(this.getMeteoSurfaceStateLabel(cloudSurfaceActive, warningSurfaceActive))}</span>
        </div>
        <small>${this.escapeHtml(primary.isAutoMeteoEvent ? (primary.summary || '') : this.getMeteoTooltipLine(primary))}</small>
        ${meteoContributorHtml(this.getCurrentLanguage(), value => this.escapeHtml(value))}
      </div>
    `;
  }

  getSortedMeteoWarnings(points = this.getMeteoOverlayPoints()) {
    return points
      .filter(point => point.isAutoMeteoEvent)
      .sort((a, b) => {
        const focusDelta = Number(Boolean(b.isRegionalFocus)) - Number(Boolean(a.isRegionalFocus));
        if (focusDelta !== 0) return focusDelta;
        const severityDelta = this.getMeteoSeverityRank(b.severity) - this.getMeteoSeverityRank(a.severity);
        if (severityDelta !== 0) return severityDelta;
        return (Number(b.severityScore) || 0) - (Number(a.severityScore) || 0);
      });
  }

  getPrimaryMeteoSignal(points = this.getMeteoOverlayPoints()) {
    const warnings = this.getSortedMeteoWarnings(points);
    const focusPoint = points.find(point => point.isRegionalFocus && !point.isAutoMeteoEvent)
      || points.find(point => point.isRegionalFocus);
    return warnings[0] || focusPoint || points[0] || null;
  }

  async mountLeafletMap() {
    const mapElement = this.element?.querySelector('#regional-leaflet-map');
    if (!mapElement) return;

    try {
      this.setStatus('Loading OpenStreetMap tiles...', 'loading');
      const L = await this.ensureLeaflet();
      if (!this.visible || !this.element?.contains(mapElement)) return;

      this.map = L.map(mapElement, {
        zoomControl: false,
        scrollWheelZoom: true,
        attributionControl: true
      }).setView(EUROPE_CENTER, 4);
      this.L = L;
      this.map.on('click', (event) => this.handleMapAuthorClick(event));
      this.map.on('moveend', () => this.loadVisiblePointElevations());
      this.map.on('zoomend', () => this.updateReliefLabelScale());

      L.tileLayer(OSM_TILE_URL, {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(this.map);

      this.syncReliefLayer(L);
      this.addMeteoOverlay(L);
      this.markerLayer = L.layerGroup().addTo(this.map);
      this.points.forEach((point) => this.addLeafletMarker(L, point));
      this.loadVisiblePointElevations();

      setTimeout(() => this.map?.invalidateSize(), 50);
      if (this.pendingView) {
        this.restoreMapView(this.pendingView);
        this.pendingView = null;
      } else if (this.activeTopicId) {
        const activePoint = this.points.find(point => this.getTopicKey(point) === this.activeTopicId);
        if (activePoint) this.focusTopic(activePoint, { announce: false });
      } else {
        this.fitTopicBounds();
      }
      this.setStatus(`OpenStreetMap loaded with ${this.points.length} topic pin${this.points.length === 1 ? '' : 's'} from available coordinates.`, 'ready');
    } catch (error) {
      console.warn('[Regional Map] Leaflet map unavailable, using schematic fallback:', error);
      this.showFallbackMap('Map tiles unavailable. Showing approximate offline fallback.');
    }
  }

  ensureLeaflet() {
    if (window.L?.map) {
      return Promise.resolve(window.L);
    }

    if (window.__ourEarthLeafletPromise) {
      return window.__ourEarthLeafletPromise;
    }

    window.__ourEarthLeafletPromise = new Promise((resolve, reject) => {
      if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css';
        link.rel = 'stylesheet';
        link.href = LEAFLET_CSS_URL;
        document.head.appendChild(link);
      }

      const script = document.createElement('script');
      script.id = 'leaflet-js';
      script.src = LEAFLET_JS_URL;
      script.async = true;
      script.onload = () => {
        if (window.L?.map) {
          resolve(window.L);
        } else {
          window.__ourEarthLeafletPromise = null;
          reject(new Error('Leaflet loaded, but the map API was not available.'));
        }
      };
      script.onerror = () => {
        window.__ourEarthLeafletPromise = null;
        reject(new Error('Could not load Leaflet from CDN.'));
      };
      document.head.appendChild(script);
    });

    return window.__ourEarthLeafletPromise;
  }

  addSearchToggleControl(L) {
    if (!this.map) return;

    const regionalMap = this;
    const SearchToggleControl = L.Control.extend({
      options: { position: 'topleft' },
      onAdd() {
        const wrapper = L.DomUtil.create('div', 'leaflet-bar regional-map-search-control');
        const button = L.DomUtil.create('button', 'regional-map-search-toggle', wrapper);
        button.type = 'button';
        button.textContent = regionalMap.t('topic.search');
        button.title = regionalMap.t('auto.componentsRegionalmap.openMapSearch');
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-controls', 'regional-map-search-panel');

        L.DomEvent.disableClickPropagation(wrapper);
        L.DomEvent.disableScrollPropagation(wrapper);
        L.DomEvent.on(button, 'click', (event) => {
          L.DomEvent.stop(event);
          regionalMap.toggleSearchPanel(button);
        });

        regionalMap.searchToggleButton = button;
        return wrapper;
      }
    });

    this.searchControl = new SearchToggleControl();
    this.searchControl.addTo(this.map);
  }

  setAuthorMode(mode = 'drag') {
    this.authorMode = ['drag', 'point', 'path', 'route'].includes(mode) ? mode : 'drag';
    document.body.classList.toggle('regional-drawing-active', this.authorMode !== 'drag');

    const messages = {
      drag: 'regional.dragStatus',
      point: 'regional.pointStatus',
      path: 'regional.pathStarted',
      route: this.routePoints.length ? 'regional.routePickEnd' : 'regional.routePickStart'
    };
    this.updateToolButtons();
    this.setStatus(this.t(messages[this.authorMode] || 'regional.dragStatus'), 'ready');
  }

  handleMapAuthorClick(event) {
    if (!event?.latlng || this.authorMode === 'drag') return;
    document.body.classList.add('regional-drawing-active');

    const lat = Number(event.latlng.lat);
    const lon = Number(event.latlng.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

    if (this.authorMode === 'point') {
      this.placeDraftPoint(lat, lon);
      this.setAuthorMode('drag');
      return;
    }

    if (this.authorMode === 'path') {
      this.addPathPoint(lat, lon);
      return;
    }

    if (this.authorMode === 'route') {
      this.addRoutePoint(lat, lon);
    }
  }

  updateToolButtons() {
    if (!this.element) return;

    this.container.querySelectorAll('[data-regional-tool]').forEach((button) => {
      button.classList.toggle('active', button.dataset.regionalTool === this.authorMode);
    });
    this.container.querySelectorAll('[data-action="set-regional-route-profile"]').forEach((button) => {
      button.classList.toggle('active', button.dataset.routeProfile === this.routeProfile);
    });
    this.container.querySelectorAll('[data-action="set-regional-route-preference"]').forEach((button) => {
      button.classList.toggle('active', button.dataset.routePreference === this.routePreference);
    });

    const undoButton = this.container.querySelector('[data-action="undo-regional-tool"]');
    const redoButton = this.container.querySelector('[data-action="redo-regional-tool"]');
    if (undoButton) undoButton.disabled = this.actionHistory.length === 0;
    if (redoButton) redoButton.disabled = this.redoHistory.length === 0;
  }

  recordAction(action) {
    if (!action?.type) return;
    this.actionHistory.push(action);
    if (this.actionHistory.length > 80) {
      this.actionHistory.shift();
    }
    this.redoHistory = [];
    this.updateToolButtons();
  }

  undoLastAction() {
    const action = this.actionHistory.pop();
    if (!action) {
      this.setStatus(this.t('regional.noUndo'), 'fallback');
      this.updateToolButtons();
      return;
    }

    this.applyUndoAction(action);
    this.redoHistory.push(action);
    this.updateToolButtons();
  }

  redoLastAction() {
    const action = this.redoHistory.pop();
    if (!action) {
      this.setStatus(this.t('regional.noRedo'), 'fallback');
      this.updateToolButtons();
      return;
    }

    this.applyRedoAction(action);
    this.actionHistory.push(action);
    this.updateToolButtons();
  }

  applyUndoAction(action) {
    if (action.type === 'draft-point') {
      if (action.previous) {
        this.placeDraftPoint(action.previous.lat, action.previous.lon, { record: false });
      } else {
        this.clearDraftPoint({ silent: true });
        this.setStatus(this.t('regional.pointCleared'), 'ready');
      }
      return;
    }

    if (action.type === 'path-point') {
      this.removeLastPathPoint({ silent: true });
      this.setStatus(this.t('regional.actionUndone'), 'ready');
      return;
    }

    if (action.type === 'clear-path') {
      this.restorePath(action.points || []);
      this.setStatus(this.t('regional.actionUndone'), 'ready');
      return;
    }

    if (action.type === 'route-point') {
      this.removeLastRoutePoint({ silent: true });
      this.setStatus(this.t('regional.actionUndone'), 'ready');
      return;
    }

    if (action.type === 'clear-route') {
      this.restoreRoute(action.points || []);
      this.setStatus(this.t('regional.actionUndone'), 'ready');
    }
  }

  applyRedoAction(action) {
    if (action.type === 'draft-point') {
      this.placeDraftPoint(action.lat, action.lon, { record: false });
      return;
    }

    if (action.type === 'path-point') {
      this.addPathPoint(action.lat, action.lon, { record: false });
      return;
    }

    if (action.type === 'clear-path') {
      this.clearPath({ record: false });
      return;
    }

    if (action.type === 'route-point') {
      this.addRoutePoint(action.lat, action.lon, { record: false });
      return;
    }

    if (action.type === 'clear-route') {
      this.clearRoute({ record: false });
    }
  }

  placeDraftPoint(lat, lon, options = {}) {
    if (!this.map || !this.L) return false;
    const { record = true } = options;
    const previous = this.draftPointContext
      ? { lat: this.draftPointContext.lat, lon: this.draftPointContext.lon }
      : null;

    if (this.draftPointMarker) {
      this.draftPointMarker.remove();
      this.draftPointMarker = null;
    }

    const label = `Map point ${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    this.draftPointContext = {
      lat,
      lon,
      label,
      source: 'map-point',
      precision: 'address',
      zoom: this.map.getZoom?.() || 13
    };

    this.draftPointMarker = this.L.circleMarker([lat, lon], {
      radius: 10,
      color: '#ffffff',
      weight: 2,
      fillColor: '#ffb74d',
      fillOpacity: 0.95
    }).addTo(this.map);

    this.draftPointMarker.bindPopup(`
      <div class="regional-draft-popup">
        <strong>${this.escapeHtml(this.t('regional.newPoint'))}</strong>
        <span>${lat.toFixed(5)}, ${lon.toFixed(5)}</span>
        <button type="button" data-action="regional-propose-location">${this.escapeHtml(this.t('regional.proposeHere'))}</button>
      </div>
    `).openPopup();

    this.updateTerrainReadout([[lat,lon]]);
    this.notifyLocationFocus(this.draftPointContext);
    this.setStatus(this.t('regional.pointReady', { lat: lat.toFixed(4), lon: lon.toFixed(4) }), 'ready');
    if (record) {
      this.recordAction({ type: 'draft-point', lat, lon, previous });
    }
    this.updateToolButtons();
    return true;
  }

  clearDraftPoint(options = {}) {
    const { silent = false } = options;
    if (this.draftPointMarker) {
      this.draftPointMarker.remove();
      this.draftPointMarker = null;
    }
    this.draftPointContext = null;
    this.updateTerrainReadout([]);
    if (!silent) {
      this.setStatus(this.t('regional.pointCleared'), 'ready');
    }
    this.updateToolButtons();
  }

  addPathPoint(lat, lon, options = {}) {
    if (!this.map || !this.L) return false;
    const { record = true, silent = false } = options;

    this.pathPoints.push([lat, lon]);
    if (!silent) this.updateTerrainReadout(this.pathPoints.slice(-2));
    const marker = this.L.circleMarker([lat, lon], {
      radius: 5,
      color: '#0a0e1a',
      weight: 1.5,
      fillColor: '#66bb6a',
      fillOpacity: 1
    }).addTo(this.map);
    this.pathPointMarkers.push(marker);
    this.renderPathLayer();
    if (!silent) {
      this.setStatus(this.t('regional.pathPointAdded', { count: this.pathPoints.length }), 'ready');
    }
    if (record) {
      this.recordAction({ type: 'path-point', lat, lon });
    }
    this.updateToolButtons();
    return true;
  }

  removeLastPathPoint(options = {}) {
    const { silent = false } = options;
    const marker = this.pathPointMarkers.pop();
    marker?.remove?.();
    const point = this.pathPoints.pop();
    this.updateTerrainReadout(this.pathPoints.slice(-2));
    this.renderPathLayer();
    if (!silent) {
      const message = point
        ? this.t('regional.pathPointRemoved', { count: this.pathPoints.length })
        : this.t('regional.noUndo');
      this.setStatus(message, point ? 'ready' : 'fallback');
    }
    this.updateToolButtons();
    return point;
  }

  restorePath(points = []) {
    this.clearPath({ record: false, silent: true });
    points.forEach(([lat, lon]) => {
      this.addPathPoint(lat, lon, { record: false, silent: true });
    });
    this.renderPathLayer();
    this.updateToolButtons();
  }

  renderPathLayer() {
    if (!this.map || !this.L) return;

    if (this.pathLayer) {
      this.pathLayer.remove();
      this.pathLayer = null;
    }

    if (this.pathPoints.length < 2) return;

    this.pathLayer = this.L.polyline(this.pathPoints, {
      color: '#66bb6a',
      weight: 6,
      opacity: 0.9,
      lineCap: 'round',
      lineJoin: 'round',
      dashArray: '12 8',
      className: 'regional-highlight-path'
    }).addTo(this.map);
    this.pathLayer.bringToFront?.();
  }

  finishPath() {
    if (this.pathPoints.length < 2) {
      this.setStatus(this.t('regional.pathNeedTwo'), 'fallback');
      return;
    }

    this.renderPathLayer();
    this.setAuthorMode('drag');
    this.setStatus(this.t('regional.pathFinished', { count: this.pathPoints.length }), 'ready');
    this.linkCompletedDrawing();
  }

  clearPath(options = {}) {
    const { record = false, silent = false } = options;
    const previousPoints = this.pathPoints.map(([lat, lon]) => [lat, lon]);
    if (this.pathLayer) {
      this.pathLayer.remove();
      this.pathLayer = null;
    }
    this.pathPointMarkers.forEach(marker => marker.remove?.());
    this.pathPointMarkers = [];
    this.pathPoints = [];
    this.updateTerrainReadout([]);
    if (record && previousPoints.length) {
      this.recordAction({ type: 'clear-path', points: previousPoints });
    }
    if (!silent) {
      this.setStatus(this.t('regional.pathCleared'), 'ready');
    }
    this.updateToolButtons();
  }

  addRoutePoint(lat, lon, options = {}) {
    if (!this.map || !this.L) return false;
    const { record = true, silent = false } = options;

    if (this.routePoints.length >= 2) {
      this.clearRoute({ record: false, silent: true });
    }

    const index = this.routePoints.length;
    this.routePoints.push([lat, lon]);
    if (!silent) this.updateTerrainReadout(this.routePoints.slice(-2));
    const isStart = index === 0;
    const marker = this.L.circleMarker([lat, lon], {
      radius: 8,
      color: '#ffffff',
      weight: 2,
      fillColor: isStart ? '#00d4ff' : '#ffeb3b',
      fillOpacity: 0.98
    }).addTo(this.map);

    marker.bindTooltip(
      `<strong>${this.escapeHtml(this.t(isStart ? 'regional.routeStart' : 'regional.routeEnd'))}</strong><br><span>${lat.toFixed(4)}, ${lon.toFixed(4)}</span>`,
      { direction: 'top', opacity: 0.96, sticky: true }
    );
    this.routeMarkers.push(marker);

    if (record) {
      this.recordAction({ type: 'route-point', lat, lon });
    }

    if (this.routePoints.length === 1) {
      if (!silent) {
        this.setStatus(this.t('regional.routePickEnd'), 'ready');
      }
      this.updateToolButtons();
      return true;
    }

    this.buildRoute();
    this.updateToolButtons();
    return true;
  }

  removeLastRoutePoint(options = {}) {
    const { silent = false } = options;
    this.routeRequestId += 1;
    const marker = this.routeMarkers.pop();
    marker?.remove?.();
    const point = this.routePoints.pop();
    this.updateTerrainReadout(this.routePoints.slice(-2));
    this.clearRouteLayer();

    if (!silent) {
      const key = this.routePoints.length ? 'regional.routePickEnd' : 'regional.routePickStart';
      this.setStatus(this.t(point ? key : 'regional.noUndo'), point ? 'ready' : 'fallback');
    }
    this.updateToolButtons();
    return point;
  }

  clearRoute(options = {}) {
    const { record = false, silent = false } = options;
    const previousPoints = this.routePoints.map(([lat, lon]) => [lat, lon]);
    this.routeRequestId += 1;
    this.clearRouteLayer();
    this.routeMarkers.forEach(marker => marker.remove?.());
    this.routeMarkers = [];
    this.routePoints = [];
    this.updateTerrainReadout([]);

    if (record && previousPoints.length) {
      this.recordAction({ type: 'clear-route', points: previousPoints });
    }
    if (!silent) {
      this.setStatus(this.t('regional.routeCleared'), 'ready');
    }
    this.updateToolButtons();
  }

  clearRouteLayer() {
    this.routeGeometry = [];
    if (this.routeLayer) {
      this.routeLayer.remove();
      this.routeLayer = null;
    }
  }

  restoreRoute(points = []) {
    this.clearRoute({ record: false, silent: true });
    points.slice(0, 2).forEach(([lat, lon]) => {
      this.addRoutePoint(lat, lon, { record: false, silent: true });
    });
    if (this.routePoints.length < 2) {
      this.updateToolButtons();
    }
  }

  async buildRoute() {
    if (!this.map || !this.L || this.routePoints.length < 2) {
      return false;
    }

    const [start, end] = this.routePoints;
    const routeTopicId = this.activeTopicId;
    const requestId = this.routeRequestId + 1;
    this.routeRequestId = requestId;
    this.clearRouteLayer();
    this.setStatus(this.t('regional.routeFetching'), 'loading');

    try {
      await this.waitForRouteSlot();
      if (requestId !== this.routeRequestId || this.routePoints.length < 2) {
        return false;
      }
      const route = await this.fetchRoute(start, end);
      if (requestId !== this.routeRequestId || this.routePoints.length < 2) {
        return false;
      }

      this.drawRoute(route.points, { fallback: false });
      const summary = this.formatRouteSummary(route);
      this.routeDetails = { distanceM: route.distance, durationS: route.duration, provider: 'OSRM', calculatedAt: new Date().toISOString(), fallback: false };
      this.setStatus(this.t('regional.routeReady', summary), 'ready');
      this.linkCompletedDrawing(routeTopicId);
      return true;
    } catch (error) {
      console.warn('[Regional Map] Route service failed, drawing direct line:', error);
      if (requestId !== this.routeRequestId || this.routePoints.length < 2) {
        return false;
      }

      this.drawRoute([start, end], { fallback: true });
      this.routeDetails = { provider: 'direct-line', fallback: true };
      this.setStatus(this.t('regional.routeFallback'), 'fallback');
      this.linkCompletedDrawing(routeTopicId);
      return false;
    }
  }

  async fetchRoute(start, end) {
    const profileConfig = ROUTING_PROFILES[this.routeProfile] || ROUTING_PROFILES.bike;
    const coordinates = `${start[1]},${start[0]};${end[1]},${end[0]}`;
    const url = new URL(`${profileConfig.endpoint}/route/v1/${profileConfig.profile}/${coordinates}`);
    url.searchParams.set('overview', 'full');
    url.searchParams.set('geometries', 'geojson');
    url.searchParams.set('alternatives', 'true');
    url.searchParams.set('steps', 'false');

    const response = await fetch(url.toString(), {
      headers: { Accept: 'application/json' }
    });

    if (!response.ok) {
      throw new Error(`Routing HTTP ${response.status}`);
    }

    const payload = await response.json();
    const routes = Array.isArray(payload?.routes) ? payload.routes : [];
    if (payload?.code !== 'Ok' || routes.length === 0) {
      throw new Error(payload?.code || 'No route returned');
    }

    const sortedRoutes = routes
      .filter(route => route?.geometry?.type === 'LineString' && Array.isArray(route.geometry.coordinates))
      .sort((a, b) => {
        const key = this.routePreference === 'fastest' ? 'duration' : 'distance';
        return (Number(a[key]) || Infinity) - (Number(b[key]) || Infinity);
      });
    const route = sortedRoutes[0];
    if (!route) {
      throw new Error('No drawable route returned');
    }

    return {
      distance: Number(route.distance) || 0,
      duration: Number(route.duration) || 0,
      points: route.geometry.coordinates.map(([lon, lat]) => [lat, lon])
    };
  }

  async waitForRouteSlot() {
    const elapsed = Date.now() - this.lastRouteRequestAt;
    const waitMs = Math.max(0, 1050 - elapsed);
    if (waitMs > 0) {
      await new Promise(resolve => setTimeout(resolve, waitMs));
    }
    this.lastRouteRequestAt = Date.now();
  }

  drawRoute(points = [], options = {}) {
    if (!this.map || !this.L || points.length < 2) return false;
    const { fallback = false } = options;
    this.clearRouteLayer();
    this.routeGeometry = points.map(pair => [...pair]);
    this.routeLayer = this.L.polyline(points, {
      color: fallback ? '#ffb74d' : '#00d4ff',
      weight: fallback ? 4 : 7,
      opacity: fallback ? 0.88 : 0.95,
      lineCap: 'round',
      lineJoin: 'round',
      dashArray: fallback ? '8 8' : null,
      className: fallback ? 'regional-route-direct' : 'regional-route-path'
    }).addTo(this.map);
    this.routeLayer.bringToFront?.();

    const bounds = this.L.latLngBounds(points);
    if (bounds.isValid?.()) {
      this.map.fitBounds(bounds, {
        animate: true,
        padding: [44, 44],
        maxZoom: 15
      });
    }
    return true;
  }

  formatRouteSummary(route = {}) {
    const distanceKm = Math.max(0, Number(route.distance) || 0) / 1000;
    const durationMinutes = Math.max(1, Math.round((Number(route.duration) || 0) / 60));
    return {
      distance: distanceKm >= 10 ? distanceKm.toFixed(0) : distanceKm.toFixed(1),
      duration: String(durationMinutes),
      mode: this.t(`regional.route${this.routeProfile === 'foot' ? 'Walk' : this.routeProfile === 'driving' ? 'Road' : 'Bike'}`)
    };
  }

  getMeteoSeverityRank(severity = '') {
    const ranks = { severe: 4, warning: 3, notable: 2, watch: 1 };
    return ranks[String(severity || '').toLowerCase()] || 0;
  }

  getMeteoSeverityColor(severity = '') {
    const colors = {
      severe: '#ff2d55',
      warning: '#ffb020',
      notable: '#ffd166',
      watch: '#4fc3f7'
    };
    return colors[String(severity || '').toLowerCase()] || colors.watch;
  }

  getRegionalMarkerColor(point = {}) {
    if (point.isRegionalStormWatch) return point.markerColor || '#80ccf5';
    if (point.isAutoMeteoEvent) {
      return this.getMeteoSeverityColor(point.severity);
    }
    return this.getLayerColor(point.category);
  }

  getMeteoTooltipLine(point = {}) {
    const meteo = point.meteo || {};
    const parts = [];
    if (point.severity) parts.push(String(point.severity).toUpperCase());
    if (point.eventType) parts.push(point.eventType);
    if (Number.isFinite(Number(meteo.temperature))) parts.push(`${Number(meteo.temperature).toFixed(1)} deg C`);
    if (Number.isFinite(Number(meteo.precipitationMaxMmH ?? meteo.precipitation))) {
      parts.push(`${Number(meteo.precipitationMaxMmH ?? meteo.precipitation).toFixed(1)} mm/h rain`);
    }
    if (Number.isFinite(Number(meteo.windGustMaxKmh ?? meteo.windGust))) {
      parts.push(`${Number(meteo.windGustMaxKmh ?? meteo.windGust).toFixed(0)} km/h gust`);
    }
    return meteoMetricLines(point).join(' | ') || parts.join(' | ') || 'Live meteo';
  }

  getMeteoSurfaceStateLabel(cloudSurfaceActive = false, warningSurfaceActive = false) {
    if (cloudSurfaceActive && warningSurfaceActive) return this.t('regional.meteoSurfaceBoth');
    if (cloudSurfaceActive) return this.t('regional.meteoSurfaceCloudsOnly');
    if (warningSurfaceActive) return this.t('regional.meteoSurfaceWarningsOnly');
    return this.t('regional.meteoSurfaceHidden');
  }

  addLeafletMarker(L, point) {
    const color = this.getRegionalMarkerColor(point);
    const topicId = this.getTopicKey(point);
    const title = point.title || 'Untitled topic';
    const location = [point.region, point.country].filter(Boolean).join(', ') || 'Approximate Europe';
    const isRealtimeMeteo = !!point.isRealtimeMeteo || point.category === 'meteo-live';
    const isMeteoWarning = !!point.isAutoMeteoEvent;
    const marker = L.circleMarker([point.lat, point.lon], {
      radius: isMeteoWarning ? 12 : (isRealtimeMeteo ? 10 : 8),
      color: isMeteoWarning ? '#ffffff' : (isRealtimeMeteo ? '#e0f7ff' : '#ffffff'),
      weight: isMeteoWarning ? 3 : (isRealtimeMeteo ? 2.25 : 1.5),
      fillColor: color,
      fillOpacity: isMeteoWarning ? 0.94 : (isRealtimeMeteo ? 0.82 : 0.95)
    });

    marker.bindTooltip(`
      ${point.isRegionalStormWatch ? '<small>Watch reference point only · not an official warning location</small><br>' : ''}
      ${isRealtimeMeteo ? weatherPreviewHtml(point,value=>this.escapeHtml(value)) : ''}
      <strong>${this.escapeHtml(title)}</strong><br>
      <span>${this.escapeHtml(location)}</span>
      ${isRealtimeMeteo ? `<br><span>${this.escapeHtml(this.getMeteoTooltipLine(point))}</span>` : ''}
    `, {
      direction: 'top',
      opacity: 0.96,
      sticky: true
    });

    marker.on('click', () => {
      this.updateTerrainReadout([[point.lat,point.lon]],[this.getPointElevation(point)]);
      if (this.callbacks.onTopicSelect) {
        this.callbacks.onTopicSelect(point);
      }
    });

    marker.addTo(this.markerLayer);
    marker.__isRealtimeMeteo = isRealtimeMeteo;
    marker.__isMeteoWarning = isMeteoWarning;
    marker.__baseFillColor = color;
    marker.__baseFillOpacity = isMeteoWarning ? 0.94 : (isRealtimeMeteo ? 0.82 : 0.95);
    marker.__baseOutlineColor = isMeteoWarning ? '#ffffff' : (isRealtimeMeteo ? '#e0f7ff' : '#ffffff');
    marker.__baseWeight = isMeteoWarning ? 3 : (isRealtimeMeteo ? 2.25 : 1.5);
    this.markerByTopicId.set(topicId, marker);
    this.styleLeafletMarker(marker, topicId === this.activeTopicId);
    if (isRealtimeMeteo) {
      const symbol=L.marker([point.lat,point.lon],{icon:L.divIcon({className:'regional-weather-symbol',iconSize:[46,40],iconAnchor:[23,20],html:weatherSymbolSvg(point)}),interactive:false,keyboard:false});
      symbol.addTo(this.markerLayer);
      marker.setStyle({fillOpacity:.08,opacity:.25});
    }
    this.addReliefHeightMarker(L, point);
  }

  async updateTerrainReadout(points=[],explicit=[]) {
    const version=this.terrainReadoutVersion=(this.terrainReadoutVersion || 0)+1;
    const output=this.element?.querySelector('#regional-terrain-readout');
    if (!output) return;
    clearTimeout(this.terrainHideTimer);
    output.hidden = true;
    if (!points.length || (points.length === 1 && this.authorMode === 'drag')) return;
    this.terrainMeasure ||= new TerrainMeasureManager();
    try {
      const heights=await Promise.all(points.map((pair,index)=>Number.isFinite(explicit[index])?explicit[index]:this.terrainMeasure.elevation(pair)));
      if (version!==this.terrainReadoutVersion || !this.visible) return;
      const slope=points.length===2?segmentSlope(points[0],points[1],heights[0],heights[1]):null;
      output.textContent = slope
        ? 'Last segment · ' + heights.map(h => Math.round(h) + ' m').join(' → ') + ' · Slope ' + slope.percent.toFixed(1) + '%'
        : 'Approximate elevation · ' + Math.round(heights[0]) + ' m';
      output.title = 'Open-Meteo / Copernicus DEM · 90 m grid';
      output.hidden = false;
      this.terrainHideTimer = setTimeout(() => { output.hidden = true; }, 6000);
    } catch {
      if (version === this.terrainReadoutVersion) output.hidden = true;
    }
  }

  isReliefActive() {
    return !!this.activeLayers?.has(REGIONAL_RELIEF_LAYER_ID);
  }

  updateReliefLabelScale() {
    const zoom = this.map?.getZoom?.() ?? 4;
    const size = zoom >= 12 ? 16 : zoom >= 9 ? 12 : 8;
    this.element?.style.setProperty('--regional-relief-label-size', `${size}px`);
  }

  syncReliefLayer(L = this.L) {
    if (!this.map || !L) return;
    this.updateReliefLabelScale();

    if (!this.isReliefActive()) {
      if (this.reliefTileLayer) this.map.removeLayer(this.reliefTileLayer);
      this.reliefTileLayer = null;
      this.element?.classList.remove('regional-relief-active');
      return;
    }

    if (!this.map.getPane('regionalReliefPane')) {
      const pane = this.map.createPane('regionalReliefPane');
      pane.style.zIndex = '215';
      pane.style.pointerEvents = 'none';
    }

    if (!this.reliefTileLayer) {
      this.reliefTileLayer = L.tileLayer(OPEN_TOPO_TILE_URL, {
        pane: 'regionalReliefPane',
        maxZoom: 17,
        opacity: 0.9,
        className: 'regional-relief-tiles',
        attribution: 'Map data &copy; OpenStreetMap contributors | SRTM | Map style &copy; OpenTopoMap (CC-BY-SA)'
      }).addTo(this.map);
    }
    this.element?.classList.add('regional-relief-active');
  }

  getPointElevation(point = {}) {
    const rawElevation = point.elevation ?? point.altitude ?? point.heightAboveSeaLevel;
    const explicit = rawElevation == null || rawElevation === '' ? NaN : Number(rawElevation);
    if (Number.isFinite(explicit)) return explicit;
    const cached = Number(this.reliefElevationCache.get(this.getTopicKey(point)));
    return Number.isFinite(cached) ? cached : null;
  }

  addReliefHeightMarker(L, point) {
    if (!this.isReliefActive() || !this.markerLayer) return;
    const elevation = this.getPointElevation(point);
    if (!Number.isFinite(elevation)) return;

    const height = this.clamp(18 + Math.log10(Math.max(1, elevation + 1)) * 17, 18, 70);
    const icon = L.divIcon({
      className: 'regional-relief-height-icon',
      iconSize: [42, Math.ceil(height + 18)],
      iconAnchor: [21, Math.ceil(height + 9)],
      html: `<span class="regional-relief-height-label ${elevation*100<65?'below-scenario':''}" title="Terrain model estimate above sea level; 65 cm scenario comparison is not a flood prediction">${this.escapeHtml(elevationLabel(elevation))}</span><i style="height:${height.toFixed(1)}px"></i>`
    });
    L.marker([point.lat, point.lon], {
      icon,
      interactive: false,
      keyboard: false,
      pane: 'markerPane'
    }).addTo(this.markerLayer);
  }

  async loadVisiblePointElevations() {
    if (!this.visible || !this.map || !this.isReliefActive() || this.reliefElevationPromise) return;
    const bounds = this.map.getBounds();
    const pending = this.points
      .filter(point => Number.isFinite(point.lat) && Number.isFinite(point.lon))
      .filter(point => bounds.contains([point.lat, point.lon]))
      .filter(point => !Number.isFinite(this.getPointElevation(point)))
      .slice(0, 80);
    if (!pending.length) return;

    const url = new URL(ELEVATION_API_URL);
    url.searchParams.set('latitude', pending.map(point => point.lat).join(','));
    url.searchParams.set('longitude', pending.map(point => point.lon).join(','));

    this.reliefElevationPromise = fetch(url.toString(), { headers: { Accept: 'application/json' } })
      .then(response => {
        if (!response.ok) throw new Error(`Elevation HTTP ${response.status}`);
        return response.json();
      })
      .then(payload => {
        const elevations = Array.isArray(payload?.elevation) ? payload.elevation : [];
        pending.forEach((point, index) => {
          const rawElevation = elevations[index];
          const elevation = rawElevation == null ? NaN : Number(rawElevation);
          if (Number.isFinite(elevation)) this.reliefElevationCache.set(this.getTopicKey(point), elevation);
        });
        if (this.visible && this.isReliefActive() && this.map && this.L) {
          this.refreshLeafletLayers(this.getCurrentView());
        }
      })
      .catch(error => console.debug('[Regional Relief] Elevation lookup unavailable:', error))
      .finally(() => {
        this.reliefElevationPromise = null;
      });
  }

  addMeteoOverlay(L) {
    const meteoPoints = this.getMeteoOverlayPoints();
    if (!this.map || meteoPoints.length === 0) return;
    const showCloudSurface = this.isMeteoCloudSurfaceActive();
    const showWarningSurface = this.isMeteoWarningSurfaceActive();
    if (!showCloudSurface && !showWarningSurface) return;

    if (!this.map.getPane('regionalMeteoPane')) {
      const pane = this.map.createPane('regionalMeteoPane');
      pane.style.zIndex = '380';
      pane.style.pointerEvents = 'none';
    }

    this.meteoOverlayLayer = L.layerGroup().addTo(this.map);

    meteoPoints.forEach((point) => {
      const meteo = point.meteo || {};
      const cloudCover = this.clamp(Number(meteo.cloudCover) || 0, 0, 100);
      const precipitation = Math.max(0, Number(meteo.precipitation) || 0);
      const windSpeed = Math.max(0, Number(meteo.windSpeed) || 0);
      const cloudOpacity = 0.07 + (cloudCover / 100) * 0.16;
      const cloudRadius = 110000 + cloudCover * 3200 + Math.min(windSpeed, 45) * 1400;
      const severityRank = this.getMeteoSeverityRank(point.severity);
      const severityColor = severityRank >= 2 ? this.getMeteoSeverityColor(point.severity) : '';
      const cloudColor = severityColor || (precipitation > 0.05 ? '#57a9c7' : '#6bb8c2');
      const rainColor = severityColor || '#167fa7';
      const cloudWeight = severityRank >= 3 ? 1.8 : 1;
      const cloudLineOpacity = severityRank >= 2 ? 0.46 : 0.22;
      const cloudFillBoost = severityRank >= 3 ? 0.08 : (severityRank >= 2 ? 0.04 : 0);

      if (showCloudSurface) {
        L.circle([point.lat, point.lon], {
          pane: 'regionalMeteoPane',
          radius: cloudRadius,
          color: cloudColor,
          weight: cloudWeight,
          opacity: cloudLineOpacity,
          fillColor: cloudColor,
          fillOpacity: Math.min(0.34, cloudOpacity + cloudFillBoost),
          interactive: false,
          className: `regional-meteo-cloud-field severity-${this.escapeHtml(String(point.severity || 'watch'))}`
        }).addTo(this.meteoOverlayLayer);

        if (precipitation > 0.03) {
          L.circle([point.lat, point.lon], {
            pane: 'regionalMeteoPane',
            radius: 90000 + Math.min(precipitation, 3) * 85000,
            color: rainColor,
            weight: severityRank >= 2 ? 2 : 1.5,
            opacity: severityRank >= 2 ? 0.56 : 0.34,
            fillColor: rainColor,
            fillOpacity: Math.min(0.42, 0.14 + Math.min(precipitation, 2) * 0.06 + cloudFillBoost),
            interactive: false,
            className: `regional-meteo-rain-field severity-${this.escapeHtml(String(point.severity || 'watch'))}`
          }).addTo(this.meteoOverlayLayer);
        }
      }

      if (showWarningSurface && point.isAutoMeteoEvent) {
        const warningColor = this.getMeteoSeverityColor(point.severity);
        L.circle([point.lat, point.lon], {
          pane: 'regionalMeteoPane',
          radius: 65000 + Math.min(120000, Math.max(0, Number(point.severityScore) || 0) * 1400),
          color: warningColor,
          weight: 2,
          opacity: 0.66,
          fillColor: warningColor,
          fillOpacity: 0.08,
          interactive: false,
          className: `regional-meteo-warning-field severity-${this.escapeHtml(String(point.severity || 'watch'))}`
        }).addTo(this.meteoOverlayLayer);
      }
    });

    this.addMeteoLegendControl(L, meteoPoints, { showCloudSurface, showWarningSurface });
  }

  refreshMeteoSurfaceControls() {
    if (this.map && this.L) {
      this.clearMeteoOverlay();
      this.addMeteoOverlay(this.L);
    }

    const digest = this.element?.querySelector('.regional-meteo-digest');
    const nextDigest = this.renderMeteoDigest();
    if (digest && nextDigest) {
      digest.outerHTML = nextDigest;
    } else if (!digest && nextDigest) {
      this.element?.querySelector('.regional-map-canvas')?.insertAdjacentHTML('afterbegin', nextDigest);
    } else if (digest && !nextDigest) {
      digest.remove();
    }
  }

  toggleMeteoCloudSurface() {
    this.meteoCloudSurfaceHidden = !this.meteoCloudSurfaceHidden;
    this.refreshMeteoSurfaceControls();
    this.setStatus(
      this.meteoCloudSurfaceHidden ? this.t('regional.meteoCloudsOff') : this.t('regional.meteoCloudsOn'),
      'ready'
    );
  }

  toggleMeteoWarningSurface() {
    this.meteoWarningSurfaceHidden = !this.meteoWarningSurfaceHidden;
    this.refreshMeteoSurfaceControls();
    this.setStatus(
      this.meteoWarningSurfaceHidden ? this.t('regional.meteoWarningsOff') : this.t('regional.meteoWarningsOn'),
      'ready'
    );
  }

  addMeteoLegendControl(L, meteoPoints, options = {}) {
    if (!this.map || meteoPoints.length === 0) return;

    const showCloudSurface = options.showCloudSurface ?? this.isMeteoCloudSurfaceActive();
    const showWarningSurface = options.showWarningSurface ?? this.isMeteoWarningSurfaceActive();
    const avgCloud = meteoPoints.reduce((sum, point) => sum + (Number(point.meteo?.cloudCover) || 0), 0) / meteoPoints.length;
    const wetCount = meteoPoints.filter(point => Number(point.meteo?.precipitation) > 0.03).length;
    const warningCount = meteoPoints.filter(point => point.isAutoMeteoEvent).length;
    const RegionalMeteoLegend = L.Control.extend({
      options: { position: 'bottomright' },
      onAdd() {
        const wrapper = L.DomUtil.create('div', 'regional-meteo-legend');
        wrapper.innerHTML = `
          <strong>Meteo surface</strong>
          ${showCloudSurface ? `<span><i class="cloud"></i>${Math.round(avgCloud)}% clouds avg</span>` : ''}
          ${showCloudSurface ? `<span><i class="rain"></i>${wetCount} rain sample${wetCount === 1 ? '' : 's'}</span>` : ''}
          ${showWarningSurface && warningCount ? `<span><i class="warning"></i>${warningCount} warning signal${warningCount === 1 ? '' : 's'}</span>` : ''}
        `;
        L.DomEvent.disableClickPropagation(wrapper);
        L.DomEvent.disableScrollPropagation(wrapper);
        return wrapper;
      }
    });

    this.meteoLegendControl = new RegionalMeteoLegend();
    this.meteoLegendControl.addTo(this.map);
  }

  refreshLeafletLayers(previousView = null) {
    if (!this.map || !this.L) return false;

    this.clearDynamicLeafletLayers();
    this.syncReliefLayer(this.L);
    this.addMeteoOverlay(this.L);
    this.markerLayer = this.L.layerGroup().addTo(this.map);
    this.points.forEach((point) => this.addLeafletMarker(this.L, point));
    this.loadVisiblePointElevations();
    this.renderFallbackPins();
    this.refreshSearchSuggestions();

    if (this.activeTopicId) {
      this.setActiveLeafletMarker(this.activeTopicId);
    }

    if (previousView) {
      this.restoreMapView(previousView);
    }

    this.setStatus(`OpenStreetMap updated with ${this.points.length} topic pin${this.points.length === 1 ? '' : 's'} from available coordinates.`, 'ready');
    return true;
  }

  clearDynamicLeafletLayers() {
    if (this.map && this.markerLayer) {
      this.map.removeLayer(this.markerLayer);
    }
    this.clearMeteoOverlay();

    this.markerLayer = null;
    this.markerByTopicId.clear();
  }

  clearMeteoOverlay() {
    if (this.map && this.meteoOverlayLayer) {
      this.map.removeLayer(this.meteoOverlayLayer);
    }
    if (this.map && this.meteoLegendControl) {
      this.map.removeControl(this.meteoLegendControl);
    }

    this.meteoOverlayLayer = null;
    this.meteoLegendControl = null;
  }

  showFallbackMap(message) {
    const fallback = this.element?.querySelector('#regional-map-fallback');
    const mapElement = this.element?.querySelector('#regional-leaflet-map');
    if (fallback) fallback.classList.remove('hidden');
    if (mapElement) mapElement.classList.add('hidden');
    this.setStatus(message, 'fallback');

    if (this.activeTopicId) {
      const activePoint = this.points.find(point => this.getTopicKey(point) === this.activeTopicId);
      if (activePoint) {
        this.focusFallbackCoordinate(activePoint.lat, activePoint.lon, { scale: 2.1 });
      }
    }
  }

  destroyLeafletMap() {
    document.body.classList.remove('regional-map-search-open');
    this.clearDynamicLeafletLayers();
    this.clearPath({ silent: true });
    this.clearRoute({ silent: true });
    this.clearDraftPoint({ silent: true });
    this.actionHistory = [];
    this.redoHistory = [];
    this.searchMarker = null;
    this.searchControl = null;
    this.searchToggleButton = null;
    if (this.statusTimer) {
      window.clearTimeout(this.statusTimer);
      this.statusTimer = null;
    }
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
    this.reliefTileLayer = null;
    this.element?.classList.remove('regional-relief-active');
    this.L = null;
  }

  fitTopicBounds() {
    if (!this.map || !this.L || this.points.length === 0) return false;

    const coordinates = this.getFitPoints()
      .filter(point => Number.isFinite(point.lat) && Number.isFinite(point.lon))
      .map(point => [point.lat, point.lon]);

    if (coordinates.length === 0) return false;

    if (coordinates.length === 1) {
      this.map.setView(coordinates[0], 8, { animate: false });
      return true;
    }

    this.map.fitBounds(this.L.latLngBounds(coordinates), {
      animate: false,
      padding: [64, 64],
      maxZoom: 7
    });
    return true;
  }

  getCurrentView() {
    if (!this.map?.getCenter || !this.map?.getZoom) return null;

    const center = this.map.getCenter();
    const zoom = this.map.getZoom();
    if (!center || !Number.isFinite(center.lat) || !Number.isFinite(center.lng) || !Number.isFinite(zoom)) return null;

    return { center: [center.lat, center.lng], zoom };
  }

  restoreMapView(view) {
    if (!this.map || !view?.center || !Number.isFinite(view.zoom)) return false;

    this.map.setView(view.center, view.zoom, { animate: false });
    return true;
  }

  getFitPoints() {
    const nonMeteoPoints = this.points.filter(point => !point.isRegionalStormWatch && !point.isRealtimeMeteo && point.category !== METEO_REALTIME_LAYER_ID);
    const europeanNonMeteo = nonMeteoPoints.filter(point => this.isInEurope(point));
    if (europeanNonMeteo.length) return europeanNonMeteo;

    const europeanPoints = this.points.filter(point => this.isInEurope(point));
    if (europeanPoints.length) return europeanPoints;

    return nonMeteoPoints.length ? nonMeteoPoints : this.points;
  }

  focusTopic(point, options = {}) {
    const target = this.findRegionalPoint(point) || this.ensureTopic(point);
    if (!target) return false;

    const topicId = this.getTopicKey(target);
    this.activeTopicId = topicId;
    if (!target.isRegionalStormWatch) this.updateTerrainReadout([[target.lat,target.lon]],[this.getPointElevation(target)]);
    this.updateFallbackPinFocus();
    this.setActiveLeafletMarker(topicId);

    const title = target.title || 'Selected topic';
    this.focusFallbackCoordinate(target.lat, target.lon, { scale: options.fallbackScale || 2.1 });

    if (this.map) {
      const currentZoom = typeof this.map.getZoom === 'function' ? this.map.getZoom() : 4;
      const zoom = Math.max(options.zoom || 8, currentZoom || 4);
      this.map.setView([target.lat, target.lon], zoom, { animate: true });

      const marker = this.markerByTopicId.get(topicId);
      marker?.openTooltip?.();

      if (options.announce !== false) {
        this.setStatus(`Focused regional map on ${title}.`, 'ready');
      }
    } else if (options.announce !== false) {
      this.setStatus(`Selected ${title}. Map will focus when it finishes loading.`, 'loading');
    }

    this.notifyLocationFocus({
      lat: target.lat,
      lon: target.lon,
      label: title,
      source: 'topic',
      precision: target.locationPrecision || 'region'
    });

    return true;
  }

  findRegionalPoint(point = {}) {
    const primaryKeys = [
      point.regionalMapId,
      point.id
    ].filter(value => value !== undefined && value !== null).map(String);
    const fallbackKeys = [
      point.originalTopicId
    ].filter(value => value !== undefined && value !== null).map(String);

    return this.points.find(item => primaryKeys.includes(this.getTopicKey(item)))
      || this.points.find(item => String(item.id) === String(point.id))
      || this.points.find(item => item.title && item.title === point.title)
      || this.points.find(item => fallbackKeys.includes(this.getTopicKey(item)));
  }

  ensureTopic(point = {}) {
    const regionalPoint = this.withFallbackCoordinates(point, this.points.length);
    if (!regionalPoint) return null;

    const topicId = this.getTopicKey(regionalPoint);
    if (!topicId) return null;

    const existingIndex = this.points.findIndex(item => this.getTopicKey(item) === topicId);
    if (existingIndex >= 0) {
      this.points[existingIndex] = {
        ...this.points[existingIndex],
        ...regionalPoint,
        forceRegionalPin: true
      };
    } else {
      this.points.push({
        ...regionalPoint,
        forceRegionalPin: true
      });
    }

    const target = this.points.find(item => this.getTopicKey(item) === topicId);
    this.upsertLeafletMarker(target);
    this.renderFallbackPins();
    this.refreshSearchSuggestions();
    return target;
  }

  getTopicKey(point = {}) {
    return String(point.regionalMapId ?? point.id ?? point.title ?? '');
  }

  upsertLeafletMarker(point) {
    if (!point || !this.map || !this.L || !this.markerLayer) return;

    const topicId = this.getTopicKey(point);
    const marker = this.markerByTopicId.get(topicId);
    if (marker?.setLatLng) {
      marker.setLatLng([point.lat, point.lon]);
      marker.__baseFillColor = this.getLayerColor(point.category);
      return;
    }

    this.addLeafletMarker(this.L, point);
  }

  renderFallbackPins() {
    const pinLayer = this.element?.querySelector('.regional-map-pins');
    if (!pinLayer) return;

    pinLayer.innerHTML = this.points.map((point, index) => this.renderPin(point, index)).join('');
    this.updateFallbackPinFocus();
  }

  refreshSearchSuggestions() {
    const suggestions = this.element?.querySelector('#regional-topic-suggestions');
    if (!suggestions) return;

    suggestions.innerHTML = this.renderTopicSuggestionOptions();
  }

  setActiveLeafletMarker(topicId) {
    this.markerByTopicId.forEach((marker, key) => {
      this.styleLeafletMarker(marker, key === topicId);
    });
  }

  styleLeafletMarker(marker, isActive = false) {
    if (!marker?.setStyle) return;

    const baseRadius = marker.__isMeteoWarning ? 12 : (marker.__isRealtimeMeteo ? 10 : 8);
    const baseWeight = marker.__baseWeight || 1.5;
    marker.setStyle({
      radius: isActive ? baseRadius + 4 : baseRadius,
      color: marker.__baseOutlineColor || '#ffffff',
      weight: isActive ? baseWeight + 1.25 : baseWeight,
      fillColor: isActive ? '#ffeb3b' : (marker.__baseFillColor || '#00d4ff'),
      fillOpacity: isActive ? 1 : (marker.__baseFillOpacity || 0.95)
    });

    if (isActive) {
      marker.bringToFront?.();
    }
  }

  updateFallbackPinFocus() {
    if (!this.element) return;

    const fallbackVisible = !this.element.querySelector('#regional-map-fallback')?.classList.contains('hidden');
    this.element.querySelectorAll('.regional-map-pin').forEach((pin) => {
      const isActive = pin.dataset.topicId === this.activeTopicId;
      pin.classList.toggle('active', isActive);
      if (isActive) {
        pin.setAttribute('aria-current', 'true');
        if (fallbackVisible) {
          pin.focus?.({ preventScroll: true });
        }
      } else {
        pin.removeAttribute('aria-current');
      }
    });
  }

  focusFallbackCoordinate(lat, lon, options = {}) {
    const fallback = this.element?.querySelector('#regional-map-fallback');
    if (!fallback) return false;

    const bounds = fallback.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return false;

    const position = this.project(lat, lon);
    const scale = options.scale || 2;
    const targetX = (position.x / 100) * bounds.width;
    const targetY = (position.y / 100) * bounds.height;
    const minX = bounds.width * (1 - scale);
    const minY = bounds.height * (1 - scale);
    const translateX = Math.min(0, Math.max(minX, (bounds.width / 2) - (targetX * scale)));
    const translateY = Math.min(0, Math.max(minY, (bounds.height / 2) - (targetY * scale)));

    fallback.style.transformOrigin = '0 0';
    fallback.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
    fallback.dataset.focused = 'true';
    return true;
  }

  setStatus(message, state = 'loading') {
    const status = this.element?.querySelector('#regional-map-status');
    if (!status) return;
    if (this.statusTimer) {
      window.clearTimeout(this.statusTimer);
      this.statusTimer = null;
    }
    status.textContent = message;
    status.className = `regional-map-status ${state}`;
    if (message && state === 'ready') {
      this.statusTimer = window.setTimeout(() => {
        if (status.isConnected && status.textContent === message) {
          status.textContent = '';
          status.className = 'regional-map-status';
        }
        this.statusTimer = null;
      }, 2200);
    }
  }

  renderSearchControl() {
    return `
      <form id="regional-map-search-panel" class="regional-map-search hidden ${this.drawingToolsExpanded ? '' : 'tools-collapsed'}" data-regional-map-search>
        <button
          type="button"
          class="regional-map-panel-collapse"
          data-action="toggle-regional-map-panel-collapse"
          aria-label="${this.escapeHtml(this.t('regional.collapseTools'))}"
          title="${this.escapeHtml(this.t('regional.collapseTools'))}"
          aria-expanded="true"
        >
          <svg class="regional-panel-collapse-icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path d="M8 5L13 10L8 15" />
          </svg>
        </button>
        <label for="regional-map-search-input">${this.escapeHtml(this.t('map.search'))}</label>
        <div class="regional-map-search-row">
          <input
            id="regional-map-search-input"
            type="search"
            name="regionalMapSearch"
            list="regional-topic-suggestions"
            autocomplete="off"
            placeholder="${this.escapeHtml(this.t('auto.componentsRegionalmap.topicAddressCityOr50854'))}"
          >
          <button type="submit">${this.escapeHtml(this.t('auto.componentsRegionalmap.find'))}</button>
        </div>
        <label class="regional-personal-location"><input type="checkbox" id="regional-set-personal-location"> ${this.escapeHtml(RegionalLocationManager.labels(this.getCurrentLanguage()).use)}</label>
        <datalist id="regional-topic-suggestions">${this.renderTopicSuggestionOptions()}</datalist>
        <div id="regional-map-search-feedback" class="regional-map-search-feedback" aria-live="polite"></div>
        ${this.renderAuthorToolbar()}
      </form>
    `;
  }

  toggleSearchPanel(button) {
    const panel = this.element?.querySelector('#regional-map-search-panel');
    if (!panel) return;

    const willOpen = panel.classList.contains('hidden');
    if (!willOpen) {
      this.closeSearchPanel();
      return;
    }

    this.searchPanelCollapsed = false;
    panel.classList.remove('hidden');
    panel.classList.remove('collapsed-side');
    document.body.classList.add('regional-map-search-open');
    document.body.classList.remove('regional-map-search-collapsed');
    button?.classList.toggle('active', true);
    button?.setAttribute('aria-expanded', 'true');
    this.updateSearchPanelCollapseButton(panel);

    if (willOpen) {
      panel.querySelector('#regional-map-search-input')?.focus();
    }
  }

  closeSearchPanel() {
    const panel = this.element?.querySelector('#regional-map-search-panel');
    if (!panel || panel.classList.contains('hidden')) return;

    this.searchPanelCollapsed = false;
    panel.classList.add('hidden');
    panel.classList.remove('collapsed-side');
    document.body.classList.remove('regional-map-search-open');
    document.body.classList.remove('regional-map-search-collapsed');
    this.searchToggleButton?.classList.remove('active');
    this.searchToggleButton?.setAttribute('aria-expanded', 'false');
    this.updateSearchPanelCollapseButton(panel);
  }

  toggleSearchPanelCollapsed() {
    const panel = this.element?.querySelector('#regional-map-search-panel');
    if (!panel || panel.classList.contains('hidden')) return;

    this.searchPanelCollapsed = !panel.classList.contains('collapsed-side');
    panel.classList.toggle('collapsed-side', this.searchPanelCollapsed);
    document.body.classList.toggle('regional-map-search-collapsed', this.searchPanelCollapsed);
    this.updateSearchPanelCollapseButton(panel);

    if (!this.searchPanelCollapsed) {
      panel.querySelector('#regional-map-search-input')?.focus();
    }
  }

  updateSearchPanelCollapseButton(panel = this.element?.querySelector('#regional-map-search-panel')) {
    const button = panel?.querySelector('[data-action="toggle-regional-map-panel-collapse"]');
    if (!button) return;

    const collapsed = panel.classList.contains('collapsed-side');
    const label = this.t(collapsed ? 'regional.expandTools' : 'regional.collapseTools');
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
    button.setAttribute('aria-expanded', String(!collapsed));
  }

  handleDocumentClick(event) {
    if (!this.visible || !this.element) return;

    const panel = this.element.querySelector('#regional-map-search-panel');
    if (!panel || panel.classList.contains('hidden')) return;

    const target = event.target;
    if (!(target instanceof Element)) return;
    if (panel.contains(target) || target.closest('#regional-drawing-controls, .regional-map-search-toggle, [data-action="regional-search"]')) return;

    this.closeSearchPanel();
  }

  renderTopicSuggestionOptions() {
    return this.points
      .slice()
      .sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')))
      .slice(0, 80)
      .map((point) => {
        const title = this.escapeHtml(point.title || 'Untitled topic');
        const location = this.escapeHtml([point.region, point.country].filter(Boolean).join(', '));
        return `<option value="${title}">${location}</option>`;
      })
      .join('');
  }

  async handleSearchSubmit(event) {
    const form = event.target.closest('[data-regional-map-search]');
    if (!form) return;

    event.preventDefault();
    const input = form.querySelector('#regional-map-search-input');
    const query = input?.value?.trim();
    if (!query) {
      this.setSearchFeedback('Type a topic, address, city, or coordinates.');
      return;
    }

    if (form.querySelector('#regional-set-personal-location')?.checked) {
      this.setSearchFeedback(RegionalLocationManager.labels(this.getCurrentLanguage()).checking);
      try {
        const context = await RegionalLocationManager.resolve(query);
        const settings = Settings.set({ regionalHomeLocation: context });
        if (!settings) throw new Error('Could not save the location on this device.');
        window.dispatchEvent(new CustomEvent('personalLocationChanged', { detail: { context, settings } }));
        this.setSearchFeedback(RegionalLocationManager.labels(this.getCurrentLanguage()).saved + context.label);
      } catch (error) { this.setSearchFeedback(error.message); }
      return;
    }
    const topic = this.findTopicByQuery(query);
    if (topic) {
      this.focusTopic(topic, { zoom: 9 });
      this.setSearchFeedback(`Found topic: ${topic.title || 'Untitled topic'}.`);
      if (this.callbacks.onTopicSelect) {
        this.callbacks.onTopicSelect(topic);
      }
      return;
    }

    const coordinate = this.parseCoordinateQuery(query);
    if (coordinate) {
      this.focusCoordinate(coordinate.lat, coordinate.lon, `Coordinates ${coordinate.lat.toFixed(4)}, ${coordinate.lon.toFixed(4)}`, {
        source: 'manual-coordinates',
        precision: 'address'
      });
      this.setSearchFeedback('Moved map to coordinates.');
      return;
    }

    await this.searchAddress(query);
  }

  findTopicByQuery(query = '') {
    const needle = query.toLowerCase();
    const normalize = (value = '') => String(value).toLowerCase();

    return this.points.find(point => normalize(point.title) === needle)
      || this.points.find(point => normalize(point.title).includes(needle))
      || this.points.find(point => [point.region, point.country].some(value => normalize(value).includes(needle)));
  }

  parseCoordinateQuery(query = '') {
    const match = query.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (!match) return null;

    const lat = Number(match[1]);
    const lon = Number(match[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;

    return { lat, lon };
  }

  async searchAddress(query) {
    this.setSearchFeedback(RegionalLocationManager.labels(this.getCurrentLanguage()).checking);
    try {
      const context = await RegionalLocationManager.resolve(query);
      this.focusCoordinate(context.lat, context.lon, context.label, { ...context, source: 'search' });
      this.setSearchFeedback(`Moved map to ${context.label}.`);
    } catch (error) {
      console.warn('[Regional Map] Address search failed:', error);
      this.setSearchFeedback(error.message || 'Address search is unavailable. Try coordinates.');
    }
  }

  focusCoordinate(lat, lon, label = 'Search result', options = {}) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return false;
    }

    if (!this.map || !this.L) {
      return this.focusCoordinateFallback(lat, lon, label, options);
    }

    const zoom = Number.isFinite(options.zoom) ? options.zoom : 11;
    this.map.setView([lat, lon], zoom, { animate: true });

    if (this.searchMarker) {
      this.searchMarker.remove();
      this.searchMarker = null;
    }

    this.searchMarker = this.L.circleMarker([lat, lon], {
      radius: 10,
      color: '#ffffff',
      weight: 2,
      fillColor: '#6fdc8c',
      fillOpacity: 0.95
    }).addTo(this.map);

    this.searchMarker.bindTooltip(`
      <strong>${this.escapeHtml(label)}</strong><br>
      <span>${lat.toFixed(4)}, ${lon.toFixed(4)}</span>
    `, {
      direction: 'top',
      opacity: 0.96,
      sticky: true
    }).openTooltip();

    this.setStatus(`Moved regional map to ${label}.`, 'ready');
    this.notifyLocationFocus({
      ...options,
      lat,
      lon,
      label,
      source: options.source || 'search',
      precision: options.precision || 'region'
    });
    return true;
  }

  focusCoordinateFallback(lat, lon, label = 'Search result', options = {}) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;

    const moved = this.focusFallbackCoordinate(lat, lon, { scale: 2.1 });
    if (moved) {
      this.setStatus(`Moved fallback regional map to ${label}.`, 'ready');
      this.notifyLocationFocus({
        ...options,
        lat,
        lon,
        label,
        source: options.source || 'search',
        precision: options.precision || 'region'
      });
    }
    return moved;
  }

  resolveSearchPrecision(result = {}) {
    const precisionSource = String(result.addresstype || result.type || '').toLowerCase();
    if (!precisionSource) return 'region';
    if (precisionSource.includes('country') || precisionSource.includes('continent')) return 'country';
    if (precisionSource.includes('state') || precisionSource.includes('province') || precisionSource.includes('region')) return 'region';
    if (precisionSource.includes('city') || precisionSource.includes('town') || precisionSource.includes('village') || precisionSource.includes('municipality')) return 'city';
    if (precisionSource.includes('house') || precisionSource.includes('building') || precisionSource.includes('street') || precisionSource.includes('road')) return 'address';
    return 'region';
  }

  notifyLocationFocus(context = {}) {
    if (!this.callbacks.onLocationFocus) return;
    this.callbacks.onLocationFocus(context);
  }

  setSearchFeedback(message = '') {
    const feedback = this.element?.querySelector('#regional-map-search-feedback');
    if (feedback) {
      feedback.textContent = message;
    }
  }

  renderEuropeSvg() {
    return `
      <svg class="regional-map-svg" viewBox="0 0 1000 640" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <radialGradient id="regionalSeaGlow" cx="50%" cy="48%" r="70%">
            <stop offset="0%" stop-color="rgba(0, 212, 255, 0.20)" />
            <stop offset="60%" stop-color="rgba(0, 70, 120, 0.10)" />
            <stop offset="100%" stop-color="rgba(2, 8, 20, 0.70)" />
          </radialGradient>
          <linearGradient id="regionalLand" x1="0%" x2="100%" y1="0%" y2="100%">
            <stop offset="0%" stop-color="rgba(111, 220, 140, 0.40)" />
            <stop offset="60%" stop-color="rgba(0, 212, 255, 0.18)" />
            <stop offset="100%" stop-color="rgba(255, 183, 77, 0.22)" />
          </linearGradient>
        </defs>
        <rect width="1000" height="640" fill="url(#regionalSeaGlow)" />
        <g class="regional-map-grid">
          <path d="M0 120H1000M0 240H1000M0 360H1000M0 480H1000" />
          <path d="M140 0V640M300 0V640M460 0V640M620 0V640M780 0V640M940 0V640" />
        </g>
        <path class="regional-landmass" d="M255 154 C310 96 420 82 512 118 C575 142 615 122 688 132 C790 146 876 214 868 292 C861 358 784 382 743 430 C703 477 726 536 662 559 C589 586 534 531 471 523 C403 514 358 576 294 539 C230 501 266 436 229 392 C190 346 124 342 128 276 C132 213 204 210 255 154Z" />
        <path class="regional-landmass island" d="M207 205 C238 177 280 186 294 223 C306 258 276 289 244 286 C204 282 177 233 207 205Z" />
        <path class="regional-landmass island" d="M341 421 C382 383 451 397 469 453 C485 503 439 548 391 533 C343 518 306 455 341 421Z" />
        <path class="regional-landmass island" d="M576 418 C616 392 674 424 669 475 C664 527 591 536 565 491 C550 465 550 435 576 418Z" />
        <path class="regional-landmass island" d="M714 462 C752 438 800 456 808 498 C815 535 769 568 731 548 C697 530 683 482 714 462Z" />
        <text x="190" y="170">UK / Ireland</text>
        <text x="390" y="230">France</text>
        <text x="545" y="210">Germany</text>
        <text x="608" y="330">Italy</text>
        <text x="348" y="462">Spain</text>
        <text x="642" y="110">Nordic</text>
        <text x="720" y="300">East EU</text>
      </svg>
    `;
  }

  renderPin(point, index) {
    const position = this.project(point.lat, point.lon);
    const color = this.getLayerColor(point.category);
    const title = this.escapeHtml(point.title || 'Untitled topic');
    const location = this.escapeHtml([point.region, point.country].filter(Boolean).join(', ') || 'Approximate Europe');
    const rawId = this.getTopicKey(point) || String(index);
    const id = this.escapeHtml(rawId);
    const activeClass = rawId === this.activeTopicId ? ' active' : '';

    return `
      <button
        class="regional-map-pin${activeClass}"
        type="button"
        data-topic-id="${id}"
        ${rawId === this.activeTopicId ? 'aria-current="true"' : ''}
        style="left:${position.x}%; top:${position.y}%; --pin-color:${this.escapeHtml(color)}"
        title="${title}"
      >
        <span class="regional-map-pin-dot"></span>
        <span class="regional-map-pin-label">
          <strong>${title}</strong>
          <small>${location}</small>
        </span>
      </button>
    `;
  }

  handleClick(event) {
    const collapse = event.target.closest('[data-action="collapse-regional-tools"]');
    if (collapse) {
      const panel = collapse.closest('.regional-map-search');
      this.drawingToolsExpanded = !this.drawingToolsExpanded;
      const collapsed = !this.drawingToolsExpanded;
      panel.classList.toggle('tools-collapsed', collapsed);
      this.syncDrawingToolbar();
      collapse.setAttribute('aria-expanded', String(!collapsed));
      collapse.textContent = collapsed ? 'Drawing tools ▸' : 'Drawing tools ▾';
      if (collapsed) this.setAuthorMode('drag');
      return;
    }
    const toolButton = event.target.closest('[data-regional-tool]');
    if (toolButton) {
      this.setAuthorMode(toolButton.dataset.regionalTool);
      return;
    }

    const actionButton = event.target.closest('[data-action]');
    if (actionButton?.dataset.action === 'finish-regional-path') {
      this.finishPath();
      return;
    }
    if (actionButton?.dataset.action === 'clear-regional-path') {
      this.clearPath({ record: true });
      document.body.classList.remove('regional-drawing-active');
      return;
    }
    if (actionButton?.dataset.action === 'undo-regional-tool') {
      this.undoLastAction();
      return;
    }
    if (actionButton?.dataset.action === 'redo-regional-tool') {
      this.redoLastAction();
      return;
    }
    if (actionButton?.dataset.action === 'set-regional-route-profile') {
      this.setRouteProfile(actionButton.dataset.routeProfile);
      return;
    }
    if (actionButton?.dataset.action === 'set-regional-route-preference') {
      this.setRoutePreference(actionButton.dataset.routePreference);
      return;
    }
    if (actionButton?.dataset.action === 'clear-regional-route') {
      this.clearRoute({ record: true });
      return;
    }
    if (actionButton?.dataset.action === 'toggle-regional-map-panel-collapse') {
      this.toggleSearchPanelCollapsed();
      return;
    }
    if (actionButton?.dataset.action === 'regional-propose-location') {
      if (this.draftPointContext && this.callbacks.onMapPointDraft) {
        this.callbacks.onMapPointDraft(this.draftPointContext);
      }
      return;
    }
    if (actionButton?.dataset.action === 'dismiss-regional-meteo-digest') {
      this.meteoDigestDismissed = true;
      actionButton.closest('.regional-meteo-digest')?.remove();
      this.setStatus('Meteo surface summary hidden. Toggle Live Meteo or reload Regional mode to show it again.', 'ready');
      return;
    }
    if (actionButton?.dataset.action === 'toggle-regional-meteo-clouds') {
      this.toggleMeteoCloudSurface();
      return;
    }
    if (actionButton?.dataset.action === 'toggle-regional-meteo-warnings') {
      this.toggleMeteoWarningSurface();
      return;
    }
    if (actionButton?.dataset.action === 'open-regional-meteo-topic') {
      const point = this.getPrimaryMeteoSignal();
      if (point && this.callbacks.onMeteoTopicDraft) {
        this.callbacks.onMeteoTopicDraft(point);
      } else if (point && this.callbacks.onTopicSelect) {
        this.callbacks.onTopicSelect(point);
      }
      return;
    }

    const searchToggle = event.target.closest('[data-action="toggle-regional-map-search"]');
    if (searchToggle) {
      this.toggleSearchPanel(searchToggle);
      return;
    }

    const pin = event.target.closest('[data-topic-id]');
    if (!pin) return;

    const point = this.points.find(item => this.getTopicKey(item) === String(pin.dataset.topicId));
    if (point && this.callbacks.onTopicSelect) {
      this.callbacks.onTopicSelect(point);
    }
  }

  handleChange(event) {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) return;

    if (target.dataset.action === 'set-regional-route-profile') {
      this.setRouteProfile(target.value);
      return;
    }

    if (target.dataset.action === 'set-regional-route-preference') {
      this.setRoutePreference(target.value);
    }
  }

  setRouteProfile(profile = 'bike') {
    if (!ROUTING_PROFILES[profile]) return;
    this.routeProfile = profile;
    this.updateToolButtons();
    if (this.routePoints.length >= 2) {
      this.buildRoute();
    } else if (this.authorMode === 'route') {
      this.setStatus(this.t(this.routePoints.length ? 'regional.routePickEnd' : 'regional.routePickStart'), 'ready');
    }
  }

  setRoutePreference(preference = 'shortest') {
    this.routePreference = preference === 'fastest' ? 'fastest' : 'shortest';
    this.updateToolButtons();
    if (this.routePoints.length >= 2) {
      this.buildRoute();
    } else if (this.authorMode === 'route') {
      this.setStatus(this.t(this.routePoints.length ? 'regional.routePickEnd' : 'regional.routePickStart'), 'ready');
    }
  }

  getRegionalPoints(points) {
    return points
      .map((point, index) => this.withFallbackCoordinates(point, index))
      .filter(point => point && !this.isExcluded(point) && this.isActiveLayer(point));
  }

  getMeteoOverlayPoints() {
    if (!this.shouldShowMeteoOverlay()) return [];
    return this.getMeteoAvailablePoints();
  }

  getMeteoAvailablePoints() {
    if (!this.hasActiveMeteoSurfaceSource()) return [];
    return this.sourcePoints
      .map((point, index) => this.withFallbackCoordinates(point, index))
      .filter(point => point && !this.isExcluded(point) && (point.isRealtimeMeteo || point.category === METEO_REALTIME_LAYER_ID));
  }

  shouldShowMeteoOverlay() {
    return this.isMeteoCloudSurfaceActive() || this.isMeteoWarningSurfaceActive();
  }

  hasActiveMeteoSurfaceSource() {
    if (!this.activeLayers) return true;
    return this.activeLayers.has(METEO_CLOUD_LAYER_ID) || this.activeLayers.has(METEO_REALTIME_LAYER_ID);
  }

  isMeteoCloudSurfaceActive() {
    if (!this.activeLayers) return !this.meteoCloudSurfaceHidden;
    return this.activeLayers.has(METEO_CLOUD_LAYER_ID) && !this.meteoCloudSurfaceHidden;
  }

  isMeteoWarningSurfaceActive() {
    if (!this.activeLayers) return !this.meteoWarningSurfaceHidden;
    return this.activeLayers.has(METEO_REALTIME_LAYER_ID) && !this.meteoWarningSurfaceHidden;
  }

  clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  withFallbackCoordinates(point, index) {
    const lat = Number(point.lat);
    const lon = Number(point.lon);
    const regionalMapId = String(point.id ?? `regional-${index}`);

    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      return { ...point, lat, lon, regionalMapId };
    }

    const fallback = COUNTRY_FALLBACKS[point.country];
    if (!fallback) return null;

    return {
      ...point,
      lat: fallback.lat,
      lon: fallback.lon,
      regionalMapId,
      locationPrecision: point.locationPrecision || 'country'
    };
  }

  isExcluded(point) {
    return EXCLUDED_CATEGORIES.has(point.category)
      || point.isFeverWarning
      || point.isTippingPoint
      || point.isAMOC
      || point.isPlanet;
  }

  isActiveLayer(point) {
    return !this.activeLayers || this.activeLayers.has(point.category);
  }

  isInEurope(point) {
    return point.lat >= EUROPE_BOUNDS.minLat
      && point.lat <= EUROPE_BOUNDS.maxLat
      && point.lon >= EUROPE_BOUNDS.minLon
      && point.lon <= EUROPE_BOUNDS.maxLon;
  }

  project(lat, lon) {
    const x = ((lon - EUROPE_BOUNDS.minLon) / (EUROPE_BOUNDS.maxLon - EUROPE_BOUNDS.minLon)) * 100;
    const y = 100 - (((lat - EUROPE_BOUNDS.minLat) / (EUROPE_BOUNDS.maxLat - EUROPE_BOUNDS.minLat)) * 100);

    return {
      x: Math.min(96, Math.max(4, x)),
      y: Math.min(92, Math.max(8, y))
    };
  }

  getLayerColor(category) {
    return this.layers.find(layer => layer.id === category)?.color || '#00d4ff';
  }

  getCategorySummary() {
    const counts = new Map();

    this.points.forEach(point => {
      const layer = this.layers.find(item => item.id === point.category);
      const label = layer?.name || point.category || 'Topic';
      const color = layer?.color || '#00d4ff';
      const current = counts.get(label) || { label, color, count: 0 };
      current.count += 1;
      counts.set(label, current);
    });

    return Array.from(counts.values()).sort((a, b) => b.count - a.count);
  }

  escapeHtml(value = '') {
    return String(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }[char]));
  }
}

