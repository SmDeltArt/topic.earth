import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OllamaConnectionManager, ollamaHost } from '../lib/ollama-connection.mjs';

test('Quick Connect verifies the installed local model before submitting prompts', async () => {
  const calls = [];
  const client = new OllamaConnectionManager('localhost:11434', {
    localOnly: true,
    fetcher: async (target, options) => {
      const { pathname } = new URL(target);
      calls.push({ pathname, method: options.method });
      assert.equal(options.credentials, 'omit');
      assert.equal(options.redirect, 'error');
      if (pathname === '/api/version') return Response.json({ version: 'fixture' });
      if (pathname === '/api/tags') return Response.json({
        models: [{ name: 'local:7b' }, { name: 'also-local-looking:7b', remote_model: 'remote' }],
      });
      return Response.json({ response: 'OK' });
    },
  });
  const inventory = await client.discover();
  assert.equal(inventory.models.filter(model => !model.cloud).length, 1);
  assert.deepEqual(calls.map(call => call.method), ['GET', 'GET']);
  await assert.rejects(client.test('also-local-looking:7b'), { code: 'missingModel' });
  assert.equal(calls.some(call => call.method === 'POST'), false);
  assert.equal((await client.test('local:7b')).response, 'OK');
  assert.equal(calls.at(-1).pathname, '/api/generate');
});

test('Ollama diagnostics distinguish HTTP rejection from an opaque fetch failure', async () => {
  const refused = new OllamaConnectionManager(undefined, {
    fetcher: async target => new URL(target).pathname === '/api/version'
      ? Response.json({ version: 'fixture' })
      : new Response(null, { status: 403, statusText: 'Forbidden' }),
  });
  await assert.rejects(refused.discover(), error => {
    assert.equal(error.code, 'http');
    assert.equal(error.status, 403);
    assert.deepEqual(error.details, {
      method: 'GET', endpoint: 'http://127.0.0.1:11434/api/tags', statusText: 'Forbidden',
    });
    return true;
  });
  const blocked = new OllamaConnectionManager(undefined, {
    fetcher: async () => { throw new TypeError('Fetch failed'); },
  });
  await assert.rejects(blocked.discover(), error => {
    assert.equal(error.code, 'network');
    assert.equal(error.status, 0);
    assert.equal(error.details.endpoint, 'http://127.0.0.1:11434/api/version');
    assert.equal(error.details.browserError, 'TypeError: Fetch failed');
    return true;
  });
  const malformed = new OllamaConnectionManager(undefined, { fetcher: async () => Response.json(null) });
  await assert.rejects(malformed.discover(), { code: 'response' });
});

test('Quick Connect accepts loopback HTTP(S) hosts and rejects remote or credential-bearing addresses', () => {
  assert.equal(ollamaHost('http://[::1]:11434/', { localOnly: true }), 'http://[::1]:11434');
  assert.equal(ollamaHost('localhost:11434', { localOnly: true }), 'http://localhost:11434');
  for (const host of ['https://example.test', 'http://127.0.0.1@outside.test', 'http://a:p@localhost', 'http://localhost/?test=1']) {
    assert.throws(() => ollamaHost(host, { localOnly: true }), { code: 'host' });
  }
});

test('Quick Connect is an app-level override and keeps prompts off fallbacks', async () => {
  const { readFile } = await import('node:fs/promises');
  const vm = await import('node:vm');
  const providerSettings = JSON.stringify({
    paidTextApi: 'openai',
    paidTextApiKey: 'fixture-key',
    paidImageApi: 'openai-dalle',
    paidImageApiKey: 'fixture-image-key',
  });
  const window = {
    localStorage: { getItem: key => key === 'smartApiSettings' ? providerSettings : null },
  };
  vm.runInNewContext(await readFile(new URL('../shared/smart-ai-api-bridge.js', import.meta.url), 'utf8'), {
    window, URL, console: { warn() {} },
  });
  const runtime = {
    aiUpdatesUseLinkedApi: true, aiWebSearchEnabled: true, aiWebSearchExplicit: true,
    ollamaQuickConnect: { enabled: true, host: 'http://127.0.0.1:11434', model: 'local:7b' },
  };
  const bridge = new window.SmartAiApiBridge({ getRuntimeSettings: () => runtime });
  const config = bridge.getTextConfig();
  assert.equal(config.provider, 'ollama');
  assert.equal(config.model, 'local:7b');
  assert.equal(config.apiKey, '');
  assert.equal(bridge.getImageConfig().apiKey, 'fixture-image-key');
  bridge.callOllamaText = async () => { throw new Error('local server unavailable'); };
  bridge.callPollinationsText = () => assert.fail('No external fallback for a local prompt');
  await assert.rejects(bridge.createChatCompletion({ messages: [{ role: 'user', content: 'fixture' }] }), /local server unavailable/);
  runtime.ollamaQuickConnect.enabled = false;
  assert.equal(bridge.getTextConfig().provider, 'openai');
  assert.equal(bridge.getTextConfig().apiKey, 'fixture-key');
});
