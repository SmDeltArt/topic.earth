const priority = ['db', 'en', 'fr'];
export function parseCarbonAsset(filename) {
  const name = filename.split(/[\\/]/).pop();
  const match = name.match(/^carbon-history-(video|audio)-(.+)\.(mp4|wav|mp3|srt|vtt)$/i);
  if (!match) return null;
  const parts = match[2].toLowerCase().split('-');
  const captionIndex = parts.findIndex(p => ['srt','str','languages','captions'].includes(p));
  const kind = /srt|vtt/i.test(match[3]) ? 'captions' : match[1].toLowerCase();
  const ratio = match[2].match(/-(16-9|9-16)-/i)?.[1] || null;
  const languageIndex = parts.findIndex((p, i) => (captionIndex < 0 || i > captionIndex) && /^(db|en|fr|de|nl|ru|es|it|pt|zh|ja|ar|silent)$/.test(p));
  if (languageIndex < 0) return null;
  const variant = parts[languageIndex];
  const end = captionIndex >= 0 ? captionIndex : ratio ? parts.findIndex((p,i) => ['16','9'].includes(p) && ['16','9'].includes(parts[i+1])) : languageIndex;
  const subject = parts.slice(0,end).filter(p => !/^\d+s$/.test(p)).join('-');
  return { filename: name, subject, kind, variant, language: variant === 'db' ? 'en' : variant === 'silent' ? null : variant,
    aspect: ratio, version: +(name.match(/-V(\d+)\./i)?.[1] || 0), src: `assets/carbon/${name}` };
}
export function preferredAsset(assets, kind, { aspect = '16-9', language = null } = {}) {
  let candidates = assets.filter(a => a.available !== false && a.kind === kind && (!language || a.language === language));
  if (kind === 'video' && candidates.some(a => a.aspect === aspect)) candidates = candidates.filter(a => a.aspect === aspect);
  const rank = a => a.variant === 'silent' ? 100 : priority.includes(a.variant) ? priority.indexOf(a.variant) : 10;
  return [...candidates].sort((a,b) => rank(a)-rank(b) || b.version-a.version || a.filename.localeCompare(b.filename))[0] || null;
}
export function selectCarbonMedia(assets, options = {}) {
  const video = preferredAsset(assets, 'video', options);
  const audio = (!video || video.variant === 'silent') ? preferredAsset(assets, 'audio') : null;
  const language = audio?.language || video?.language || options.language || 'en';
  const captions = preferredAsset(assets, 'captions', { language: options.captionLanguage || language }) || preferredAsset(assets,'captions');
  return { video, audio, captions, language: !video&&!audio ? captions?.language||language : language };
}
let catalogPromise;
export function loadCarbonCatalog() {
  return catalogPromise ||= fetch('/assets/carbon/media-catalog.json').then(r => {
    if (!r.ok) throw new Error('Carbon media catalogue unavailable.'); return r.json();
  }).then(data => data.assets || []).catch(() => []);
}
