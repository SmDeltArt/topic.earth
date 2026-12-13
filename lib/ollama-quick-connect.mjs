import { LanguageManager } from './language.js';
import { Settings } from './settings.js';
import { DEFAULT_OLLAMA_HOST, ollamaHost, matchesOllamaModel, OllamaConnectionManager } from './ollama-connection.mjs';

const config = Settings.get();
const language = LanguageManager.normalizeLanguageCode(config.autoDetectLanguage
  ? LanguageManager.detectBrowserLanguage()
  : config.uiLanguage || LanguageManager.detectBrowserLanguage());
const lang = ['en', 'fr', 'nl', 'de'].includes(language) ? language : 'en';
document.documentElement.lang = lang;
await LanguageManager.loadTranslationCatalog('/lib/ollama-quick-connect.csv');
const t = (key, values) => LanguageManager.formatLabel('ollama.' + key, lang, values);
const byId = id => document.getElementById(id);
for (const element of document.querySelectorAll('[data-i18n]')) {
  const key = element.dataset.i18n;
  const translated = t(key);
  if (translated !== 'ollama.' + key) element.textContent = translated;
}

const bridge = new window.SmartAiApiBridge({ getRuntimeSettings: () => Settings.get() });
const saved = bridge.readApiSettings();
const host = byId('host');
const models = byId('models');
const status = byId('status');
const errorDetails = byId('error-details');
const errorItems = byId('error-items');
const active = byId('active');
const repair = byId('repair');
const connection = byId('connection');
const refresh = byId('refresh');
const testButton = byId('test');
const testResult = byId('test-result');
const connectButton = byId('connect');
const disconnect = byId('disconnect');
const change = byId('change');
let discovered = null;
let pendingCheck;
let generationPending = false;
let selectedModel = config.ollamaQuickConnect?.model || saved.ollamaModel || '';

try {
  host.value = ollamaHost(config.ollamaQuickConnect?.host || saved.ollamaHost, { localOnly: true });
} catch {
  host.value = DEFAULT_OLLAMA_HOST;
}
byId('origin').textContent = location.origin;

function writeStatus(element, key, values, tone) {
  element.textContent = t(key, values);
  element.dataset.state = tone || '';
  if (element === status && tone !== 'warn') {
    errorDetails.hidden = true;
    errorItems.replaceChildren();
  }
}

function normalizeHost() {
  return ollamaHost(host.value, { localOnly: true });
}

function selectedInstallation() {
  if (!discovered || !models.value) return null;
  try {
    if (normalizeHost() !== discovered.host) return null;
    return discovered.models.find(model => model.name === models.value && !model.cloud) || null;
  } catch {
    return null;
  }
}

function render() {
  const selection = selectedInstallation();
  const provider = bridge.getTextConfig();
  const quick = Settings.get().ollamaQuickConnect;
  let activeHost = '';
  try {
    if (provider.provider === 'ollama') activeHost = ollamaHost(provider.config.host, { localOnly: true });
  } catch {
    // An explicitly configured remote Ollama server does not belong to Quick Connect.
  }
  const verified = activeHost && activeHost === discovered?.host &&
    discovered.models.some(model => !model.cloud && matchesOllamaModel(model.name, provider.model));
  const same = verified && selection && matchesOllamaModel(selection.name, provider.model);
  const busy = Boolean(pendingCheck || generationPending);

  testButton.disabled = !selection || busy;
  connectButton.disabled = !selection || Boolean(same) || busy;
  models.disabled = !discovered?.models.some(model => !model.cloud) || busy;
  refresh.disabled = busy;
  byId('retry').disabled = busy;
  host.disabled = generationPending;
  change.disabled = !discovered?.models.some(model => !model.cloud) || busy;
  disconnect.disabled = !activeHost || busy;
  if (verified) {
    writeStatus(active, 'using', { model: provider.model }, 'good');
  } else if (activeHost) {
    writeStatus(active, 'unverified', { model: provider.model }, 'warn');
  } else {
    writeStatus(active, quick?.enabled === false ? 'disconnected' : 'noConnection');
  }
  const remembered = quick?.model || saved.ollamaModel;
  byId('saved').textContent = remembered ? t('saved', { model: remembered }) : '';
}

function message(error) {
  const known = ['host', 'permission', 'timeout', 'network', 'http', 'response', 'missingModel', 'emptyResponse', 'storage'];
  writeStatus(status, known.includes(error?.code) ? 'error.' + error.code : 'error.network', { status: error?.status }, 'warn');

  const details = error?.details;
  errorItems.replaceChildren();
  errorDetails.hidden = !details?.endpoint;
  if (!details?.endpoint) return;

  const addDetail = (key, value) => {
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = t('details.' + key);
    description.textContent = String(value).slice(0, 300);
    errorItems.append(term, description);
  };

  addDetail('request', `${details.method} ${details.endpoint}`);
  if (error.status) {
    addDetail('response', [`HTTP ${error.status}`, details.statusText].filter(Boolean).join(' '));
  } else if (['network', 'permission', 'timeout'].includes(error.code)) {
    addDetail('response', t('details.responseUnavailable'));
  }
  if (details.browserError) addDetail('browser', details.browserError);
  if (details.timeout) addDetail('timeout', t('details.seconds', { count: details.timeout / 1000 }));
  if (['denied', 'prompt', 'granted'].includes(details.permission)) {
    addDetail('permission', t('details.' + details.permission));
  }
  addDetail('origin', location.origin);
}

