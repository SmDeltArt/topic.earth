import { carbonHistoryTime } from '../lib/carbon-history-timeline.mjs?v=20261210-reader';
/**
 * Layer control panel component
 * Manages data layer toggles and news items
 */
import { RegionalLocationManager } from '../lib/regional-location.mjs';
import { LocalWorkspace } from '../lib/local-workspace.mjs';
import { newestActiveLayers, editorialTopicOrder } from '../lib/publication-order.mjs?v=layer-activity-20261201';
import { Settings } from '../lib/settings.js?v=world-regional-location-20261012';
import { AppAccess } from '../lib/capabilities.js?v=local-admin-20261016';
import { LanguageManager } from '../lib/language.js?v=topic-earth-tab-layers-20260507';
import { getDirectImageUrl, getMediaTokensForPoint } from '../lib/media-utils.js';

const REGIONAL_GROUP_ID = 'regional-live';

export class LayerPanel {
  constructor(container, layers, points, callbacks = {}) {
    this.container = container;
    this.layers = layers;
    this.points = points;
    this.callbacks = callbacks;
    this.activeLayers = new Set(layers.filter(layer => layer.enabled && !layer.isGroup).map(layer => layer.id));
    // Regional keeps a quiet, independent view state so shared layers can stay
    // enabled in World without flooding the Regional map.
    this.regionalActiveLayers = new Set();
    this.knownLayerIds = new Set(layers.map(layer => layer.id));
    this.isCollapsed = false;
    this.isClosed = false;
    this.expandedLayers = new Set(layers.filter(layer => layer.defaultExpanded).map(layer => layer.id));
    this.layerFilter = 'main';
    this.regionalContext = null;

    this.handleClick = this.handleClick.bind(this);
    this.container.addEventListener('keydown', event => {
      if (!['Enter', ' '].includes(event.key) || !event.target.classList.contains('news-item')) return;
      event.preventDefault();
      this.handleShowDetail(event.target);
    });
    this.container.addEventListener('pointerover', event => this.showTopicPreview(event));
    this.container.addEventListener('pointerout', event => {
      if (!event.target.closest('.news-item')?.contains(event.relatedTarget)) this.hideTopicPreview();
    });
    this.container.addEventListener('scroll', () => this.hideTopicPreview(), true);
    this.handleSettingsChanged = this.handleSettingsChanged.bind(this);
    this.handleRegionalContextChanged = this.handleRegionalContextChanged.bind(this);

    this.render();
    this.reopenButton = this.createReopenButton();
    this.reopenButton.hidden = true;
    this.reopenButton.addEventListener('click', () => this.reopen());
    document.body.appendChild(this.reopenButton);
    this.attachEventListeners();

    window.addEventListener('layerFilterChanged', (e) => {
      const previousFilter = this.layerFilter;
      this.layerFilter = this.normalizeLayerFilter(e.detail.filter);
      this.preparePanelForFilter(this.layerFilter, previousFilter);
      this.updateData(this.layers, this.points);
    });

    window.addEventListener('settingsChanged', this.handleSettingsChanged);
    window.addEventListener('regionalContextChanged', this.handleRegionalContextChanged);
  }

  handleSettingsChanged() {
    this.updateData(this.layers, this.points);
  }

  handleRegionalContextChanged(event) {
    this.regionalContext = event?.detail?.context || null;
    this.updateData(this.layers, this.points);
  }

