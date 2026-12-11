const DB = 'topic-earth-user-media-v1', STORE = 'files';
const PREF = 'topicEarthUserMediaPreferencesV1';
let pending;
let saveQueue=Promise.resolve();
export const safeMediaSegment = value => String(value || 'unknown').toLowerCase().replace(/[^a-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,120) || 'unknown';
export function userMediaPreferences() {
  const value = JSON.parse(localStorage.getItem(PREF) || '{}');
  return { ...value, saveInternally: value.saveInternally !== false };
}
export function setUserMediaPreferences(value) { localStorage.setItem(PREF, JSON.stringify(value)); }
export function openUserMediaDB() {
  return pending ||= new Promise((resolve,reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath:'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { pending = null; reject(request.error); };
  });
}
export async function listUserMedia(topicId = null) {
  const db = await openUserMediaDB();
  return new Promise((resolve,reject) => {
    const req = db.transaction(STORE).objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result.filter(r => !topicId || r.topicId === topicId)); req.onerror = () => reject(req.error);
  });
}
export function saveUserMedia(input) {
  const task=saveQueue.then(()=>writeUserMedia(input));saveQueue=task.catch(()=>{});return task;
}
async function writeUserMedia({topicId, language='en', visual='master', kind, blob, cues, filename, restore=true,sourceId,timing,text,deduplicate=false}) {
  if (!userMediaPreferences().saveInternally) return null;
  const records = await listUserMedia(topicId);
  if(deduplicate){const existing=records.find(r=>r.kind===kind&&r.language===language&&r.visual===visual&&r.sourceId===sourceId&&r.text===text);if(existing)return existing;}
  const version = Math.max(0,...records.filter(r => r.language===language && r.visual===visual && r.kind===kind).map(r=>r.version || 0)) + 1;
  const ext = filename?.split('.').pop() || (cues ? 'srt' : blob?.type.includes('json') ? 'json' : 'mp3');
  const name = `${safeMediaSegment(topicId)}-${safeMediaSegment(kind)}-${safeMediaSegment(language)}-${safeMediaSegment(visual)}-V${String(version).padStart(3,'0')}.${safeMediaSegment(ext)}`;
  const record = {id:crypto.randomUUID(),topicId,language,visual,kind,blob,cues,restore,version,filename:name,originalFilename:filename || '',savedAt:new Date().toISOString(),sourceId,timing,text};
  const db = await openUserMediaDB();
  await new Promise((resolve,reject) => {const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(record);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error || new Error('Media save aborted.'));});
  return record;
}
export async function clearUserMedia(topicId) {
  const records = await listUserMedia(topicId), db=await openUserMediaDB();
  await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');for(const r of records)tx.objectStore(STORE).delete(r.id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
}
export async function removeExportedUserMedia(ids){
  const db=await openUserMediaDB();
  await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');for(const id of ids)tx.objectStore(STORE).delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
}
