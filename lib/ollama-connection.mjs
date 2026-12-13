export const DEFAULT_OLLAMA_HOST = 'http://127.0.0.1:11434';
const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);

export function ollamaHost(value = '', { localOnly = false } = {}) {
  const input = String(value || '').trim() || DEFAULT_OLLAMA_HOST;
  let url;
  try {
    url = new URL(input.includes('://') ? input : 'http://' + input);
  } catch {
    throw new OllamaError('host');
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
      url.search || url.hash || (localOnly && (!LOOPBACK.has(url.hostname) || url.pathname !== '/'))) {
    throw new OllamaError('host');
  }
  return url.origin + url.pathname.replace(/\/+$/, '');
}

export class OllamaError extends Error {
  constructor(code, status = 0) {
    super(code);
    this.name = 'OllamaError';
    this.code = code;
    this.status = status;
  }
}

export function isCloudModel(model) {
  return Boolean(model.remote_host || model.remote_model || /(?:^|[:-])cloud(?:$|[-:])/i.test(model.name));
}

async function networkPermission() {
  for (const name of ['loopback-network', 'local-network-access']) {
    try {
      const result = await globalThis.navigator?.permissions?.query({ name });
      if (result) return result.state;
    } catch {
      // Older browsers do not expose this permission through the Permissions API.
    }
  }
  return 'unknown';
}

export function matchesOllamaModel(installed, selected) {
  return installed === selected || installed === selected + ':latest';
}

export class OllamaConnectionManager {
  constructor(host, { localOnly = false, fetcher = (url, options) => globalThis.fetch(url, options) } = {}) {
    this.host = ollamaHost(host, { localOnly });
    this.fetcher = fetcher;
    this.localOnly = localOnly;
  }

  async request(path, { body, timeout = 8000, signal } = {}) {
    const timeoutSignal = AbortSignal.timeout(timeout);
    let response;
    try {
      response = await this.fetcher(this.host + path, {
        method: body ? 'POST' : 'GET',
        ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
        signal: signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal,
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      if (await networkPermission() === 'denied') throw new OllamaError('permission');
      if (timeoutSignal.aborted) throw new OllamaError('timeout');
      throw new OllamaError('network');
    }
    if (!response.ok) {
      throw new OllamaError(path === '/api/generate' && response.status === 404 ? 'missingModel' : 'http', response.status);
    }
    try {
      return await response.json();
    } catch {
      throw new OllamaError('response');
    }
  }

  async discover({ signal } = {}) {
    const { version } = await this.request('/api/version', { signal }) || {};
    if (typeof version !== 'string' || !version.trim()) throw new OllamaError('response');
    const { models } = await this.request('/api/tags', { signal }) || {};
    if (!Array.isArray(models)) throw new OllamaError('response');
    const list = models
      .filter(model => typeof model?.name === 'string' && model.name.trim())
      .map(model => ({ name: model.name, size: model.size, cloud: isCloudModel(model) }));
    return { version, models: list.sort((a, b) => Number(a.cloud) - Number(b.cloud) || a.name.localeCompare(b.name)) };
  }

  async generate(model, prompt, { options, signal, format } = {}) {
    if (!model || (this.localOnly && isCloudModel({ name: model }))) throw new OllamaError('missingModel');
    if (this.localOnly) {
      const inventory = await this.discover({ signal });
      if (!inventory.models.some(entry => matchesOllamaModel(entry.name, model) && !entry.cloud)) {
        throw new OllamaError('missingModel');
      }
    }
    const result = await this.request('/api/generate', {
      body: { model, prompt, stream: false, ...(options && { options }), ...(format && { format }) },
      timeout: 90000,
      signal,
    });
    if (typeof result?.response !== 'string' || !result.response.trim()) throw new OllamaError('emptyResponse');
    return result;
  }

  async test(model, prompt = 'Reply with only the word OK.') {
    return this.generate(model, prompt, { options: { num_predict: 12, temperature: 0 } });
  }
}

export function ollamaDiagnostic(error, origin = globalThis.location?.origin) {
  switch (error?.code) {
    case 'permission': return 'Local network access is denied. Review this site’s permission and retry.';
    case 'timeout': return 'Ollama did not reply before the timeout. Check its address and retry.';
    case 'http': return `Ollama returned HTTP ${error.status}. Check the server and its allowed origins.`;
    case 'response': return 'The server response did not match Ollama’s API.';
    case 'host': return 'Enter a valid Ollama HTTP or HTTPS address.';
    case 'missingModel': return 'The selected model is unavailable. Refresh installed models.';
    case 'emptyResponse': return 'Ollama responded without text. Try the test again.';
    default: return `Browser request failed. Check Ollama and local-network permission. Allow the exact origin ${origin} in OLLAMA_ORIGINS if needed.`;
  }
}