  preparePanelForFilter(filter = 'main', previousFilter = this.layerFilter) {
    if (previousFilter !== filter && this.isCollapsed) {
      this.setCollapsed(false);
    }

    if (filter === 'regional') {
      this.layers
        .filter(layer => this.layerBelongsToFilter(layer, 'regional'))
        .forEach(layer => this.expandedLayers.delete(layer.id));
    } else if (filter === 'space') {
      this.expandedLayers.add('space');
    } else if (filter === 'fever') {
      ['earths-fever', 'fever-scenarios', 'tipping-points', 'amoc-watch'].forEach(layerId => {
        if (this.getLayerById(layerId)) this.expandedLayers.add(layerId);
      });
    }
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

  render() {
    const scrollPositions = [this.container,
      this.container.querySelector('#layer-controls-wrapper'),
      this.container.querySelector('#layer-controls')]
      .filter(Boolean).map(element => ({ id: element.id, top: element.scrollTop, left: element.scrollLeft }));
    this.hideTopicPreview();
    this.container.innerHTML = '';
    const collapseBtn = this.createCollapseButton();
    const header = this.createHeader();
    const feverMessageDiv = this.createFeverMessageDiv();
    const controls = this.createLayerControls();

    this.container.appendChild(collapseBtn);
    this.container.appendChild(this.createCloseButton());
    this.container.appendChild(header);
    this.container.appendChild(feverMessageDiv);
    this.container.appendChild(controls);
    scrollPositions.forEach(({ id, top, left }) => {
      const element = id === this.container.id ? this.container : this.container.querySelector(`#${id}`);
      if (element) { element.scrollTop = top; element.scrollLeft = left; }
    });
  }

  createFeverMessageDiv() {
    const div = document.createElement('div');
    div.id = 'fever-message-panel';
    div.className = 'fever-message-panel hidden';
    return div;
  }

  createCollapseButton() {
    const btn = document.createElement('button');
    btn.className = 'panel-collapse-btn';
    btn.innerHTML = '&#9664;';
    btn.dataset.action = 'collapse';
    btn.title = 'Collapse layer panel';
    btn.setAttribute('aria-label', 'Collapse layer panel');
    return btn;
  }

  createCloseButton() {
    const btn = document.createElement('button');
    btn.className = 'panel-close-btn';
    btn.innerHTML = '&times;';
    btn.dataset.action = 'close-panel';
    btn.title = 'Close layer panel';
    btn.setAttribute('aria-label', 'Close layer panel');
    return btn;
  }

  createReopenButton() {
    const btn = document.createElement('button');
    btn.className = 'panel-reopen-btn';
    btn.innerHTML = '&#9776;';
    btn.dataset.action = 'reopen-panel';
    btn.title = 'Show data layers';
    btn.setAttribute('aria-label', 'Show data layers');
    btn.setAttribute('aria-controls', this.container.id);
    btn.setAttribute('aria-expanded', 'false');
    return btn;
  }

  createHeader() {
    const header = document.createElement('div');
    header.className = 'panel-header';
    header.textContent = this.t('topic.dataLayers');
    return header;
  }

  createLayerControls() {
    const wrapper = document.createElement('div');
    wrapper.id = 'layer-controls-wrapper';

    const container = document.createElement('div');
    container.id = 'layer-controls';

    const inFeverMode = window.currentGlobe && window.currentGlobe.inFeverMode;
    const filteredLayers = this.getFilteredLayers();

    filteredLayers.forEach(layer => {
      if (layer.feverOnly && !inFeverMode) {
        return;
      }

      const item = this.createLayerItem(layer);
      container.appendChild(item);
    });

    const actionButtons = this.createActionButtons();
    container.appendChild(actionButtons);

    wrapper.appendChild(container);
    return wrapper;
  }

  getFilteredLayers() {
    const topLevelLayers = this.layers.filter(layer => !layer.parentLayerId);
    const layers = topLevelLayers.filter(layer => this.layerBelongsToFilter(layer, this.layerFilter));
    if (this.layerFilter !== 'regional' || !this.regionalContext) return LocalWorkspace.sort(this.layerFilter === 'main' ? newestActiveLayers(layers, this.points) : layers, 'layers');
    const nearest = layer => Math.min(...this.points.filter(point => point.category === layer.id).map(point => RegionalLocationManager.distance(point, this.regionalContext)));
    return LocalWorkspace.sort(layers.sort((a, b) => {
      if (a.id === 'ambassadors' || b.id === 'ambassadors') return Number(b.id === 'ambassadors') - Number(a.id === 'ambassadors');
      if (a.id === 'regional-examples' || b.id === 'regional-examples') return Number(a.id === 'regional-examples') - Number(b.id === 'regional-examples');
      const da = nearest(a), db = nearest(b);
      return da === db ? 0 : da < db ? -1 : 1;
    }), 'layers');
  }

  getLayerModeTabs(layer) {
    if (!layer) return ['main'];
    if (Array.isArray(layer.modeTabs) && layer.modeTabs.length > 0) {
      return layer.modeTabs;
    }
    if (layer.feverOnly) return ['fever'];
    if (layer.id === 'space') return ['space'];
    if (layer.id === REGIONAL_GROUP_ID || layer.parentLayerId === REGIONAL_GROUP_ID) return ['regional'];
    return ['main'];
  }

  normalizeLayerFilter(filter = 'main') {
    return filter === 'world' ? 'main' : (filter || 'main');
  }

  layerBelongsToFilter(layer, filter = 'main') {
    if (!layer) return false;
    const normalizedFilter = this.normalizeLayerFilter(filter);
    if (this.isLayerGroup(layer)) {
      return this.getDescendantLeafLayers(layer)
        .some(child => this.layerBelongsToFilter(child, normalizedFilter));
    }
    return this.getLayerModeTabs(layer).includes(normalizedFilter);
  }

  createLayerItem(layer, options = {}) {
    const depth = options.depth || 0;
    const item = document.createElement('div');
    item.className = 'layer-item';
    item.dataset.layerId = layer.id;

    if (depth > 0) {
      item.classList.add('layer-child');
      item.style.setProperty('--layer-depth', String(depth));
    }

    if (this.isLayerGroup(layer)) {
      item.classList.add('layer-group');
    }

    if (this.expandedLayers.has(layer.id)) {
      item.classList.add('expanded');
    }

    const header = document.createElement('div');
    header.className = 'layer-header';

    const info = document.createElement('div');
    info.className = 'layer-info';

    const icon = this.createLayerIcon(layer);
    const name = this.createLayerName(layer);
    const deleteBtn = this.createDeleteLayerButton(layer);
    const canExpand = this.layerHasExpandableContent(layer);
    const expandBtn = this.createExpandButton(layer, canExpand);

    info.appendChild(icon);
    info.appendChild(name);
    header.appendChild(info);
    if (deleteBtn && !AppAccess.can('workspace:manage')) {
      header.appendChild(deleteBtn);
    }
    header.appendChild(expandBtn);
    if (AppAccess.can('workspace:manage')) header.appendChild(this.createWorkspaceControls('layers', layer.id));
    item.appendChild(header);

    const content = this.isLayerGroup(layer)
      ? this.createGroupContent(layer, depth + 1)
      : this.createNewsList(layer);
    if (content) {
      item.appendChild(content);
    }

    return item;
  }

  createWorkspaceControls(kind, id) {
    const controls = document.createElement('span');
    controls.className = 'workspace-item-controls';
    for (const [operation, icon, label] of [['up', '↑', 'Move up locally'], ['down', '↓', 'Move down locally'], ['hide', '×', 'Remove from this browser workspace']]) {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = icon;
      button.dataset.action = 'workspace-item'; button.dataset.kind = kind;
      button.dataset.itemId = String(id); button.dataset.operation = operation;
      button.title = label; button.setAttribute('aria-label', label);
      controls.appendChild(button);
    }
    return controls;
  }

  createLayerIcon(layer) {
    const icon = document.createElement('div');
    const activeState = this.getLayerActiveState(layer);
    icon.className = 'layer-icon';
    if (activeState.active) {
      icon.classList.add('active');
    }
    if (activeState.mixed) {
      icon.classList.add('mixed');
    }
    icon.style.background = `${layer.color}33`;
    icon.style.color = layer.color;
    icon.textContent = layer.icon;
    icon.dataset.action = 'toggle-layer';
    icon.dataset.layerId = layer.id;
    icon.title = layer.name;
    return icon;
  }

  createLayerName(layer) {
    const wrapper = document.createElement('div');
    wrapper.className = 'layer-name-wrap';

    const name = document.createElement('div');
    name.className = 'layer-name';
    name.textContent = layer.name;
    wrapper.appendChild(name);

    if (this.layerFilter === 'regional' && this.regionalContext && this.isRegionalContextLayer(layer)) {
      const context = document.createElement('div');
      context.className = 'layer-context';
      context.textContent = this.regionalContext.label || this.regionalContext.source || 'Regional focus';
      wrapper.appendChild(context);
    }

    return wrapper;
  }

  createExpandButton(layer, canExpand) {
    const btn = document.createElement('button');
    btn.className = 'layer-expand';
    btn.innerHTML = this.expandedLayers.has(layer.id) ? '&#9650;' : '&#9660;';
    btn.dataset.action = 'expand';
    btn.dataset.layerId = layer.id;
    if (!canExpand) {
      btn.disabled = true;
      btn.classList.add('disabled');
    }
    return btn;
  }

  createDeleteLayerButton(layer) {
    if (!AppAccess.can('layer:delete') || !layer.isCustom || layer.isGroup) return null;

    const btn = document.createElement('button');
    btn.className = 'layer-delete-btn';
    btn.innerHTML = '&times;';
    btn.title = this.t('layer.removeNamed', { name: layer.name });
    btn.dataset.action = 'delete-layer';
    btn.dataset.layerId = layer.id;
    btn.dataset.adminOnly = 'true';
    return btn;
  }

  createGroupContent(layer, depth) {
    const list = document.createElement('div');
    list.className = 'layer-news layer-group-news';

    const childLayers = this.getChildLayers(layer);
    childLayers.forEach(childLayer => {
      const childItem = this.createLayerItem(childLayer, { depth });
      list.appendChild(childItem);
    });

    return list;
  }

  createNewsList(layer) {
    const list = document.createElement('div');
    list.className = 'layer-news';

    const layerNews = this.getLayerNews(layer);
    layerNews.forEach(point => {
      const newsItem = this.createNewsItem(point);
      list.appendChild(newsItem);
    });

    return list;
  }

  getLayerNews(layer) {
    let layerNews = [];

    if (layer.id === 'earths-fever') {
      layerNews = (this.feverWarnings || [])
        .slice()
        .sort((a, b) => b.year - a.year);
    } else {
      layerNews = this.points.filter(point => point.category === layer.id);

      if (layer.topicOrderField) {
        layerNews.sort((a, b) => (a[layer.topicOrderField] ?? Infinity) - (b[layer.topicOrderField] ?? Infinity));
      } else if (layer.id === 'space') {
        layerNews = layerNews.sort((a, b) => {
          const orderDelta = (a.spaceOrder ?? Number.POSITIVE_INFINITY) - (b.spaceOrder ?? Number.POSITIVE_INFINITY);
          if (orderDelta !== 0) return orderDelta;
          return new Date(b.date) - new Date(a.date);
        });
      } else if (layer.id === 'meteo-live') {
        const severityRank = { severe: 4, warning: 3, notable: 2, watch: 1 };
        if (this.layerFilter === 'main') {
          layerNews = layerNews.filter(point => point.visibleInWorldMeteo !== false);
        }
        layerNews = layerNews.sort((a, b) => {
          const eventDelta = Number(Boolean(b.isAutoMeteoEvent)) - Number(Boolean(a.isAutoMeteoEvent));
          if (eventDelta !== 0) return eventDelta;
          const focusDelta = Number(Boolean(b.isRegionalFocus)) - Number(Boolean(a.isRegionalFocus));
          if (focusDelta !== 0) return focusDelta;
          const severityDelta = (severityRank[String(b.severity || '').toLowerCase()] || 0) - (severityRank[String(a.severity || '').toLowerCase()] || 0);
          if (severityDelta !== 0) return severityDelta;
          return new Date(b.date) - new Date(a.date);
        });
      } else if (layerNews.some(point => point.onlineLayerSignal)) {
        layerNews = layerNews.sort((a, b) => {
          const priorityDelta = (Number(b.markerPriority) || 0) - (Number(a.markerPriority) || 0);
          if (priorityDelta !== 0) return priorityDelta;
          return new Date(b.updatedAt || b.date || 0) - new Date(a.updatedAt || a.date || 0);
        });
      } else if (this.shouldSortLayerByRegionalContext(layer)) {
        const context = this.regionalContext;
        layerNews = layerNews
          .map(point => ({
            ...point,
            _regionalDistance: this.getDistanceKm(point, context)
          }))
          .sort((a, b) => {
            const distanceDelta = (a._regionalDistance ?? Number.POSITIVE_INFINITY) - (b._regionalDistance ?? Number.POSITIVE_INFINITY);
            if (distanceDelta !== 0) return distanceDelta;
            return new Date(b.date) - new Date(a.date);
          });
      } else {
        const dateSortDirection = layer.chronologySort === 'asc' ? 1 : -1;
        layerNews = layerNews.sort((a, b) => (layer.id==='carbon-history' ? Number(Boolean(b.isCarbonHistoryIntro))-Number(Boolean(a.isCarbonHistoryIntro)) : 0) || dateSortDirection * (new Date(a.date) - new Date(b.date)));
      }

      if (this.layerFilter === 'regional' && this.regionalContext && !layer.ignoreRegionalRadius) {
        const radius = Settings.get().regionalRadiusKm || 0;
        layerNews = layerNews.map(point => ({ ...point, _regionalDistance: RegionalLocationManager.distance(point, this.regionalContext) }))
          .filter(point => !radius || point._regionalDistance <= radius)
          .sort((a, b) => a._regionalDistance === b._regionalDistance ? 0 : a._regionalDistance < b._regionalDistance ? -1 : 1);
      }
      if (layer.id !== 'space') {
        const previewLimit = Number(layer.previewLimit);
        if (this.layerFilter === 'main') layerNews = editorialTopicOrder(layerNews, layer);
        layerNews = LocalWorkspace.sort(layerNews, 'topics');
        if (layer.previewLimit !== 'all') {
          layerNews = layerNews.slice(0, Number.isFinite(previewLimit) && previewLimit > 0 ? previewLimit : 5);
        }
      }
    }

    return LocalWorkspace.sort(layerNews, 'topics');
  }

  shouldSortLayerByRegionalContext(layer) {
    if (this.layerFilter !== 'regional' || !this.regionalContext) return false;
    if (this.layerBelongsToFilter(layer, 'regional') && layer.sortByRegionalContext) return true;

    return this.hasAncestorLayer(layer, (ancestor) => (
      this.layerBelongsToFilter(ancestor, 'regional') && (ancestor.sortByRegionalContext || ancestor.id === REGIONAL_GROUP_ID)
    ));
  }

  isRegionalContextLayer(layer) {
    if (!layer) return false;
    if (this.layerBelongsToFilter(layer, 'regional')) return true;
    return this.hasAncestorLayer(layer, (ancestor) => this.layerBelongsToFilter(ancestor, 'regional'));
  }

  hasAncestorLayer(layer, matcher) {
    let current = this.getParentLayer(layer);
    while (current) {
      if (matcher(current)) return true;
      current = this.getParentLayer(current);
    }
    return false;
  }

  getDistanceKm(point, context) {
    const pointLat = Number(point?.lat);
    const pointLon = Number(point?.lon);
    const contextLat = Number(context?.lat);
    const contextLon = Number(context?.lon);

    if (!Number.isFinite(pointLat) || !Number.isFinite(pointLon) || !Number.isFinite(contextLat) || !Number.isFinite(contextLon)) {
      return Number.POSITIVE_INFINITY;
    }

    const toRadians = (value) => (value * Math.PI) / 180;
    const earthRadiusKm = 6371;
    const deltaLat = toRadians(contextLat - pointLat);
    const deltaLon = toRadians(contextLon - pointLon);
    const a = Math.sin(deltaLat / 2) ** 2
      + Math.cos(toRadians(pointLat)) * Math.cos(toRadians(contextLat)) * Math.sin(deltaLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return earthRadiusKm * c;
  }

  formatDistanceKm(distanceKm) {
    if (!Number.isFinite(distanceKm)) return '';
    if (distanceKm < 1) return '<1 km away';
    if (distanceKm < 10) return `${distanceKm.toFixed(1)} km away`;
    return `${Math.round(distanceKm)} km away`;
  }

  getNewsMetaLine(point) {
    const parts = [point.region, point.country].filter(Boolean);
    if (point.worldMeteoRuntime) {
      const updatedSource = point.updatedAt || point.meteo?.time || point.date;
      if (updatedSource) {
        const date = new Date(updatedSource);
        if (!Number.isNaN(date.getTime())) {
          parts.push(`updated ${date.toLocaleString(this.getCurrentLanguage(), { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}`);
        }
      }
      if (point.confidence) {
        parts.push(String(point.confidence).replace(/-/g, ' '));
      }
    } else if (point.onlineLayerSignal) {
      const updatedSource = point.updatedAt || point.date;
      if (updatedSource) {
        const date = new Date(updatedSource);
        if (!Number.isNaN(date.getTime())) {
          parts.push(`checked ${date.toLocaleString(this.getCurrentLanguage(), { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}`);
        }
      }
      if (point.confidence) {
        parts.push(String(point.confidence).replace(/-/g, ' '));
      }
      if (point.reviewState) {
        parts.push(String(point.reviewState).replace(/-/g, ' '));
      }
    }
    const distanceLabel = this.formatDistanceKm(point._regionalDistance);
    if (distanceLabel) {
      parts.push(distanceLabel);
    }
    return parts.join(' | ');
  }

  getNewsTags(point) {
    const meteoTags = point.isAutoMeteoEvent || point.isRealtimeMeteo || point.category === 'meteo-live'
      ? [
          point.severity ? `meteo ${point.severity}` : 'meteo live',
          point.eventType
        ]
      : [];
    const carbonHistoryTags = point.isCarbonHistory || point.carbonHistory
      ? [
          point.carbonHistory?.track,
          point.carbonHistory?.sensitivity,
          point.carbonHistory?.confidence
        ]
      : [];
    const onlineTags = point.onlineLayerSignal
      ? [
          point.sourceType,
          point.severity,
          point.reviewState
        ]
      : [];

    return [point.initiativeType, point.communityStatus, ...meteoTags, ...carbonHistoryTags, ...onlineTags, ...((point.engagementTypes || []).slice(0, 2))]
      .filter(Boolean)
      .map(value => this.formatNewsTagLabel(value))
      .slice(0, 4);
  }

  formatNewsTagLabel(value = '') {
    return String(value).replace(/(^|[\s-])\S/g, match => match.toUpperCase());
  }

  getNewsTitle(point = {}) {
    const title = String(point.title || '');
    if (!point.isCarbonHistory && !point.carbonHistory) return title;

    const label = carbonHistoryTime(point, this.getCurrentLanguage()).badge;
    if (label === 'Overview' || title.startsWith(`${label}:`)) return title;
    return `${label}: ${title}`;
  }

  getNewsThumbnail(point = {}) {
    const imageToken = getMediaTokensForPoint(point).find(token => !token.hideFromThumbnail && (
      token?.kind === 'image'
      || token?.type === 'image'
      || getDirectImageUrl(token?.url)
    ));
    return imageToken?.thumbnailUrl || imageToken?.url || '';
  }

  escapeHtml(value = '') {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  updateFeverWarnings(warnings) {
    this.feverWarnings = warnings;
    if (window.currentGlobe && window.currentGlobe.inFeverMode) {
      this.updateData(this.layers, this.points);
    }
  }

  createNewsItem(point) {
    const item = document.createElement('div');
    const severityClass = point.worldMeteoRuntime && point.severity
      ? ` news-item-meteo-${String(point.severity).toLowerCase().replace(/[^a-z0-9-]/g, '')}`
      : '';
    const onlineClass = point.onlineLayerSignal ? ' news-item-online-signal' : '';
    item.className = `news-item${point.worldMeteoRuntime ? ' news-item-meteo-runtime' : ''}${onlineClass}${severityClass}`;
    item.dataset.action = 'show-detail';
    item.dataset.pointId = point.id;
    item.tabIndex = 0;
    item.setAttribute('role', 'button');
    item.setAttribute('aria-label', this.getNewsTitle(point));
    if ((point.worldMeteoRuntime || point.onlineLayerSignal) && point.markerColor) {
      item.style.setProperty('--news-meteo-color', point.markerColor);
    }
    const canDeletePoint = point.isCustom && AppAccess.canDeleteTopic(point) && !AppAccess.can('workspace:manage');
    const deleteButton = canDeletePoint ? `
      <button class="news-delete-btn" data-action="delete-topic" data-point-id="${point.id}" ${AppAccess.can('topic:delete') ? 'data-admin-only="true"' : ''} title="${this.t('layer.removeBrowserTopic')}">
        &times;
      </button>
    ` : '';

    const date = new Date(point.date);
    const historicalTime = point.category === 'carbon-history' ? carbonHistoryTime(point, this.getCurrentLanguage()) : null;
    const shortDate = historicalTime?.badge || `${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`;
    const fullDate = historicalTime?.detail || date.toLocaleDateString(this.getCurrentLanguage(), { year: 'numeric', month: 'long', day: 'numeric' });
    const metaLine = this.getNewsMetaLine(point);
    const tags = this.getNewsTags(point);
    const tagsHtml = tags.map(tag => `<span class="news-tag">${this.escapeHtml(tag)}</span>`).join('');
    const thumbnail = this.getNewsThumbnail(point);
    const layer = this.getLayerById(point.category);
    const previewMedia = thumbnail
      ? `<img src="${this.escapeHtml(thumbnail)}" alt="" loading="lazy">`
      : `<span aria-hidden="true">${this.escapeHtml(layer?.icon || '\u2022')}</span>`;

    item.innerHTML = `
      <div class="news-date" title="${this.escapeHtml(fullDate)}" data-action="show-detail" data-point-id="${point.id}">${shortDate}</div>
      <div class="news-collapsed-preview" data-action="show-detail-collapsed" data-point-id="${point.id}" title="${this.escapeHtml(this.getNewsTitle(point))}">
        <div class="news-collapsed-thumb" style="--news-preview-color: ${this.escapeHtml(layer?.color || '#00d4ff')}">${previewMedia}</div>
        <div class="news-collapsed-title">${this.escapeHtml(this.getNewsTitle(point))}</div>
      </div>
      <div class="news-content" data-action="show-detail" data-point-id="${point.id}">
        <div class="news-title">${this.escapeHtml(this.getNewsTitle(point))}</div>
        ${metaLine ? `<div class="news-meta-line">${this.escapeHtml(metaLine)}</div>` : ''}
        <div class="news-desc">${this.escapeHtml(point.summary || '')}</div>
        ${tagsHtml ? `<div class="news-tags">${tagsHtml}</div>` : ''}
      </div>
      <button class="news-info-btn" data-action="show-detail" data-point-id="${point.id}" title="Open topic" aria-label="Open topic: ${this.escapeHtml(this.getNewsTitle(point))}">
        ?
      </button>
      ${deleteButton}
    `;

    if (AppAccess.can('workspace:manage')) item.appendChild(this.createWorkspaceControls('topics', point.id));
    return item;
  }

  hideTopicPreview() {
    clearTimeout(this.topicPreviewTimer);
    this.topicPreview?.remove();
    this.topicPreview = null;
  }

  showTopicPreview(event) {
    if (event.pointerType === 'touch' || !this.isCollapsed) return;
    const item = event.target.closest('.news-item');
    if (!item || item.contains(event.relatedTarget)) return;
    this.hideTopicPreview();
    const content = item.querySelector('.news-collapsed-preview');
    if (!content) return;
    const preview = document.createElement('div');
    preview.className = 'topic-date-preview';
    preview.setAttribute('role', 'tooltip');
    preview.innerHTML = content.innerHTML;
    document.body.appendChild(preview);
    const rect = item.getBoundingClientRect();
    preview.style.left = `${Math.min(rect.right + 8, window.innerWidth - preview.offsetWidth - 8)}px`;
    preview.style.top = `${Math.max(8, Math.min(rect.top, window.innerHeight - preview.offsetHeight - 8))}px`;
    this.topicPreview = preview;
    this.topicPreviewTimer = setTimeout(() => this.hideTopicPreview(), 2000);
  }

  getRegionalProposalLabel() {
    return this.getCurrentLanguage().startsWith('fr') ? 'Proposer une action' : 'Propose Action';
  }

  getPreferredRegionalProposalLayerId() {
    const preferredOrder = ['community-projects', 'regional-news', 'bike-ways', 'ev-charging', 'hydrogen-charging'];
    const regionalLayers = this.getLayerStateSet('regional');
    const activeRegionalLayer = preferredOrder.find((layerId) => regionalLayers.has(layerId) && this.getLayerById(layerId));
    return activeRegionalLayer || 'community-projects';
  }

  createActionButtons() {
    const canCreateLayer = AppAccess.can('layer:create');
    const canOpenTopicBuilder = AppAccess.canOpenTopicBuilder(this.layerFilter);
    const regionalProposalMode = this.layerFilter === 'regional';
    const topicLabel = regionalProposalMode ? this.getRegionalProposalLabel() : this.t('layer.newTopic');
    const container = document.createElement('div');
    container.className = 'layer-action-buttons';

    if (!canCreateLayer && !canOpenTopicBuilder) {
      container.style.display = 'none';
      return container;
    }

    container.innerHTML = `
      ${canCreateLayer ? `
      <button class="action-btn-layer" data-action="new-layer" data-admin-only="true">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M7 1V13M1 7H13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <span class="action-btn-text">${this.t('layer.newLayer')}</span>
      </button>
      ` : ''}
      ${canOpenTopicBuilder ? `
      <button class="action-btn-topic ${regionalProposalMode ? 'proposal-btn' : ''}" data-action="new-topic" ${AppAccess.can('topic:create') && !regionalProposalMode ? 'data-admin-only="true"' : ''}>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M7 1V13M1 7H13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <span class="action-btn-text">${topicLabel}</span>
      </button>
      ` : ''}
    `;
    return container;
  }

  attachEventListeners() {
    this.container.removeEventListener('click', this.handleClick);
    this.container.addEventListener('click', this.handleClick);
  }

  handleClick(e) {
    const target = e.target.closest('[data-action]');
    if (!target) return;

    const action = target.dataset.action;

    switch (action) {
      case 'workspace-item': {
        if (!AppAccess.can('workspace:manage')) return;
        const { kind, itemId, operation } = target.dataset;
        const item = kind === 'layers' ? this.layers.find(layer => String(layer.id) === itemId) : this.findPointById(itemId);
        if (!item) return;
        const siblings = kind === 'layers'
          ? (item.parentLayerId ? this.getChildLayers(this.getLayerById(item.parentLayerId)).filter(layer => this.layerBelongsToFilter(layer, this.layerFilter)) : this.getFilteredLayers())
          : this.getLayerNews(this.layers.find(layer => layer.id === item.category) || { id: item.category });
        this.callbacks.onWorkspaceItem?.({ kind, item, operation, siblings });
        break;
      }
      case 'collapse':
        this.handleCollapse(target);
        break;
      case 'close-panel':
        this.setClosed(true);
        break;
      case 'reopen-panel':
        this.setClosed(false);
        break;
      case 'toggle-layer':
        this.handleLayerToggle(target);
        break;
      case 'expand':
        this.handleExpand(target);
        break;
      case 'show-detail':
        this.handleShowDetail(target);
        break;
      case 'show-detail-collapsed':
        if (this.container.classList.contains('collapsed')) {
          this.handleShowDetail(target);
        }
        break;
      case 'open-research':
        this.handleOpenResearch(target);
        break;
      case 'new-layer':
        this.handleNewLayer();
        break;
      case 'new-topic':
        this.handleNewTopic();
        break;
      case 'delete-topic':
        this.handleDeleteTopic(target);
        break;
      case 'delete-layer':
        this.handleDeleteLayer(target);
        break;
    }
  }

  handleCollapse(btn) {
    this.setCollapsed(!this.isCollapsed);
  }

  setCollapsed(isCollapsed) {
    this.isCollapsed = Boolean(isCollapsed);
    if (!this.isCollapsed && window.innerWidth <= 768) window.dispatchEvent(new CustomEvent('expandMobileLayers'));
    this.isClosed = false;
    this.container.classList.remove('closed');
    this.container.classList.toggle('collapsed', this.isCollapsed);
    this.reopenButton.hidden = true;
    this.reopenButton.setAttribute('aria-expanded', 'true');
    const btn = this.container.querySelector('.panel-collapse-btn');
    if (!btn) return;
    btn.innerHTML = this.isCollapsed ? '&#9654;' : '&#9664;';
    btn.title = this.isCollapsed ? 'Expand layer panel' : 'Collapse layer panel';
    btn.setAttribute('aria-label', btn.title);

    if (this.isCollapsed) {
      this.container.style.zIndex = '70';
    } else {
      this.container.style.zIndex = '60';
    }
  }

  setClosed(isClosed) {
    this.isClosed = Boolean(isClosed);
    if (!this.isClosed && !this.isCollapsed && window.innerWidth <= 768) window.dispatchEvent(new CustomEvent('expandMobileLayers'));
    if (this.isClosed) {
      this.isCollapsed = false;
      this.container.classList.remove('collapsed');
    }
    this.container.classList.toggle('closed', this.isClosed);
    this.reopenButton.hidden = !this.isClosed;
    this.reopenButton.setAttribute('aria-expanded', String(!this.isClosed));
    const collapseBtn = this.container.querySelector('.panel-collapse-btn');
    if (collapseBtn) {
      collapseBtn.innerHTML = '&#9664;';
      collapseBtn.title = 'Collapse layer panel';
      collapseBtn.setAttribute('aria-label', 'Collapse layer panel');
    }
    this.container.style.zIndex = this.isClosed ? '72' : '60';
  }

  reopen() {
    this.setClosed(false);
  }

  handleLayerToggle(icon) {
    const layerId = icon.dataset.layerId;
    const layer = this.getLayerById(layerId);
    if (!layer) return;
    this.composerLayerId = layerId;

    if (this.isLayerGroup(layer)) {
      const targetLayers = this.getDescendantLeafLayers(layer);
      const stateSet = this.getLayerStateSet();
      const shouldActivate = !targetLayers.every(child => stateSet.has(child.id));
      targetLayers.forEach(childLayer => {
        this.setLayerActive(childLayer.id, shouldActivate);
      });
      this.updateData(this.layers, this.points);
      return;
    }

    const nextActive = !this.getLayerStateSet().has(layerId);
    this.setLayerActive(layerId, nextActive);
    this.updateData(this.layers, this.points);
  }

  setLayerActive(layerId, isActive) {
    const stateSet = this.getLayerStateSet();
    if (isActive) {
      stateSet.add(layerId);
    } else {
      stateSet.delete(layerId);
    }

    if (this.callbacks.onLayerToggle) {
      this.callbacks.onLayerToggle(layerId, isActive);
    }
  }

  handleExpand(btn) {
    if (btn.disabled) return;

    const item = btn.closest('.layer-item');
    if (!item) return;

    const layerId = item.dataset.layerId;
    this.composerLayerId = layerId;
    const isExpanding = !item.classList.contains('expanded');

    item.classList.toggle('expanded');
    btn.innerHTML = item.classList.contains('expanded') ? '&#9650;' : '&#9660;';

    if (isExpanding) {
      this.expandedLayers.add(layerId);
    } else {
      this.expandedLayers.delete(layerId);
    }
  }

  handleShowDetail(newsItem) {
    const pointId = newsItem.dataset.pointId;
    this.composerLayerId = newsItem.closest('.layer-item')?.dataset.layerId || this.composerLayerId;

    let point = this.points.find(p => p.id === pointId);

    if (!point && pointId.startsWith('fever_') && this.feverWarnings) {
      point = this.feverWarnings.find(w => w.id === pointId);
    }

    if (!point && !isNaN(parseInt(pointId, 10))) {
      point = this.points.find(p => p.id === parseInt(pointId, 10));
    }

    if (point && this.callbacks.onPointSelect) {
      this.callbacks.onPointSelect(point);
    }
  }

  handleOpenResearch(btn) {
    const pointId = btn.dataset.pointId;

    let point = this.points.find(p => p.id === pointId);

    if (!point && !isNaN(parseInt(pointId, 10))) {
      point = this.points.find(p => p.id === parseInt(pointId, 10));
    }

    if (point && this.callbacks.onResearchOpen) {
      this.callbacks.onResearchOpen(point);
    }
  }

  handleNewLayer() {
    if (!AppAccess.can('layer:create')) {
      this.updateData(this.layers, this.points);
      return;
    }

    if (this.callbacks.onNewLayer) {
      this.callbacks.onNewLayer();
    }
  }

  handleNewTopic() {
    if (!AppAccess.canOpenTopicBuilder(this.layerFilter)) {
      this.updateData(this.layers, this.points);
      return;
    }

    if (this.callbacks.onNewTopic) {
      const candidates = this.layers.filter(layer => !this.isLayerGroup(layer) && this.layerBelongsToFilter(layer, this.layerFilter));
      const layer = candidates.find(layer => layer.id === this.composerLayerId && this.getLayerStateSet().has(layer.id))
        || candidates.find(layer => this.expandedLayers.has(layer.id) && this.getLayerStateSet().has(layer.id))
        || candidates.find(layer => this.getLayerStateSet().has(layer.id)) || candidates[0];
      if (layer) {
        this.composerLayerId = layer.id;
        this.setLayerActive(layer.id,true);
        this.expandedLayers.add(layer.id);
        this.updateData(this.layers, this.points);
        const item = Array.from(this.container.querySelectorAll('.layer-item')).find(item => item.dataset.layerId === layer.id);
        item?.scrollIntoView?.({ block:'nearest', behavior:'smooth' });
      }
      if (this.layerFilter === 'regional') {
        this.callbacks.onNewTopic({
          mode: 'regional-proposal',
          regionalContext: this.regionalContext,
          defaultLayerId: layer?.id || this.getPreferredRegionalProposalLayerId()
        });
        return;
      }

      this.callbacks.onNewTopic({ mode:this.layerFilter, defaultLayerId:layer?.id });
    }
  }

  handleDeleteTopic(btn) {
    const point = this.findPointById(btn.dataset.pointId);
    if (!AppAccess.canDeleteTopic(point)) {
      this.updateData(this.layers, this.points);
      return;
    }

    if (point && this.callbacks.onDeleteTopic) {
      this.callbacks.onDeleteTopic(point);
    }
  }

  handleDeleteLayer(btn) {
    if (!AppAccess.can('layer:delete')) {
      this.updateData(this.layers, this.points);
      return;
    }

    const layer = this.layers.find(item => item.id === btn.dataset.layerId);
    if (layer && this.callbacks.onDeleteLayer) {
      this.callbacks.onDeleteLayer(layer);
    }
  }

  findPointById(pointId) {
    let point = this.points.find(p => String(p.id) === String(pointId));
    if (!point && pointId?.startsWith('fever_') && this.feverWarnings) {
      point = this.feverWarnings.find(w => String(w.id) === String(pointId));
    }
    return point;
  }

  updateData(layers, points) {
    layers.forEach(layer => {
      if (!this.knownLayerIds.has(layer.id) && layer.enabled && !layer.isGroup) {
        this.activeLayers.add(layer.id);
      }
      if (layer.defaultExpanded) {
        this.expandedLayers.add(layer.id);
      }
      this.knownLayerIds.add(layer.id);
    });
    this.layers = layers;
    this.points = points;
    this.render();

    if (this.isCollapsed) {
      this.container.classList.add('collapsed');
      const collapseBtn = this.container.querySelector('.panel-collapse-btn');
      if (collapseBtn) {
        collapseBtn.innerHTML = '&#9654;';
      }
      this.container.style.zIndex = '70';
    }

    this.expandedLayers.forEach(layerId => {
      const item = this.container.querySelector(`.layer-item[data-layer-id="${layerId}"]`);
      if (item) {
        item.classList.add('expanded');
        const expandBtn = item.querySelector('.layer-expand');
        if (expandBtn) {
          expandBtn.innerHTML = '&#9650;';
        }
      }
    });

    this.attachEventListeners();
  }

  getActiveLayers() {
    return this.activeLayers;
  }

  getActiveLayersForFilter(filter = this.layerFilter) {
    const stateSet = this.getLayerStateSet(filter);
    return new Set(
      Array.from(stateSet)
        .filter(layerId => this.layerBelongsToFilter(this.getLayerById(layerId), filter))
    );
  }

  getLayerStateSet(filter = this.layerFilter) {
    return this.normalizeLayerFilter(filter) === 'regional'
      ? this.regionalActiveLayers
      : this.activeLayers;
  }

  setActiveLayersForFilter(filter, layerIds = [], options = {}) {
    const normalizedFilter = this.normalizeLayerFilter(filter);
    const stateSet = this.getLayerStateSet(normalizedFilter);
    const nextIds = new Set(layerIds);
    const eligibleLayers = this.layers.filter(layer => (
      !this.isLayerGroup(layer) && this.layerBelongsToFilter(layer, normalizedFilter)
    ));

    eligibleLayers.forEach(layer => {
      if (nextIds.has(layer.id)) stateSet.add(layer.id);
      else stateSet.delete(layer.id);
      this.expandedLayers.delete(layer.id);
    });

    if (options.expandedLayerId && nextIds.has(options.expandedLayerId)) {
      this.expandedLayers.add(options.expandedLayerId);
    }

    this.updateData(this.layers, this.points);
  }

  updateFeverYearOverlay(visible) {
    const overlay = document.getElementById('fever-year-hud');
    if (visible) {
      if (!overlay) {
        this.createFeverYearHUD();
      } else {
        overlay.classList.remove('hidden');
      }
    } else if (overlay) {
      overlay.classList.add('hidden');
    }
  }

  createFeverYearHUD() {
    const hud = document.createElement('div');
    hud.id = 'fever-year-hud';
    hud.className = 'fever-year-hud';
    hud.innerHTML = `
      <div class="fever-year-display">
        <div class="fever-year-number" id="fever-hud-year">2025</div>
        <div class="fever-year-subtitle" id="fever-hud-subtitle">${this.t('fever.currentEraBaseline')}</div>
      </div>
    `;
    document.body.appendChild(hud);

    window.addEventListener('feverYearChanged', (e) => {
      const yearEl = document.getElementById('fever-hud-year');
      const subtitleEl = document.getElementById('fever-hud-subtitle');
      if (yearEl) yearEl.textContent = e.detail.year;
      if (subtitleEl) {
        if (e.detail.year === 2025) {
          subtitleEl.textContent = this.t('fever.currentEraBaseline');
        } else {
          subtitleEl.textContent = this.t('fever.betweenMilestoneAndNext', { year: e.detail.milestoneYear });
        }
      }
    });
  }

  activatLayer(layerId) {
    this.getLayerStateSet().add(layerId);
    const icon = this.container.querySelector(`.layer-icon[data-layer-id="${layerId}"]`);
    if (icon) {
      icon.classList.add('active');
    }
  }

  disableNonFilteredLayers(filter) {
    let allowedLayers = [];
    if (filter === 'fever') {
      allowedLayers = this.layers.filter(layer => layer.feverOnly && !layer.isGroup).map(layer => layer.id);
    } else if (filter === 'space') {
      allowedLayers = this.layers
        .filter(layer => !layer.isGroup && this.layerBelongsToFilter(layer, 'space'))
        .map(layer => layer.id);
    }

    this.layers.forEach(layer => {
      if (layer.isGroup) return;

      const shouldDisable = filter === 'main'
        ? layer.feverOnly
        : (allowedLayers.length > 0 && !allowedLayers.includes(layer.id));

      if (shouldDisable) {
        this.activeLayers.delete(layer.id);
        if (this.callbacks.onLayerToggle) {
          this.callbacks.onLayerToggle(layer.id, false);
        }
      }
    });

    this.updateData(this.layers, this.points);
  }

  restoreLayerStates(savedStates) {
    this.activeLayers = new Set(Array.from(savedStates).filter(layerId => !this.getLayerById(layerId)?.isGroup));

    this.activeLayers.forEach(layerId => {
      if (this.callbacks.onLayerToggle) {
        this.callbacks.onLayerToggle(layerId, true);
      }
    });

    this.updateData(this.layers, this.points);
  }

  getLayerById(layerId) {
    return this.layers.find(layer => layer.id === layerId) || null;
  }

  getParentLayer(layer) {
    if (!layer?.parentLayerId) return null;
    return this.getLayerById(layer.parentLayerId);
  }

  getChildLayers(layer) {
    const children = this.layers.filter(candidate => candidate.parentLayerId === layer.id);
    return LocalWorkspace.sort(this.layerFilter === 'main' ? newestActiveLayers(children, this.points) : children, 'layers');
  }

  getDescendantLeafLayers(layer) {
    const descendants = [];
    this.getChildLayers(layer).forEach((child) => {
      if (this.isLayerGroup(child)) {
        descendants.push(...this.getDescendantLeafLayers(child));
      } else {
        descendants.push(child);
      }
    });
    return descendants;
  }

  isLayerGroup(layer) {
    return Boolean(layer?.isGroup) || this.getChildLayers(layer).length > 0;
  }

  getLayerActiveState(layer) {
    const stateSet = this.getLayerStateSet();
    if (!this.isLayerGroup(layer)) {
      return {
        active: stateSet.has(layer.id),
        mixed: false
      };
    }

    const childLayers = this.getDescendantLeafLayers(layer);
    const activeChildren = childLayers.filter(child => stateSet.has(child.id)).length;
    return {
      active: activeChildren > 0,
      mixed: activeChildren > 0 && activeChildren < childLayers.length
    };
  }

  layerHasExpandableContent(layer) {
    if (this.isLayerGroup(layer)) {
      return this.getChildLayers(layer).length > 0;
    }
    return this.getLayerNews(layer).length > 0;
  }
}
