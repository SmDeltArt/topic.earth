// V001 editorial mapping. Years use astronomical numbering internally (0 = 1 BCE).
// These positions are artistic anchors, not measured environmental risk scores.
export function createChronosConfig({ prehistoricRevolutions = 6, industrialMinutes = 18, finalMinutes = 2 } = {}) {
const turn = prehistoricRevolutions * 360;
return Object.freeze({
  version: 'V001', referenceYear: 2026, prehistoricRevolutions,
  artwork: { status: 'original-artwork-svg-hand-overlay', originalLogo: '/assets/topics/carbon-history/chronos/carbon-clock-original.png', originalAnimation: '/assets/topics/carbon-history/chronos/carbon-clock-original.mp4' },
  anchors: [
    { year: -397974, rotation: 0, minutes: 720, progress: 0, period: 'prehistory' },
    { year: -297974, rotation: turn * 100000 / 387975, minutes: 580, progress: 0.15, period: 'sapiens' },
    { year: -9999, rotation: turn, minutes: 180, progress: 0.55, period: 'agriculture' },
    { year: -4999, rotation: turn + 60, minutes: 120, progress: 0.67, period: 'settlements' },
    { year: 1760, rotation: turn + 360 - industrialMinutes * 6, minutes: industrialMinutes, progress: 0.8, period: 'industry' },
    { year: 1950, rotation: turn + 312, minutes: 8, progress: 0.9, period: 'acceleration' },
    { year: 2026, rotation: turn + 360 - finalMinutes * 6, minutes: finalMinutes, progress: 1, period: 'present' }
  ],
  humanHistories: [
    { id: 'neanderthals', start: -397974, end: -37974, approximate: true },
    { id: 'sapiens', start: -297974, end: 2026, approximate: true }
  ],
  sources: [
    'https://humanorigins.si.edu/evidence/human-fossils/species/homo-neanderthalensis',
    'https://www.mpg.de/neandertals',
    'https://humanorigins.si.edu/human-characteristics/humans-change-world',
    'https://blog.sciencemuseum.org.uk/steaming-through-the-centuries/',
    'https://www.stockholmresilience.org/publications/publications/2016-04-18-the-trajectory-of-the-anthropocene-the-great-acceleration.html'
  ]
});
}
export const CHRONOS_CONFIG = createChronosConfig();

export function historicalYear(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const text = String(value ?? '').trim().replace(/^(?:c\.?|circa|approximately)\s*/i, '');
  const era = text.match(/^(\d+(?:\.\d+)?)\s*(BCE|BC|CE|AD)$/i);
  if (era) return /^(BCE|BC)$/i.test(era[2]) ? 1 - Number(era[1]) : Number(era[1]);
  const iso = text.match(/^([+-]?\d{1,6})(?:-(\d{2})-(\d{2}))?$/);
  if (!iso) return null;
  const year = Number(iso[1]);
  if (!iso[2]) return year;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const month = Number(iso[2]), day = Number(iso[3]);
  if (month < 1 || month > 12 || day < 1 || day > days[month - 1]) return null;
  return year + (days.slice(0, month - 1).reduce((a, b) => a + b, 0) + day - 1) / (leap ? 366 : 365);
}

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const lerp = (a, b, fraction) => a + (b - a) * fraction;

export function clockState(value, config = CHRONOS_CONFIG) {
  const parsed = historicalYear(value);
  if (parsed === null) return null;
  const anchors = config.anchors;
  const year = clamp(parsed, anchors[0].year, anchors.at(-1).year);
  let left = anchors[0], right = anchors.at(-1);
  for (let i = 1; i < anchors.length; i++) {
    if (year <= anchors[i].year) { left = anchors[i - 1]; right = anchors[i]; break; }
  }
  const fraction = (year - left.year) / (right.year - left.year);
  // Rotation is never reduced modulo 360: midnight crossings stay continuous.
  const rotation = lerp(left.rotation, right.rotation, fraction);
  const minutesBeforeMidnight = lerp(left.minutes, right.minutes, fraction);
  const minuteAngle = -6 * minutesBeforeMidnight;
  const hourAngle = -minutesBeforeMidnight / 2;
  const roundedMinutes = clamp(Math.round(minutesBeforeMidnight), 0, 1440);
  const minuteOfDay = (1440 - roundedMinutes) % 1440;
  return {
    year, rotation, revolutions: rotation / 360, minutesBeforeMidnight,
    minuteAngle, hourAngle,
    time: `${String(Math.floor(minuteOfDay / 60)).padStart(2, '0')}:${String(minuteOfDay % 60).padStart(2, '0')}`,
    period: fraction >= 1 ? right.period : left.period,
    elapsedYears: year - anchors[0].year,
    overlappingHistories: config.humanHistories.filter(h => year >= h.start && year <= h.end).map(h => h.id)
  };
}

