// EdgeOne 1.7.5 collapses both endpoint failures into "Invalid token".
// Only report status codes for project lookups. Never log headers or bodies.
const endpoints = new Set(['https://pages-api.cloud.tencent.com/v1', 'https://pages-api.edgeone.ai/v1']);
const { setTimeout: sleep } = require('node:timers/promises');
const retryDelays = [1000, 2000, 4000, 8000];
const originalFetch = globalThis.fetch;
function isProjectLookup(url, options) {
  if (!endpoints.has(url) || typeof options?.body !== 'string') return false;
  try {
    return JSON.parse(options.body)?.Action === 'DescribePagesProjects';
  } catch {
    return false;
  }
}

globalThis.fetch = async function (url, options) {
  if (!isProjectLookup(url, options)) return originalFetch(url, options);
  let response;
  try {
    // Only replay the CLI's read-only lookup. Never retry a deployment or upload.
    for (let attempt = 0; ; attempt++) {
      response = await originalFetch(url, options);
      if (response.status !== 522 || attempt >= retryDelays.length) break;
      await response.body?.cancel().catch(() => {});
      const delay = retryDelays[attempt];
      console.error('EdgeOne lookup', url, 'HTTP 522, retry', attempt + 1, 'in', delay, 'ms');
      await sleep(delay, undefined, { signal: options.signal });
    }
  } catch (error) {
    const code = error.cause?.code;
    console.error('EdgeOne lookup', url, /^[A-Z_0-9]{1,60}$/.test(code) ? code : 'fetch failed');
    throw error;
  }
  const data = await response.clone().json().catch(() => null);
  console.error('EdgeOne lookup', url, 'HTTP', response.status, 'API', Number.isInteger(data?.Code) ? data.Code : 'missing');
  return response;
};
