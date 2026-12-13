import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { OllamaConnectionManager } from '../lib/ollama-connection.mjs';

const library = new URL('../lib/', import.meta.url);

test('educational model catalogue matches the setup script allowlist', async () => {
  const catalogue = JSON.parse(await readFile(new URL('ollama-education-models.json', library), 'utf8'));
  const script = await readFile(new URL('topic-earth-ollama-setup.ps1.txt', library), 'utf8');
  assert.deepEqual(catalogue.map(model => [model.id, model.gb]), [
    ['qwen2.5:3b', 1.9], ['qwen2.5-coder:7b', 4.7], ['llama3.1:8b', 4.9],
  ]);
  for (const { id } of catalogue) assert.ok(script.includes("'" + id + "'"));
  for (const origin of ['https://topic.earth', 'https://www.topic.earth']) assert.ok(script.includes(origin));
  assert.ok(script.includes('-MaximumRedirection 0'));
  assert.doesNotMatch(script, /Invoke-Expression|Set-ExecutionPolicy|0\.0\.0\.0|0\.0\.0\.0:11434/i);
});

test('discovery exposes installed capabilities and distinguishes cloud-backed models', async () => {
  const inventory = [
    { name: 'llama3.1:8b', capabilities: ['completion', 'tools'], size: 4900000000 },
    { name: 'example:cloud', remote_host: 'https://ollama.com', size: 300 },
  ];
  const client = new OllamaConnectionManager(undefined, {
    localOnly: true,
    fetcher: url => Promise.resolve(Response.json(url.endsWith('/api/version') ? { version: '0.40.22' } : { models: inventory })),
  });
  const { models } = await client.discover();
  assert.deepEqual(models[0].capabilities, ['completion', 'tools']);
  assert.equal(models[0].cloud, false);
  assert.equal(models[1].cloud, true);
});
