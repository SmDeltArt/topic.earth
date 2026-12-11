import { createStoredZip } from './topic-exporter.js';
import { LocalStorage } from './storage.js';
import { listUserMedia, safeMediaSegment, removeExportedUserMedia } from './user-media-store.mjs';
const encoder = new TextEncoder();
export async function sha256(bytes) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join(''); }
export async function buildUserStorageArchive() {
  const files=[],checksums=[],browserValues={};
  const add=async(path,data)=>{const bytes=data instanceof Uint8Array?data:encoder.encode(data);files.push({path,data:bytes});checksums.push({path,bytes:bytes.length,sha256:await sha256(bytes)});};
  const keys=[...Object.values(LocalStorage.KEYS),'topicEarthTranslationsV1','topicEarthTranslationsV1Selections','topic-earth-local-workspace-v1','topicEarthUserMediaPreferencesV1','topicEarthMusicV1'];
  for(const key of keys){const value=localStorage.getItem(key);browserValues[key]=value;if(value!==null)await add(`topic-earth/browser/${safeMediaSegment(key)}.json`,value);}
  // Only ordinary display preferences. Never enumerate arbitrary origin storage or API/auth settings.
  const settings=JSON.parse(localStorage.getItem('euroearth_settings') || '{}');
  const names=['uiLanguage','translationLanguage','autoDetectLanguage','videoCaptionsFollowUi','carbonNarrationEnabled','speechRate','speechPitch','rotationSpeed','tutorialModeEnabled','tutorialLevel'];
  await add('topic-earth/preferences/display.json',JSON.stringify(Object.fromEntries(names.filter(k=>k in settings).map(k=>[k,settings[k]])),null,2));
  const records=await listUserMedia();
  for(const record of records){
    const folder=`topic-earth/topics/${safeMediaSegment(record.topicId)}/${safeMediaSegment(record.language)}/${safeMediaSegment(record.visual)}/${safeMediaSegment(record.kind)}`;
    const {blob,cues,...metadata}=record;
    if(blob)await add(`${folder}/${record.filename}`,new Uint8Array(await blob.arrayBuffer()));
    if(cues)await add(`${folder}/${record.filename}.cues.json`,JSON.stringify(cues,null,2));
    await add(`${folder}/${record.id}.metadata.json`,JSON.stringify(metadata,null,2));
  }
  const db=await LocalStorage.openAssetDb();
  const assets=await new Promise((resolve,reject)=>{const req=db.transaction('assets').objectStore('assets').getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
  for(const [index,asset] of assets.entries())await add(`topic-earth/topic-assets/${String(index+1).padStart(5,'0')}-${safeMediaSegment(asset.key)}.json`,JSON.stringify(asset));
  await add('topic-earth/README.txt','Local user content, reading translations, imported media and generated audio. Credentials, authentication and private API settings are excluded.\nSHA-256 checks detect byte changes against this manifest; this archive is not digitally signed.\n');
  const manifest={version:1,createdAt:new Date().toISOString(),integrity:'SHA-256; unsigned',files:checksums};
  files.push({path:'topic-earth/.integrity/sha256.json',data:encoder.encode(JSON.stringify(manifest,null,2))});
  const blob=createStoredZip(files),digest=await sha256(await blob.arrayBuffer());
  const readingKeys=['topicEarthTranslationsV1','topicEarthTranslationsV1Selections'];
  const readingSnapshot={mediaIds:records.map(r=>r.id),textHashes:Object.fromEntries(await Promise.all(readingKeys.map(async key=>[key,await sha256(encoder.encode(browserValues[key]||''))])))};
  return {blob,digest,filename:`topic-earth-user-storage-${new Date().toISOString().replace(/[:.]/g,'-')}.zip`,count:files.length,readingSnapshot};
}
export async function downloadUserStorageArchive() {
  const result=await buildUserStorageArchive();
  const url=URL.createObjectURL(result.blob),a=document.createElement('a');a.href=url;a.download=result.filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  // Retain a trusted local receipt outside the archive. A recipient still needs a trusted signature for authenticity.
  localStorage.setItem('topicEarthLastStorageExportReceiptV1',JSON.stringify({filename:result.filename,sha256:result.digest,createdAt:new Date().toISOString(),readingSnapshot:result.readingSnapshot}));
  return result;
}
export async function clearExportedReadingContent(){
  const receipt=JSON.parse(localStorage.getItem('topicEarthLastStorageExportReceiptV1')||'null');
  if(!receipt?.readingSnapshot)throw Error('Export a new ZIP first.');
  await removeExportedUserMedia(receipt.readingSnapshot.mediaIds);
  for(const [key,hash] of Object.entries(receipt.readingSnapshot.textHashes)){
    if(!['topicEarthTranslationsV1','topicEarthTranslationsV1Selections'].includes(key))continue;
    const current=localStorage.getItem(key);
    if(await sha256(encoder.encode(current||''))===hash&&localStorage.getItem(key)===current)localStorage.removeItem(key);
  }
  localStorage.removeItem('topicEarthLastStorageExportReceiptV1');
}
