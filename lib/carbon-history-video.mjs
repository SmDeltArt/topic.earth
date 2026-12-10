const videoRoot = 'assets/topics/carbon-history/videos/';

// Chapter assignments confirmed by the author; source masters remain offline.
export const CARBON_HISTORY_VIDEOS = Object.freeze({
  'carbon-history-tyndall-1859': `${videoRoot}chapter-01.mp4`,
  'carbon-history-drake-well-1859': `${videoRoot}chapter-02.mp4`,
  'carbon-history-arrhenius-1896': `${videoRoot}chapter-03.mp4`,
  'carbon-history-callendar-1938': `${videoRoot}chapter-04.mp4`,
  'carbon-history-keeling-curve-1958': `${videoRoot}chapter-05.mp4`,
  'carbon-history-santa-barbara-1969': `${videoRoot}chapter-06.mp4`,
  'carbon-history-ipcc-1988': `${videoRoot}chapter-07.mp4`,
  'carbon-history-exxon-valdez-1989': `${videoRoot}chapter-08.mp4`,
  'carbon-history-unfccc-1992': `${videoRoot}chapter-09.mp4`,
  'carbon-history-kyoto-1997': `${videoRoot}chapter-10.mp4`,
  'carbon-history-deepwater-horizon-2010': `${videoRoot}chapter-11.mp4`,
  'carbon-history-carbon-majors-2013': `${videoRoot}chapter-12.mp4`,
  'carbon-history-paris-agreement-2015': `${videoRoot}chapter-13.mp4`,
  'carbon-history-exxonmobil-projections-2023': `${videoRoot}chapter-14.mp4`,
  'carbon-history-carbon-majors-2024': `${videoRoot}chapter-15.mp4`,
  'carbon-history-hormuz-pump-prices-2026': `${videoRoot}chapter-16.mp4`,
  'carbon-history-preindustrial-carbon-cycle': `${videoRoot}chapter-17.mp4`,
  'carbon-history-industrial-revolution': `${videoRoot}chapter-18.mp4`,
  'carbon-history-great-acceleration': `${videoRoot}chapter-19.mp4`,
  'carbon-history-russia-ukraine-energy': `${videoRoot}chapter-20.mp4`,
  'carbon-history-shared-future-2026': `${videoRoot}chapter-21.mp4`,
  "carbon-history-film-ch04-callendar-1938": `${videoRoot}approved-chapter-04.mp4`,
  "carbon-history-film-ch06-santa-barbara-1969": `${videoRoot}approved-chapter-06.mp4`,
  "carbon-history-film-ch07-ipcc-1988": `${videoRoot}approved-chapter-07.mp4`,
  "carbon-history-film-ch08-exxon-valdez-1989": `${videoRoot}approved-chapter-08.mp4`,
  "carbon-history-film-ch09-unfccc-1992": `${videoRoot}approved-chapter-09.mp4`,
  "carbon-history-film-ch10-kyoto-1997": `${videoRoot}approved-chapter-10.mp4`,
  "carbon-history-film-ch11-deepwater-horizon-2010": `${videoRoot}approved-chapter-11.mp4`,
  "carbon-history-film-ch12-carbon-majors-2013": `${videoRoot}approved-chapter-12.mp4`,
  "carbon-history-film-ch13-paris-agreement-2015": `${videoRoot}approved-chapter-13.mp4`,
  "carbon-history-film-ch14-exxonmobil-projections-2023": `${videoRoot}approved-chapter-14.mp4`,
  "carbon-history-film-ch15-carbon-majors-2024": `${videoRoot}approved-chapter-15.mp4`,
  "carbon-history-film-ch16-hormuz-pump-prices-2026": `${videoRoot}approved-chapter-16.mp4`,
  "carbon-history-film-ch17-preindustrial-carbon-cycle": `${videoRoot}approved-chapter-17.mp4`,
  "carbon-history-film-ch18-industrial-revolution": `${videoRoot}approved-chapter-18.mp4`,
  "carbon-history-film-ch19-hormuz-pump-prices-2026": `${videoRoot}approved-chapter-19.mp4`,
  "carbon-history-film-ch20-russia-ukraine-energy": `${videoRoot}approved-chapter-20.mp4`
});

export function isCarbonHistoryTopic(point) {
  return Boolean(point && (point.category === 'carbon-history' || point.isCarbonHistory || point.carbonHistory));
}

export function renderCarbonHistoryVideo(point, escapeHtml) {
  const src = CARBON_HISTORY_VIDEOS[point?.id];
  if (!src) return '';
  return `<section class="detail-section carbon-history-video" aria-label="Chapter video">
    <video class="topic-direct-video" data-carbon-history-video src="${src}"
      aria-label="${escapeHtml(point.title || 'Carbon History')} video"
      controls playsinline autoplay preload="metadata" style="display:block;width:100%;height:auto;max-height:55vh;background:#000;border-radius:8px">
      <a href="${src}">Open video</a>
    </video>
    <div class="section-content compact">AI-generated educational reconstruction · Original video audio</div>
    <button type="button" class="btn-primary" data-carbon-video-play hidden>▶ Play video with sound</button>
    <p class="section-content compact" data-carbon-video-status role="status" hidden></p>
    <a class="source-link" data-carbon-video-open href="${src}" target="_blank" rel="noopener noreferrer" hidden>Open video</a>
  </section>`;
}

export function mountCarbonHistoryVideo(container) {
  const video = container.querySelector('[data-carbon-history-video]');
  if (!video) return () => {};
  const button = container.querySelector('[data-carbon-video-play]');
  const status = container.querySelector('[data-carbon-video-status]');
  const open = container.querySelector('[data-carbon-video-open]');
  let disposed = false;
  const showStatus = text => { status.textContent = text; status.hidden = !text; };
  const onPlaying = () => { button.hidden = true; open.hidden = true; showStatus(''); };
  const onError = () => {
    if (disposed) return;
    button.hidden = false;
    open.hidden = false;
    showStatus('Video could not load. Retry playback or open the video directly.');
  };
  const play = async () => {
    if (disposed) return;
    video.muted = false;
    video.volume = 1;
    try { await video.play(); }
    catch (error) {
      if (disposed || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') {
        button.hidden = false;
        showStatus('Your browser requires a click to play with sound.');
      } else onError();
    }
  };
  button.addEventListener('click', play);
  video.addEventListener('playing', onPlaying);
  video.addEventListener('error', onError);
  void play();
  return () => {
    disposed = true;
    button.removeEventListener('click', play);
    video.removeEventListener('playing', onPlaying);
    video.removeEventListener('error', onError);
    video.pause();
  };
}
