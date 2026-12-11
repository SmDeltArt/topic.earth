// Timings remain in seconds on the visual track's timeline.
export function parseSubtitles(input) {
  const raw = String(input).replace(/^\uFEFF/, '').replace(/\r/g, '').trim();
  if (!raw) throw new Error('The subtitle file is empty.');
  const blocks = raw.replace(/^WEBVTT[^\n]*\n+/, '').split(/\n\s*\n/);
  const cues = [];
  const time = value => {
    const m = value.trim().match(/^(?:(\d+):)?(\d{2}):(\d{2})[,.](\d{3})$/);
    if (!m || +m[2] > 59 || +m[3] > 59) throw new Error('Invalid subtitle timestamp: ' + value);
    return (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000;
  };
  for (const block of blocks) {
    if (/^(NOTE|STYLE|REGION)(\s|$)/.test(block)) continue;
    const lines = block.split('\n');
    const i = lines.findIndex(line => line.includes('-->'));
    if (i < 0 || i > 1) throw new Error('A subtitle block has no valid timing line.');
    const match = lines[i].match(/^\s*(\S+)\s+-->\s+(\S+)(?:\s+.*)?$/);
    if (!match) throw new Error('Invalid subtitle timing.');
    const start = time(match[1]), end = time(match[2]);
    if (end <= start) throw new Error('A subtitle must end after it starts.');
    const text = lines.slice(i + 1).join('\n').replace(/<[^>]*>/g, '').trim();
    if (!text) throw new Error('A subtitle has no text.');
    cues.push({ id: i ? lines[0].trim() : String(cues.length + 1), start, end, text });
  }
  if (!cues.length) throw new Error('No subtitle cues found.');
  return cues.sort((a, b) => a.start - b.start);
}

export function subtitleTimestamp(seconds, separator = ',') {
  const ms = Math.round(seconds * 1000);
  return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}${separator}${String(ms % 1000).padStart(3, '0')}`;
}
export const transcriptText = cues => cues.map(cue => cue.text).join('\n\n');
export function serializeSubtitles(cues, vtt = false) {
  return (vtt ? 'WEBVTT\n\n' : '') + cues.map((cue, i) => `${i + 1}\n${subtitleTimestamp(cue.start, vtt ? '.' : ',')} --> ${subtitleTimestamp(cue.end, vtt ? '.' : ',')}\n${cue.text.replace(/-->/g, '→')}\n`).join('\n');
}
export async function translateSubtitleCues(cues, sourceLanguage, targetLanguage, translate, isActive = () => true) {
  const result = [];
  for (const cue of cues) {
    if (!isActive()) throw new Error('Translation cancelled.');
    const translated = await translate(cue.text, targetLanguage, { sourceLanguage, detectSource: false });
    if (!isActive()) throw new Error('Translation cancelled.');
    if (!translated?.text || translated.provider === 'original' || (translated.language && translated.language.split('-')[0] !== targetLanguage)) {
      throw new Error('Translation is unavailable. Check your existing translation settings.');
    }
    result.push({ ...cue, text: translated.text });
  }
  return result;
}
