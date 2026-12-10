let expanded = false;
let autoNext = false;

export function renderCarbonHistoryReader() {
  return `<div class="carbon-history-reader-controls" aria-label="Carbon History reading controls">
    <button type="button" class="btn-secondary" data-carbon-reader-toggle aria-pressed="${expanded}">${expanded ? 'Compact view' : 'Full page'}</button>
    <label class="carbon-history-auto-next"><input type="checkbox" data-carbon-auto-next${autoNext ? ' checked' : ''}> Auto-next</label>
    <span class="carbon-history-reader-note" data-carbon-reader-note role="status">Advance after each video; text-only milestones pause for reading.</span>
  </div>`;
}

export function mountCarbonHistoryReader(container, { onNext, hasNext } = {}) {
  const panel = container.closest('#detail-panel');
  const toggle = container.querySelector('[data-carbon-reader-toggle]');
  const auto = container.querySelector('[data-carbon-auto-next]');
  const note = container.querySelector('[data-carbon-reader-note]');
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
    note.textContent = autoNext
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
    if (hasNext?.()) onNext?.();
    else {
      autoNext = false;
      sync();
      note.textContent = 'End of the Carbon History timeline.';
    }
  };
  toggle.addEventListener('click', onToggle);
  auto.addEventListener('change', onAuto);
  document.addEventListener('keydown', onKey, true);
  video?.addEventListener('ended', onEnded);
  sync();
  if (!video) note.textContent = 'Text-only milestone. Read the evidence, then choose Next.';
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    observer?.disconnect();
    toggle.removeEventListener('click', onToggle);
    auto.removeEventListener('change', onAuto);
    document.removeEventListener('keydown', onKey, true);
    video?.removeEventListener('ended', onEnded);
    video?.pause();
    panel?.classList.remove('carbon-history-reader');
  };
  observer = new MutationObserver(() => {
    if (!container.contains(toggle)) dispose();
  });
  observer.observe(container, { childList: true });
  return dispose;
}
