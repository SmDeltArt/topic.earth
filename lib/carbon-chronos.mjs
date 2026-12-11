import { clockState, stateForVideo, topicRange, formatHistoricalYear } from './carbon-chronos-model.mjs';
import { clockSvg, updateClockSvg } from './carbon-chronos-art.mjs';
import {filmChapterAt} from './carbon-film.mjs';

const translations = {
  en: { title: 'Carbon History Clock', show: 'Show clock', position: 'Symbolic position', elapsed: 'Historical sweep', metaphor: 'Educational metaphor · not an extinction forecast or the official Doomsday Clock', pending: 'Proportional preview · narration cues pending', validated: 'Validated narration cues', static: 'Historical position', prehistory: 'Prehistoric human histories', sapiens: 'Overlapping human histories', agriculture: 'Early agriculture', settlements: 'Farming societies', industry: 'Industrial era', acceleration: 'Great Acceleration', present: 'Contemporary world', reduced: 'Reduced motion', note: 'V001 · independent SVG hands on your original artwork' },
  fr: { title: 'Horloge de l’histoire du carbone', show: 'Afficher l’horloge', position: 'Position symbolique', elapsed: 'Parcours historique', metaphor: 'Métaphore pédagogique · ni prévision d’extinction ni Horloge de l’Apocalypse officielle', pending: 'Aperçu proportionnel · repères narratifs à valider', validated: 'Repères narratifs validés', static: 'Position historique', prehistory: 'Histoires humaines préhistoriques', sapiens: 'Histoires humaines qui se chevauchent', agriculture: 'Débuts de l’agriculture', settlements: 'Sociétés agricoles', industry: 'Ère industrielle', acceleration: 'Grande Accélération', present: 'Monde contemporain', reduced: 'Mouvements réduits', note: 'V001 · aiguilles SVG sur votre illustration originale' },
  nl: { title: 'Klok van de koolstofgeschiedenis', show: 'Klok tonen', position: 'Symbolische stand', elapsed: 'Historisch verloop', metaphor: 'Educatieve metafoor · geen uitstervingsvoorspelling of officiële Doomsday Clock', pending: 'Proportionele voorvertoning · vertelmarkeringen nog te valideren', validated: 'Gevalideerde vertelmarkeringen', static: 'Historische stand', prehistory: 'Prehistorische mensengeschiedenis', sapiens: 'Overlappende mensengeschiedenissen', agriculture: 'Vroege landbouw', settlements: 'Landbouwsamenlevingen', industry: 'Industrieel tijdperk', acceleration: 'Grote Versnelling', present: 'Hedendaagse wereld', reduced: 'Minder beweging', note: 'V001 · onafhankelijke SVG-wijzers op uw originele afbeelding' },
  de: { title: 'Uhr der Kohlenstoffgeschichte', show: 'Uhr anzeigen', position: 'Symbolischer Stand', elapsed: 'Historischer Verlauf', metaphor: 'Bildungsmetapher · keine Aussterbeprognose oder offizielle Weltuntergangsuhr', pending: 'Proportionale Vorschau · Erzählmarken noch zu prüfen', validated: 'Geprüfte Erzählmarken', static: 'Historischer Stand', prehistory: 'Prähistorische Menschheitsgeschichte', sapiens: 'Überlappende Menschheitsgeschichten', agriculture: 'Frühe Landwirtschaft', settlements: 'Landwirtschaftliche Gesellschaften', industry: 'Industriezeitalter', acceleration: 'Große Beschleunigung', present: 'Gegenwart', reduced: 'Reduzierte Bewegung', note: 'V001 · unabhängige SVG-Zeiger auf Ihrer Originalgrafik' }
};
let visible = true;
let manifestPromise;
const copyFor = language => translations[String(language || 'en').split('-')[0]] || translations.en;

export function renderCarbonChronos(point, language = 'en') {
  const copy = copyFor(language);
  const range = topicRange(point);
  const state = clockState(range.start);
  if (!state) return '';
  return `<section class="carbon-chronos" data-carbon-chronos aria-label="${copy.title}" title="${copy.metaphor}">
    <div class="chronos-art">${clockSvg(state)}</div>
    <div class="chronos-copy"><strong class="chronos-title">${copy.title}</strong>
      <strong data-chronos-year>${formatHistoricalYear(state.year, language)}</strong>
      <strong data-chronos-time title="${copy.position}">${state.time}</strong>
    </div>
  </section>`;
}

