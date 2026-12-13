import { ResearchSourcesManager, educationParagraphs, educationPrompt } from './research-sources.mjs';
import { OllamaConnectionManager } from './ollama-connection.mjs';

const encode = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

export function mountEducationalResearch(panel, { t, language, readNasa, getProvider, onApply, reference }) {
  const manager = new ResearchSourcesManager({ readNasa });
  const label = key => encode(t(key));
  let records = [];
  let story = null;
  let running = false;
  panel.innerHTML = `
    <summary>${label('title')}</summary>
    <div class="education-research-fields">
      <label>${label('query')}<input data-research="query" type="search" maxlength="180"></label>
      <p class="setting-hint">${label('privacy')}</p>
      <button type="button" class="btn-primary-alt" data-research="find">${label('find')}</button>
      <details data-research="fallback">
        <summary>${label('browser')}</summary>
        <label>${label('engine')}<select data-research="engine"><option value="duckduckgo">DuckDuckGo</option><option value="google">Google</option></select></label>
        <button type="button" class="btn-secondary" data-research="open">${label('open')}</button>
      </details>
      <details>
        <summary>${label('manual')}</summary>
        <label>${label('url')}<input type="url" data-research="url" maxlength="1800"></label>
        <label>${label('sourceTitle')}<input type="text" data-research="sourceTitle" maxlength="300"></label>
        <label>${label('excerpt')}<textarea data-research="excerpt" rows="3" maxlength="1800"></textarea></label>
        <button type="button" class="btn-secondary" data-research="add">${label('add')}</button>
      </details>
      <section>
        <h3>${label('collected')}</h3>
        <ol data-research="records"></ol>
      </section>
      <section>
        <h3>${label('generate')}</h3>
        <p class="setting-hint" data-research="provider"></p>
        <a data-research="quick" href="/ollama-install-guide.html" target="_blank" rel="noopener noreferrer">${label('quick')}</a>
        <button type="button" class="btn-primary-alt" data-research="draft">${label('draft')}</button>
        <div data-research="result"></div>
        <button type="button" class="btn-secondary" data-research="apply" hidden>${label('apply')}</button>
      </section>
      <p data-research="status" role="status" aria-live="polite"></p>
    </div>`;
  const field = name => panel.querySelector('[data-research="' + name + '"]');
  const question = () => manager.query(field('query').value);
  const status = (key, suffix = '') => { field('status').textContent = t(key) + suffix; };

  function render() {
    const config = getProvider();
    const local = config?.provider === 'ollama' && config.config?.host && config.model;
    field('provider').textContent = local ? t('local') + ' · ' + config.model : t('needsOllama');
    field('quick').hidden = Boolean(local);
    field('query').disabled = running;
    field('find').disabled = running;
    field('add').disabled = running;
    field('draft').disabled = running || !local || !records.some(record => record.extract);
    field('apply').hidden = !story;
    field('records').innerHTML = records.map(record => `<li><a href="${encode(record.url)}" target="_blank" rel="noopener noreferrer">${encode(record.title)}</a>
      <small>${encode(record.organization)} · ${label(record.method)}${record.publishedAt ? ' · ' + encode(record.publishedAt) : ''}</small>
      ${record.extract ? '<p>' + encode(record.extract) + '</p>' : ''}
      <button type="button" class="btn-secondary" data-remove="${encode(record.url)}" ${running ? 'disabled' : ''}>${label('remove')}</button>
    </li>`).join('');
  }

  function clearDraft() {
    story = null;
    field('result').replaceChildren();
  }

  panel.addEventListener('toggle', render);
  field('query').addEventListener('input', () => { clearDraft(); render(); });
  field('open').addEventListener('click', () => {
    const url = manager.browserSearch(question(), field('engine').value);
    if (!url) return status('needsQuery');
    window.open(url, '_blank', 'noopener,noreferrer');
    status('opened');
  });
  field('find').addEventListener('click', async () => {
    if (running) return;
    const query = question();
    if (!query) return status('needsQuery');
    running = true;
    clearDraft();
    render();
    status('finding');
    try {
      const { records: matches, failures, covered } = await manager.search(query);
      records = manager.merge(records, matches);
      if (!covered) field('fallback').open = true;
      status(covered ? 'found' : 'insufficient', failures.length ? ' · ' + t('unavailable') + ' ' + failures.join(', ') : '');
    } finally {
      running = false;
      render();
    }
  });
  field('add').addEventListener('click', () => {
    if (running) return;
    const record = manager.manual({
      url: field('url').value, title: field('sourceTitle').value, extract: field('excerpt').value,
    });
    if (!record) return status('needsManual');
    const next = manager.merge(records, [record]);
    if (!next.includes(record)) return status('limit');
    records = next;
    for (const name of ['url', 'sourceTitle', 'excerpt']) field(name).value = '';
    clearDraft();
    status('added');
    render();
  });
  field('records').addEventListener('click', event => {
    const button = event.target.closest('[data-remove]');
    if (running || !button) return;
    records = records.filter(record => record.url !== button.dataset.remove);
    clearDraft();
    render();
  });
  field('draft').addEventListener('click', async () => {
    if (running) return;
    const query = question();
    if (!query) return status('needsQuery');
    const provider = getProvider();
    if (provider?.provider !== 'ollama' || !provider.config?.host || !provider.model) return status('needsOllama');
    const withExtracts = records.filter(record => record.extract);
    const { evidence, prompt } = educationPrompt(query, withExtracts, language);
    if (!evidence.length) return;
    running = true;
    clearDraft();
    render();
    status('generating');
    try {
      const client = new OllamaConnectionManager(provider.config.host, { localOnly: true });
      const response = await client.generate(provider.model, prompt, {
        format: 'json', options: { temperature: 0.2, num_predict: 1000 },
      });
      const paragraphs = educationParagraphs(response.response, evidence.length);
      if (!paragraphs.length) throw new Error('Empty educational draft');
      const ids = [...new Set(paragraphs.flatMap(paragraph => paragraph.ids))].sort((a, b) => a - b);
      const sources = ids.map(id => withExtracts[id - 1]);
      const html = '<article><h2>' + encode(query) + '</h2>' +
        paragraphs.map(({ body, ids: anchors }) => '<p>' + encode(body) + ' ' +
          anchors.map(id => '<a href="' + encode(withExtracts[id - 1].url) + '" rel="noopener noreferrer">[' +
            (ids.indexOf(id) + 1) + ']</a>').join(' ') + '</p>').join('') +
        '<h3>' + label('collected') + '</h3><ol>' + sources.map(source => '<li><a href="' +
          encode(source.url) + '" rel="noopener noreferrer">' + encode(source.title) + '</a> · ' +
          encode(source.organization) + ' · ' + label(source.method) + '</li>').join('') + '</ol></article>';
      story = { title: query, summary: paragraphs[0].body, html, sources, reference };
      field('result').innerHTML = html;
      status('review');
    } catch {
      status('generationFailed');
    } finally {
      running = false;
      render();
    }
  });
  field('apply').addEventListener('click', () => {
    if (story && panel.isConnected) onApply(story);
  });
  render();
}
