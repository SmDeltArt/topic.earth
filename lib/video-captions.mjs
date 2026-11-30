// Use documented player preferences. Neither provider exposes a guaranteed
// creator-first automatic translation fallback for arbitrary embedded videos.
export function normalizeVideoLanguage(value = '') {
  const code = String(value || '').trim().replace(/_/g, '-').toLowerCase();
  return /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/.test(code) ? code : '';
}

export function buildCaptionEmbedUrl(value, { enabled = true, uiLanguage = 'en', videoLanguage = '' } = {}) {
  if (!enabled) return value;
  let url;
  try { url = new URL(value); } catch { return value; }
  if (url.protocol !== 'https:') return value;
  const host = url.hostname.toLowerCase();
  const youtube = ['www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com', 'youtube-nocookie.com'].includes(host)
    && /^\/embed\/[\w-]+$/.test(url.pathname);
  const vimeo = host === 'player.vimeo.com' && /^\/video\/\d+$/.test(url.pathname);
  if (!youtube && !vimeo) return value;

  const target = normalizeVideoLanguage(uiLanguage) || 'en';
  const original = normalizeVideoLanguage(videoLanguage);
  // Treat regional variants of the spoken language as the same language:
  // request the original caption track rather than a translation.
  const sameLanguage = original && original.split('-')[0] === target.split('-')[0];
  const captionLanguage = sameLanguage ? original : target;
  if (youtube) {
    url.searchParams.set('hl', target);
    url.searchParams.set('cc_load_policy', '1');
    url.searchParams.set('cc_lang_pref', captionLanguage);
  } else {
    url.searchParams.set('texttrack', captionLanguage);
  }
  return url.toString();
}

export function youtubeCaptionHint(value, {enabled=true,uiLanguage='en',videoLanguage=''}={}) {
  if (!enabled) return null;
  let url;
  try { url=new URL(value); } catch { return null; }
  if (url.protocol!=='https:' || !['www.youtube.com','youtube.com','www.youtube-nocookie.com','youtube-nocookie.com'].includes(url.hostname) || !/^\/embed\/[\w-]+$/.test(url.pathname)) return null;
  const target=normalizeVideoLanguage(uiLanguage)||'en';
  const original=normalizeVideoLanguage(videoLanguage);
  if (original && original.split('-')[0]===target.split('-')[0]) return null;
  const copy={
    en:'In the video, select ⚙ Settings → Subtitles → Auto-translate, or Audio track if available.',
    fr:'Dans la vidéo : ⚙ Paramètres → Sous-titres → Traduire automatiquement, ou Piste audio si disponible.',
    nl:'In de video: ⚙ Instellingen → Ondertiteling → Automatisch vertalen, of Audiotrack indien beschikbaar.',
    de:'Im Video: ⚙ Einstellungen → Untertitel → Automatisch übersetzen, oder Audiospur, falls verfügbar.'
  };
  return {label:'🌐 '+target.toUpperCase()+' · CC',help:copy[target.split('-')[0]]||copy.en};
}
export function renderYoutubeCaptionHint(value, options, escape=String) {
  const hint=youtubeCaptionHint(value,options);
  if (!hint) return '';
  return '<details class="youtube-caption-hint" style="font-size:.78rem;margin:4px 0;text-align:left"><summary style="cursor:pointer;width:fit-content;color:inherit" title="'+escape(hint.help)+'">'+escape(hint.label)+'</summary><div style="padding:4px 0;line-height:1.4">'+escape(hint.help)+'</div></details>';
}
