const assert = require('node:assert/strict');
const { test } = require('node:test');
const timers = require('node:timers/promises');

const endpoint = 'https://pages-api.cloud.tencent.com/v1';
const lookup = { method: 'POST', body: JSON.stringify({ Action: 'DescribePagesProjects' }) };

function setup(t, statuses) {
  const delays = [];
  t.mock.method(timers, 'setTimeout', async ms => { delays.push(ms); });
  const original = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push([url, options]);
    assert.ok(statuses.length, 'unexpected extra request');
    return new Response('{"Code":0}', { status: statuses.shift() });
  };
  require('./edgeone-diagnostics.cjs');
  t.after(() => {
    globalThis.fetch = original;
    delete require.cache[require.resolve('./edgeone-diagnostics.cjs')];
  });
  return { requests, delays };
}

test('replays the same project lookup and returns a readable response', async t => {
  const { requests, delays } = setup(t, [522, 522, 200]);
  const response = await fetch(endpoint, lookup);
  assert.deepEqual(await response.json(), { Code: 0 });
  assert.deepEqual(requests, Array(3).fill([endpoint, lookup]));
  assert.deepEqual(delays, [1000, 2000]);
});

test('returns the last 522 after four retries', async t => {
  const { delays } = setup(t, Array(5).fill(522));
  assert.equal((await fetch(endpoint, lookup)).status, 522);
  assert.deepEqual(delays, [1000, 2000, 4000, 8000]);
});

test('passes through authentication failures, writes and unrelated endpoints', async t => {
  const { delays } = setup(t, [401, 522, 522]);
  assert.equal((await fetch(endpoint, lookup)).status, 401);
  assert.equal((await fetch(endpoint, { method: 'POST', body: '{"Action":"CreatePagesDeployment"}' })).status, 522);
  assert.equal((await fetch('https://example.com', lookup)).status, 522);
  assert.deepEqual(delays, []);
});
