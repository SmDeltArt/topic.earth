import { musicPlayer } from './music-player.mjs';
import { renderCarbonChronos, CarbonHistoryChronos } from './carbon-chronos.mjs?v=chronos-v001';
import { renderCarbonVideoMedia, CarbonVideoMedia } from './carbon-video-media.mjs';
import {filmChapter,filmSource} from './carbon-film.mjs';
import { renderCarbonHistoryReader, mountCarbonHistoryReader } from './carbon-history-reader.mjs?v=20261210-reader';

const videoRoot = 'assets/topics/carbon-history/videos/';

// Chapter assignments confirmed by the author; source masters remain offline.
export const CARBON_HISTORY_VIDEOS = Object.freeze({
  'carbon-history-intro': `${videoRoot}carbon-history-chronos-intro-v001.mp4`,
  'carbon-history-crawford-lake-proposal-2023': filmSource(false),
  "carbon-history-tyndall-1859": `${videoRoot}chapter-01.mp4`,
  "carbon-history-drake-well-1859": `${videoRoot}chapter-02.mp4`,
  "carbon-history-arrhenius-1896": `${videoRoot}chapter-03.mp4`,
  "carbon-history-callendar-1938": `${videoRoot}approved-chapter-04.mp4`,
  "carbon-history-keeling-curve-1958": `${videoRoot}chapter-05.mp4`,
  "carbon-history-santa-barbara-1969": `${videoRoot}approved-chapter-06.mp4`,
  "carbon-history-ipcc-1988": `${videoRoot}approved-chapter-07.mp4`,
  "carbon-history-exxon-valdez-1989": `${videoRoot}approved-chapter-08.mp4`,
  "carbon-history-unfccc-1992": `${videoRoot}approved-chapter-09.mp4`,
  "carbon-history-kyoto-1997": `${videoRoot}approved-chapter-10.mp4`,
  "carbon-history-deepwater-horizon-2010": `${videoRoot}approved-chapter-11.mp4`,
  "carbon-history-carbon-majors-2013": `${videoRoot}approved-chapter-12.mp4`,
  "carbon-history-paris-agreement-2015": `${videoRoot}approved-chapter-13.mp4`,
  "carbon-history-exxonmobil-projections-2023": `${videoRoot}approved-chapter-14.mp4`,
  "carbon-history-carbon-majors-2024": `${videoRoot}approved-chapter-15.mp4`,
  "carbon-history-hormuz-pump-prices-2026": `${videoRoot}approved-chapter-19.mp4`,
  "carbon-history-preindustrial-carbon-cycle": `${videoRoot}approved-chapter-17.mp4`,
  "carbon-history-industrial-revolution": `${videoRoot}approved-chapter-18.mp4`,
  "carbon-history-great-acceleration": `${videoRoot}chapter-19.mp4`,
  "carbon-history-russia-ukraine-energy": `${videoRoot}approved-chapter-20.mp4`,
  "carbon-history-shared-future-2026": `${videoRoot}chapter-21.mp4`
});

export function isCarbonHistoryTopic(point) {
  return Boolean(point && (point.category === 'carbon-history' || point.isCarbonHistory || point.carbonHistory));
}

export function renderCarbonHistoryVideo(point, escapeHtml, { language = 'en' } = {}) {
  if (!isCarbonHistoryTopic(point)) return '';
  const controls = renderCarbonHistoryReader({hasNarration:Boolean(filmChapter(point))}) + renderCarbonChronos(point, language);
  const src = filmChapter(point)?filmSource(typeof matchMedia==='function'&&matchMedia('(max-width:768px)').matches):CARBON_HISTORY_VIDEOS[point?.id];
  if (!src) return controls + renderCarbonVideoMedia(point);
  return `${controls}<section class="detail-section carbon-history-video" aria-label="Chapter video">
    <video class="topic-direct-video" data-carbon-history-video src="${src}"
      aria-label="${escapeHtml(point.title || 'Carbon History')} video"
      controls playsinline autoplay preload="metadata" style="display:block;width:100%;height:auto;max-height:55vh;background:#000;border-radius:8px">
      <a href="${src}">Open video</a>
    </video>
    ${renderCarbonVideoMedia(point)}
    <button type="button" class="btn-primary" data-carbon-video-play hidden>▶ Play video with sound</button>
    <p class="section-content compact" data-carbon-video-status role="status" hidden></p>
    <a class="source-link" data-carbon-video-open href="${src}" target="_blank" rel="noopener noreferrer" hidden>Open video</a>
  </section>`;
}