export class CarbonHistoryChronos {
  constructor(container, point, language = 'en') {
    this.container = container;
    this.root = container.querySelector('[data-carbon-chronos]');
    this.point = point;
    this.language = language;
    this.copy = copyFor(language);
    this.video = container.querySelector('[data-carbon-history-video]');
    this.disposed = false;
    this.frames = 0;
    this.listeners = [];
    if (!this.root) return;
    this.motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const listen = (target, type, fn) => { target?.addEventListener(type, fn); this.listeners.push(() => target?.removeEventListener(type, fn)); };
    const update = () => this.update();
    const restart = () => { this.stop(); this.update(); this.start(); };
    for (const event of ['loadedmetadata', 'durationchange', 'timeupdate', 'seeking', 'seeked', 'ended', 'ratechange']) listen(this.video, event, update);
    listen(this.video, 'playing', restart);
    listen(this.video, 'pause', () => { this.stop(); this.update(); });
    listen(this.root.querySelector('[data-chronos-visible]'), 'change', event => {
      visible = event.target.checked;
      this.root.querySelector('[data-chronos-body]').hidden = !visible;
      restart();
    });
    listen(document, 'visibilitychange', restart);
    listen(this.motion, 'change', restart);
    this.observer = new MutationObserver(() => { if (!container.contains(this.root)) this.destroy(); });
    this.observer.observe(container, { childList: true });
    this.update();
    if (this.video) {
      manifestPromise ||= fetch('/assets/topics/carbon-history/production-manifest.json').then(response => {
        if (!response.ok) throw new Error('Manifest unavailable');
        return response.json();
      }).catch(() => null);
      manifestPromise.then(manifest => {
        if (this.disposed) return;
        this.production = manifest?.topics?.find(entry => entry.id === point.id)?.production;
        this.update();
      });
      this.start();
    }
  }

  update() {
    if (this.disposed || !this.root || !visible) return;
    const filmChapter=this.video?.dataset.filmMode==='full'?filmChapterAt(this.video.currentTime):null;
    const start=filmChapter?.start ?? Number(this.video?.dataset.segmentStart || 0);
    const end=filmChapter?.end ?? Number(this.video?.dataset.segmentEnd || this.video?.duration);
    const state = this.video
      ? stateForVideo(filmChapter?.clockTopic || this.point, filmChapter?null:this.production, Math.max(0,this.video.currentTime-start), end-start)
      : { ...clockState(topicRange(this.point).start), sync: 'historical-position' };
    if (!state || !Number.isFinite(state.year)) return;
    const renderKey = `${state.year}|${state.sync}|${Boolean(this.motion?.matches)}|${this.language}`;
    if (renderKey === this.renderKey) return;
    this.renderKey = renderKey;
    this.state = state;
    updateClockSvg(this.root.querySelector('svg'), state, this.motion?.matches);
    this.root.querySelector('[data-chronos-year]').textContent = formatHistoricalYear(state.year, this.language);
    this.root.querySelector('[data-chronos-time]').textContent = state.time;


    this.root.title = this.copy.metaphor + ' · ' + this.copy[state.period] + ' · ' + this.copy[state.sync === 'validated' ? 'validated' : state.sync === 'historical-position' ? 'static' : 'pending'];
    this.root.dataset.year = String(state.year);
    this.root.dataset.rotation = String(state.rotation);
    this.root.dataset.sync = state.sync;
    this.frames++;
  }

  start() {
    if (this.disposed || !visible || document.hidden || !this.video || this.video.paused || this.video.ended || this.motion?.matches || this.frame !== undefined) return;
    const tick = () => { this.frame = undefined; this.update(); this.start(); };
    this.frameType = this.video.requestVideoFrameCallback ? 'video' : 'animation';
    this.frame = this.frameType === 'video' ? this.video.requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
  }

  stop() {
    if (this.frame === undefined) return;
    if (this.frameType === 'video') this.video?.cancelVideoFrameCallback(this.frame);
    else cancelAnimationFrame(this.frame);
    this.frame = undefined;
  }

  destroy() {
    if (this.disposed) return;
    this.disposed = true;
    this.stop();
    this.listeners.forEach(remove => remove());
    this.listeners = [];
    this.observer?.disconnect();
  }
}
