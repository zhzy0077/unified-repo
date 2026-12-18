// EdgeOne 1.7.10 collapses both endpoint failures into "Invalid token".
// Only log status codes and the EdgeOne request identifier from API responses.
const endpoints = new Set(['https://pages-api.cloud.tencent.com/v1', 'https://pages-api.edgeone.ai/v1']);
const { setTimeout: sleep } = require('node:timers/promises');
const retryDelays = [1000, 2000, 4000, 8000];
const originalFetch = globalThis.fetch;
function isProjectLookup(options) {
  if (typeof options?.body !== 'string') return false;
  try {
    return JSON.parse(options.body)?.Action === 'DescribePagesProjects';
  } catch {
    return false;
  }
}

globalThis.fetch = async function (url, options) {
  if (!endpoints.has(url)) return originalFetch(url, options);
  const lookup = isProjectLookup(options);
  const label = lookup ? 'EdgeOne lookup' : 'EdgeOne API';
  let response;
  try {
    // Only replay the CLI's read-only lookup. Never retry a deployment or upload.
    for (let attempt = 0; ; attempt++) {
      response = await originalFetch(url, options);
      const uuid = response.headers.get('EO-LOG-UUID') || 'missing';
      const retry = lookup && response.status === 522 && attempt < retryDelays.length;
      const data = lookup && !retry ? await response.clone().json().catch(() => null) : null;
      console.error(label, url, 'HTTP', response.status, 'EO-LOG-UUID', uuid,
        ...(Number.isInteger(data?.Code) ? ['API', data.Code] : []));
      if (!retry) return response;
      await response.body?.cancel().catch(() => {});
      const delay = retryDelays[attempt];
      console.error('EdgeOne retry', attempt + 1, 'in', delay, 'ms');
      await sleep(delay, undefined, { signal: options.signal });
    }
  } catch (error) {
    const code = error.cause?.code;
    console.error(label, url, /^[A-Z_0-9]{1,60}$/.test(code) ? code : 'fetch failed');
    throw error;
  }
};
