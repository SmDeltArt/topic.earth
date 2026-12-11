import {Settings} from './settings.js?v=local-colour-picker-20261012';
let expanded = false;
let autoNext = false;

export function renderCarbonHistoryReader({hasNarration=false}={}) {
  return `<div class="carbon-history-reader-controls" aria-label="Carbon History reading controls">
    <button type="button" class="btn-secondary" data-carbon-reader-toggle aria-pressed="${expanded}">${expanded ? 'Compact view' : 'Full page'}</button>
    <span class="carbon-playback-options"><label class="carbon-history-auto-next" title="Advance after each video; text-only milestones pause for reading."><input type="checkbox" data-carbon-auto-next${autoNext ? ' checked' : ''}> Auto-next</label>
    <label class="carbon-history-auto-next" title="Play the recorded voice with the video's music and sound effects."><input type="checkbox" data-carbon-narration${Settings.get().carbonNarrationEnabled!==false?' checked':''}${hasNarration?'':' disabled'}> Narration</label></span>
  </div>`;
}

export function mountCarbonHistoryReader(container, { onNext, hasNext } = {}) {
  const panel = container.closest('#detail-panel');
  const toggle = container.querySelector('[data-carbon-reader-toggle]');
  const auto = container.querySelector('[data-carbon-auto-next]');
  const note = container.querySelector('.carbon-history-auto-next');
  const video = container.querySelector('[data-carbon-history-video]');
  if (!toggle) return () => {};
  let disposed = false;
  let observer;
  const sync = () => {
    panel?.classList.toggle('carbon-history-reader', expanded);
    toggle.setAttribute('aria-pressed', String(expanded));
    toggle.textContent = expanded ? 'Compact view' : 'Full page';
    auto.checked = autoNext;
  };
  const onToggle = () => { expanded = !expanded; sync(); };
  const onAuto = () => {
    autoNext = auto.checked;
    note.title = autoNext
      ? 'Auto-next on. Text-only milestones pause for reading.'
      : 'Auto-next off. Use Previous or Next to move through history.';
  };
  const onKey = event => {
    if (event.key === 'Escape' && expanded) {
      event.preventDefault();
      event.stopImmediatePropagation();
      expanded = false;
      sync();
      toggle.focus();
    }
  };
  const onEnded = () => {
    if (disposed || !autoNext) return;
    if(video?.dataset.filmMode==='full'){autoNext=false;sync();note.title='End of the full Carbon History film.';return;}
    if (hasNext?.()) onNext?.();
    else {
      autoNext = false;
      sync();
      note.title = 'End of the Carbon History timeline.';
    }
  };
  toggle.addEventListener('click', onToggle);
  auto.addEventListener('change', onAuto);
  document.addEventListener('keydown', onKey, true);
  video?.addEventListener('ended', onEnded);
  video?.addEventListener('carbon-segment-ended',onEnded);
  sync();
  if (!video) note.title = 'Text-only milestone. Read the evidence, then choose Next.';
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    observer?.disconnect();
    toggle.removeEventListener('click', onToggle);
    auto.removeEventListener('change', onAuto);
    document.removeEventListener('keydown', onKey, true);
    video?.removeEventListener('ended', onEnded);
    video?.removeEventListener('carbon-segment-ended',onEnded);
    video?.pause();
    panel?.classList.remove('carbon-history-reader');
  };
  observer = new MutationObserver(() => {
    if (!container.contains(toggle)) dispose();
  });
  observer.observe(container, { childList: true });
  return dispose;
}
