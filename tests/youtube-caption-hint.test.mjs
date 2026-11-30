import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCaptionEmbedUrl,youtubeCaptionHint} from '../lib/video-captions.mjs';
const url='https://www.youtube-nocookie.com/embed/Iu_D0Yk4lt0?start=20';
test('matching language hides hint',()=>assert.equal(youtubeCaptionHint(url,{uiLanguage:'fr-BE',videoLanguage:'fr'}),null));
test('unknown or different language shows preference',()=>{assert.equal(youtubeCaptionHint(url,{uiLanguage:'nl'}).label,'🌐 NL · CC');assert.equal(youtubeCaptionHint(url,{uiLanguage:'de',videoLanguage:'en'}).label,'🌐 DE · CC');});
test('opt-out and other providers hide hint',()=>{assert.equal(youtubeCaptionHint(url,{enabled:false}),null);assert.equal(youtubeCaptionHint('https://example.com/embed/abc'),null);});
test('caption preference preserves playback parameters',()=>{const result=new URL(buildCaptionEmbedUrl(url,{uiLanguage:'fr'}));assert.equal(result.searchParams.get('start'),'20');assert.equal(result.searchParams.get('cc_lang_pref'),'fr');assert.equal(result.searchParams.get('cc_load_policy'),'1');});