export function mountCarbonHistoryVideo(container, options = {}) {
  const disposeReader = mountCarbonHistoryReader(container, options);
  const chronos = new CarbonHistoryChronos(container, options.point, options.language);
  const disposeAll = () => { chronos.destroy(); disposeReader(); };
  const video = container.querySelector('[data-carbon-history-video]');
  if (!video) {
    const read=container.querySelector('[data-carbon-read]');
    const onRead=()=>options.onReadTranscript?.({text:new DOMParser().parseFromString([options.point?.title,options.point?.summary,options.point?.insight].filter(Boolean).join('. '),'text/html').body.textContent,language:'en',topic:options.point});
    read?.addEventListener('click',onRead);
    return ()=>{read?.removeEventListener('click',onRead);disposeAll();};
  }
  const media = new CarbonVideoMedia(container, video, options);
  const button = container.querySelector('[data-carbon-video-play]');
  const status = container.querySelector('[data-carbon-video-status]');
  const open = container.querySelector('[data-carbon-video-open]');
  let disposed = false;
  const showStatus = text => { status.textContent = text; status.hidden = !text; };
  let resumeGeneration;
  const suspendMusic = () => {
    if (disposed || video.paused || !(musicPlayer.playing || musicPlayer.pending)) return;
    musicPlayer.pause();
    resumeGeneration = musicPlayer.generation;
  };
  const restoreMusic = () => {
    const resume = resumeGeneration === musicPlayer.generation;
    resumeGeneration = undefined;
    if (resume) void musicPlayer.play();
  };
  video.addEventListener('play', suspendMusic);
  video.addEventListener('pause', restoreMusic);
  video.addEventListener('ended', restoreMusic);
  const onPlaying = () => { suspendMusic(); button.hidden = true; open.hidden = true; showStatus(''); };
  const onError = async () => {
    const failedSource=video.getAttribute('src');
    await media.ready;
    if (disposed) return;
    if(video.getAttribute('src')!==failedSource)return;
    if(media.tryFallback())return;
    button.hidden = false;
    open.hidden = false;
    showStatus('Video could not load. Retry playback or open the video directly.');
  };
  const play = async () => {
    await media.ready;
    if (disposed) return;
    media.applyAudioPolicy();
    video.volume = 1;
    try { const playback=video.play();media.playNarration();await playback; }
    catch (error) {
      if (disposed || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') {
        button.hidden = false;
        showStatus('Your browser requires a click to play with sound.');
      } else onError();
    }
  };
  const onNarrationStatus=event=>{if(event.detail?.blocked){button.hidden=false;showStatus('Click Play to enable narration.');}else{button.hidden=true;showStatus('');}};
  button.addEventListener('click', play);
  video.addEventListener('carbon-narration-status',onNarrationStatus);
  video.addEventListener('playing', onPlaying);
  video.addEventListener('error', onError);
  const panel = container.closest('#detail-panel');
  const observer = new MutationObserver(() => {
    if (!video.isConnected || !container.contains(video) || panel?.matches('.hidden, [hidden]')) dispose();
  });
  observer.observe(container, {childList:true, subtree:true});
  if (panel) observer.observe(panel, {attributes:true, attributeFilter:['class','hidden']});
  void play();
  function dispose() {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    video.removeEventListener('play', suspendMusic);
    video.removeEventListener('pause', restoreMusic);
    video.removeEventListener('ended', restoreMusic);
    media.destroy();
    disposeAll();
    button.removeEventListener('click', play);
    video.removeEventListener('playing', onPlaying);
    video.removeEventListener('error', onError);
    video.removeEventListener('carbon-narration-status',onNarrationStatus);
    video.pause();
    restoreMusic();
  }
  return dispose;
}
