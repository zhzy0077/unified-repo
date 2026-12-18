// EdgeOne 1.7.5 collapses both endpoint failures into "Invalid token".
// Only report status codes for project lookups. Never log headers or bodies.
const endpoints = new Set(['https://pages-api.cloud.tencent.com/v1', 'https://pages-api.edgeone.ai/v1']);
const originalFetch = globalThis.fetch;
globalThis.fetch = async function (url, options) {
  if (!endpoints.has(url) || typeof options?.body !== 'string' ||
      !options.body.includes('"Action":"DescribePagesProjects"')) {
    return originalFetch(url, options);
  }
  let response;
  try {
    response = await originalFetch(url, options);
  } catch (error) {
    const code = error.cause?.code;
    console.error('EdgeOne lookup', url, /^[A-Z_0-9]{1,60}$/.test(code) ? code : 'fetch failed');
    throw error;
  }
  const data = await response.clone().json().catch(() => null);
  console.error('EdgeOne lookup', url, 'HTTP', response.status, 'API', Number.isInteger(data?.Code) ? data.Code : 'missing');
  return response;
};
