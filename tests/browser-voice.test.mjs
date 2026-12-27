import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const source = (await readFile(new URL('../lib/tts.js', import.meta.url), 'utf8'))
  .replace(/^import .*;\r?\n/m, '').replace('export class TTSManager', 'class TTSManager');
const synth = new EventTarget();
const voices = [
  { name: 'Microsoft David', lang: 'en-US', default: true },
  { name: 'Microsoft Zira Desktop', lang: 'en-US' },
  { name: 'Microsoft Henri', lang: 'fr-FR' },
  { name: 'Microsoft Denise Natural', lang: 'fr-CA' },
  { name: 'eSpeak German', lang: 'de-DE' }
];
synth.getVoices = () => voices;
let spoken;
synth.speak = utterance => { spoken = utterance; };
const TTS = vm.runInNewContext(source + '\nTTSManager', {
  window: { speechSynthesis: synth }, SpeechSynthesisUtterance: class {}, console
});
const manager = new TTS({ ttsEnabled: true });
test('English Auto prefers Zira and ignores unrelated voices', () => {
  assert.equal(manager.getBestVoice('en-GB'), voices[1]);
  assert.equal(manager.voiceMatchesLanguage(voices[2], 'en'), false);
});
test('Read follows changes, translation follows the target, Auto clears preferences', async () => {
  const browser = { forceBrowser: true, skipAudioCache: true };
  manager.updateSettings({ ttsEnabled: true, browserVoicesByLanguage: { en: voices[0].name } });
  await manager.speak('Hello', 'en-US', browser);
  assert.equal(spoken.voice, voices[0]);
  await manager.speak('Bonjour', 'fr-FR', browser);
  assert.equal(spoken.voice, voices[3]);
  assert.equal(spoken.lang, 'fr-CA');
  manager.updateSettings({ ttsEnabled: true, preferredBrowserVoice: voices[0].name,
    browserVoicesByLanguage: { en: '', fr: voices[2].name } });
  assert.equal(manager.getBestVoice('en'), voices[1]);
  assert.equal(manager.getBestVoice('fr'), voices[2]);
});
test('Auto avoids known robotic engines and never borrows another language', () => {
  assert.equal(manager.getBestVoice('de'), null);
  assert.equal(manager.getBestVoice('nl'), null);
});