export function showcaseYear(progress, config = CHRONOS_CONFIG) {
  const p = clamp(Number(progress) || 0, 0, 1);
  const anchors = config.anchors;
  for (let i = 1; i < anchors.length; i++) {
    const a = anchors[i - 1], b = anchors[i];
    if (p <= b.progress) return lerp(a.year, b.year, (p - a.progress) / (b.progress - a.progress));
  }
  return anchors.at(-1).year;
}

export function topicRange(point, config = CHRONOS_CONFIG) {
  if (point?.carbonHistory?.chronosShowcase || point?.id === 'carbon-history-intro') {
    return { start: config.anchors[0].year, end: config.anchors.at(-1).year, showcase: true };
  }
  const meta = point?.carbonHistory || {};
  const start = historicalYear(meta.periodStart || point?.date);
  const end = historicalYear(meta.periodEnd) ?? start;
  return { start, end: end !== null && start !== null ? Math.max(start, end) : start, showcase: false };
}

export function validatedCues(production, duration) {
  const cues = [...(Array.isArray(production?.cues) ? production.cues : []),
    ...(Array.isArray(production?.scene?.animationCues) ? production.scene.animationCues : [])]
    .filter(cue => cue && (cue.kind === 'chronos' || 'year' in cue || 'historicalYear' in cue));
  if (!cues.length) return { status: 'missing', cues: [] };
  if (production?.review?.sync !== 'validated' && !cues.every(cue => cue.validated === true)) {
    return { status: 'unvalidated', cues: [] };
  }
  const result = cues.map(cue => ({ time: Number(cue.timeSeconds ?? cue.time), year: historicalYear(cue.historicalYear ?? cue.year) }));
  if (result.some((cue, i) => !Number.isFinite(cue.time) || cue.time < 0 || cue.year === null
    || (Number.isFinite(duration) && cue.time > duration)
    || (i > 0 && cue.time <= result[i - 1].time))) return { status: 'invalid', cues: [] };
  return { status: 'validated', cues: result };
}

export function stateForVideo(point, production, currentTime, duration, config = CHRONOS_CONFIG) {
  const checked = validatedCues(production, duration);
  if (checked.status === 'validated') {
    const cues = checked.cues;
    const time = Math.max(0, Number(currentTime) || 0);
    let year = cues[0].year;
    for (let i = 1; i < cues.length; i++) {
      if (time <= cues[i].time) {
        year = lerp(cues[i - 1].year, cues[i].year, clamp((time - cues[i - 1].time) / (cues[i].time - cues[i - 1].time), 0, 1));
        break;
      }
      year = cues[i].year;
    }
    return { ...clockState(year, config), sync: 'validated', cueStatus: checked.status };
  }
  const range = topicRange(point, config);
  const progress = Number.isFinite(duration) && duration > 0 ? clamp((Number(currentTime) || 0) / duration, 0, 1) : 0;
  // V002 title sequence precedes the spoken historical milestones.
  let clockProgress = progress;
  if (point?.id === 'carbon-history-intro' && duration === 35.45) {
    const times = [0, 17.357, 20, 24, 28, 32.032, duration];
    const i = times.findIndex((time, index) => index > 0 && time >= currentTime);
    if (i > 0) {
      const fraction = clamp((currentTime - times[i - 1]) / (times[i] - times[i - 1]), 0, 1);
      clockProgress = lerp(config.anchors[i - 1].progress, config.anchors[i].progress, fraction);
    }
  }
  const year = range.showcase ? showcaseYear(clockProgress, config) : (range.start === null ? null : lerp(range.start, range.end, progress));
  const state = clockState(year, config);
  return state ? { ...state, sync: range.start === range.end ? 'historical-position' : 'proportional-fallback', cueStatus: checked.status } : null;
}

export function formatHistoricalYear(year, language = 'en') {
  if (!Number.isFinite(year)) return '—';
  const integer = Math.floor(year);
  const labels = { en: ['BCE', 'CE'], fr: ['av. n. è.', 'de n. è.'], nl: ['v.Chr.', 'n.Chr.'], de: ['v. Chr.', 'n. Chr.'] };
  const era = labels[language.split('-')[0]] || labels.en;
  return `${Math.abs(integer <= 0 ? 1 - integer : integer).toLocaleString(language)} ${era[integer <= 0 ? 0 : 1]}`;
}