function populate() {
  const selectable = discovered.models.filter(model => !model.cloud);
  models.replaceChildren(new Option(t('select'), ''));
  const sizeFormat = new Intl.NumberFormat(lang, {
    style: 'unit', unit: 'gigabyte', unitDisplay: 'short', maximumFractionDigits: 1,
  });
  for (const model of selectable) {
    const label = Number.isFinite(model.size) && model.size > 0
      ? model.name + ' · ' + sizeFormat.format(model.size / 1e9)
      : model.name;
    models.add(new Option(label, model.name));
  }
  models.value = selectable.find(model => matchesOllamaModel(model.name, selectedModel))?.name || '';
  if (!selectedModel && selectable.length === 1) models.value = selectable[0].name;
}

async function check() {
  pendingCheck?.abort();
  const controller = new AbortController();
  pendingCheck = controller;
  discovered = null;
  testResult.hidden = true;
  models.replaceChildren();
  writeStatus(status, 'checking');
  render();
  try {
    const client = new OllamaConnectionManager(host.value, { localOnly: true });
    const result = await client.discover({ signal: controller.signal });
    if (pendingCheck !== controller) return;
    discovered = { ...result, host: client.host };
    populate();
    refresh.textContent = t('refreshModels');
    const count = result.models.filter(model => !model.cloud).length;
    const missing = selectedModel && !result.models.some(model => !model.cloud && matchesOllamaModel(model.name, selectedModel));
    writeStatus(status, count ? missing ? 'missing' : 'reachable' : 'noModels',
      { version: result.version, count, model: selectedModel }, count && !missing ? 'good' : 'warn');
    repair.open = !count || Boolean(missing);
    const effective = bridge.getTextConfig();
    connection.open = effective.provider === 'ollama' && effective.config?.host === client.host &&
      result.models.some(model => !model.cloud && matchesOllamaModel(model.name, effective.model));
  } catch (error) {
    if (pendingCheck !== controller) return;
    refresh.textContent = t('refresh');
    message(error);
    repair.open = true;
  } finally {
    if (pendingCheck === controller) {
      pendingCheck = null;
      render();
    }
  }
}

function savePreference(preference) {
  if (!Settings.set({ ollamaQuickConnect: preference })) {
    throw Object.assign(new Error('storage'), { code: 'storage' });
  }
  bridge.syncFromStorage('ollama-quick-connect');
}

host.addEventListener('input', () => {
  pendingCheck?.abort();
  pendingCheck = null;
  discovered = null;
  testResult.hidden = true;
  models.replaceChildren();
  writeStatus(status, 'checkHost');
  render();
});
models.addEventListener('change', () => {
  selectedModel = models.value;
  testResult.hidden = true;
  render();
});
refresh.addEventListener('click', check);
byId('retry').addEventListener('click', check);
change.addEventListener('click', () => {
  byId('check').open = true;
  models.focus();
});
connectButton.addEventListener('click', () => {
  const selection = selectedInstallation();
  if (!selection) return;
  try {
    savePreference({ enabled: true, host: discovered.host, model: selection.name });
    selectedModel = selection.name;
    connection.open = true;
    repair.open = false;
    writeStatus(status, 'using', { model: selection.name }, 'good');
  } catch (error) {
    message(error);
  }
  render();
});
disconnect.addEventListener('click', () => {
  try {
    const current = bridge.getTextConfig();
    savePreference({ enabled: false, host: current.config.host, model: current.model });
    writeStatus(status, 'disconnected');
  } catch (error) {
    message(error);
  }
  render();
});
testButton.addEventListener('click', async () => {
  const selection = selectedInstallation();
  if (!selection || generationPending) return;
  generationPending = true;
  testResult.hidden = true;
  writeStatus(status, 'testing', { model: selection.name });
  render();
  const started = performance.now();
  try {
    const client = new OllamaConnectionManager(discovered.host, { localOnly: true });
    const result = await client.test(selection.name);
    writeStatus(status, 'tested', { model: selection.name }, 'good');
    const elapsed = new Intl.NumberFormat(lang, {
      style: 'unit', unit: 'second', unitDisplay: 'short', maximumFractionDigits: 1,
    }).format((performance.now() - started) / 1000);
    writeStatus(testResult, 'testResult', { elapsed, reply: result.response.trim().slice(0, 120) }, 'good');
    testResult.hidden = false;
  } catch (error) {
    message(error);
    repair.open = true;
  } finally {
    generationPending = false;
    render();
  }
});
void check();
