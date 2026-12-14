import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { transcribeSpeech } from '../lib/media-transcription.mjs';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const origin = 'https://topic.earth';
const fakeKey = 'fixture-personal-key';

class Storage {
  #items = new Map();
  getItem(key) { return this.#items.get(key) ?? null; }
  setItem(key, value) { this.#items.set(key, String(value)); }
  removeItem(key) { this.#items.delete(key); }
}

test('restricted settings migrate legacy state without rewriting the Vault', async () => {
  class PolicyStorage extends Storage {}
  const localStorage = new PolicyStorage();
  const sessionStorage = new PolicyStorage();
  localStorage.setItem('smdeltartApiSettings', JSON.stringify({
    providerMode: 'proxy', smrtProxyToken: 'stale-fixture',
    paidTextApi: 'openai', paidTextApiKey: fakeKey,
  }));
  localStorage.setItem('smdeltartApiVault', 'encrypted-fixture');
  sessionStorage.setItem('topicEarthProxySessionV1', 'stale-fixture');
  const requests = [];
  const window = {
    Storage: PolicyStorage, localStorage, sessionStorage,
    location: { origin, href: origin + '/api-settings.html' },
    fetch: async input => { requests.push(String(input)); return { ok: true }; },
  };
  vm.runInNewContext(await read('api-settings/src/restricted-edition-policy.js'), {
    window, URL, console: { warn() {} },
  });
  const policy = window.SMART_API_SETTINGS_EDITION;
  assert.equal(policy.providerMode, 'byok');
  assert.equal(localStorage.getItem('smdeltartApiVault'), 'encrypted-fixture');
  assert.equal(sessionStorage.getItem('topicEarthProxySessionV1'), null);
  const settings = JSON.parse(localStorage.getItem('smdeltartApiSettings'));
  assert.equal(settings.providerMode, 'byok');
  assert.equal(settings.paidTextApiKey === fakeKey, true);
  assert.equal(Object.hasOwn(settings, 'smrtProxyToken'), false);
  assert.equal(policy.inspectImport({ providerMode: 'localproxy' }).accepted, false);
  assert.equal(policy.inspectImport({ normalized: { providerMode: 'proxy' } }).accepted, false);
  await assert.rejects(window.fetch('/api/openai-chat'), { code: 'RESTRICTED_EDITION_MANAGED_SERVICE_BLOCKED' });
  assert.equal(requests.length, 0);
  await window.fetch('http://127.0.0.1:11434/api/version');
  assert.equal(requests.length, 1);
});

for (const frameId of ['apiSettingsFrame', 'api-settings-overlay-iframe']) {
  test(frameId + ' refresh validates source and retains personal settings', async () => {
    const localStorage = new Storage();
    const sessionStorage = new Storage();
    const store = JSON.stringify({ providerMode: 'byok', paidTextApi: 'openai',
      openaiTextModel: 'gpt-4o-mini', paidTextApiKey: fakeKey, lastSaved: '2026-12-13' });
    localStorage.setItem('smartApiSettings', store);
    localStorage.setItem('topicEarthLinkedApiPreferences', JSON.stringify({
      providerMode: 'proxy', paidTextApi: 'anthropic', lastSaved: '2026-12-11',
    }));
    const listeners = new Map();
    const posts = [];
    const frame = {
      src: origin + '/api-settings.html?embed=true',
      contentWindow: { postMessage: (data, target) => posts.push({ data, target }) },
    };
    const window = {
      location: { origin, href: origin + '/' }, localStorage, sessionStorage,
      document: { getElementById: id => id === frameId ? frame : null },
      setTimeout, clearTimeout, addEventListener: (type, fn) => listeners.set(type, fn),
    };
    vm.runInNewContext(await read('shared/smart-ai-api-bridge.js'), { window, URL, console });
    const bridge = new window.SmartAiApiBridge();
    const refresh = bridge.refreshLinkedSettings();
    assert.equal(posts[0].target, origin);
    const data = { type: 'smart-widget', action: 'settings-response',
      requestId: posts[0].data.data.requestId, data: { providerMode: 'byok' } };
    const send = (payload, sender = frame.contentWindow, senderOrigin = origin) =>
      listeners.get('message')({ data: payload, source: sender, origin: senderOrigin });
    send(data, {});
    send(data, frame.contentWindow, 'https://example.test');
    send({ ...data, requestId: 'stale' });
    send({ ...data, data: [] });
    send({ ...data, data: { modeProxy: true } });
    assert.ok(bridge.pendingSettingsRequest);
    send(data);
    const summary = await refresh;
    assert.equal(summary.textHasKey, true);
    assert.equal(summary.textProvider, 'openai');
    assert.equal(localStorage.getItem('smartApiSettings') === store, true);
    assert.equal(bridge.pendingSettingsRequest, null);
  });
}

test('file transcription requires a personal speech provider', async () => {
  await assert.rejects(transcribeSpeech({
    blob: new Blob(['fixture'], { type: 'audio/mpeg' }),
    bridge: { getSttConfig: () => ({ provider: 'browser' }) },
  }), /configured OpenAI\/ElevenLabs STT/);
});

test('Quick Connect links to topic.earth Settings and hides external provider setup links', async () => {
  const [guide, panel, controls] = await Promise.all([
    read('ollama-install-guide.html'),
    read('api-settings.html'),
    read('api-settings/src/api-settings.js'),
  ]);
  assert.match(guide, /href="\/api-settings\.html"[^>]*>topic\.earth API Settings<\/a>/);
  assert.doesNotMatch(guide, /Perplexity|caddeltai\.com/i);
  assert.match(panel, /<title>topic\.earth API Settings<\/title>/);
  assert.match(panel, /<option\s+value="perplexity-free"[^>]*\bhidden\b/);
  assert.doesNotMatch(controls, /https:\/\/www\.perplexity\.ai\/settings\/api/);
});


test('main Settings routes User and offline Admin to Ollama and online Admin to restricted Settings', async () => {
  const panelSource = (await read('components/DetailPanel.js'))
    .replace(/^import[\s\S]*?;\r?\n/gm, '')
    .replace('export class DetailPanel', 'class DetailPanel');
  const storageSource = (await read('lib/settings.js'))
    .replace(/^import[^\n]*\n/m, '')
    .replace('export class Settings', 'class Settings');
  const fixture = vm.createContext({
    URL, window: { location: { origin } },
    navigator: { onLine: true }, AppAccess: { isAdminMode: () => false },
  });
  vm.runInContext(storageSource + '\n' + panelSource +
    '\nglobalThis.panel = Object.create(DetailPanel.prototype);', fixture);
  const target = () => new URL(fixture.panel.getApiSettingsFrameSrc());
  assert.equal(target().pathname, '/ollama-install-guide.html');
  fixture.AppAccess.isAdminMode = () => true;
  assert.equal(target().pathname, '/api-settings.html');
  assert.equal(target().origin, origin);
  assert.equal(target().searchParams.get('embed'), 'true');
  fixture.navigator.onLine = false;
  assert.equal(target().pathname, '/ollama-install-guide.html');
});
