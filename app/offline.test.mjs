import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('offline worker caches its static shell and keeps account responses out of the cache', async () => {
  const code = readFileSync(new URL('../public/eurocareer-worker.js', import.meta.url), 'utf8');
  const listeners = new Map();
  const added = [];
  const offline = new Response('offline shell');
  let online = true;
  const cache = {
    async addAll(assets) { added.push(...assets); },
    async match(request) { return request === '/offline.html' ? offline : undefined; },
  };
  runInNewContext(code, {
    URL, Response,
    self: {
      location: { origin: 'https://example.test' },
      addEventListener: (name, fn) => listeners.set(name, fn),
    },
    caches: { open: async () => cache },
    fetch: async () => {
      if (!online) throw new Error('offline');
      return new Response('account content');
    },
  });
  let installation;
  listeners.get('install')({ waitUntil: (promise) => { installation = promise; } });
  await installation;
  assert.deepEqual(added, ['/offline.html', '/offline.js', '/offline.css']);

  function request(path, method, mode) {
    let response;
    listeners.get('fetch')({
      request: { url: new URL(path, 'https://example.test').href, method, mode },
      respondWith: (promise) => { response = promise; },
    });
    return response;
  }
  assert.equal(await (await request('/account', 'GET', 'navigate')).text(), 'account content');
  online = false;
  assert.equal(await request('/account', 'GET', 'navigate'), offline);
  assert.equal(request('/api/local-gmail', 'GET', 'navigate'), undefined);
  assert.equal(request('/auth/callback', 'GET', 'navigate'), undefined);
  assert.equal(request('/application-tracker', 'POST', 'cors'), undefined);
  assert.equal(request('https://external.test/', 'GET', 'navigate'), undefined);
});

test('the offline copy of account applications keeps only display fields', async () => {
  const { offlineCopy } = await import('./offline-cache.ts');
  const copy = JSON.parse(offlineCopy([
    { role: 'Engineer', employer: 'Acme', status: 'Applied', followUpDate: '2026-12-20', interviewNotes: 'private', listingUrl: 'https://x.test' },
  ], '2026-12-11T06:00:00.000Z'));
  assert.deepEqual(copy, { savedAt: '2026-12-11T06:00:00.000Z', applications: [{ role: 'Engineer', employer: 'Acme', status: 'Applied', followUpDate: '2026-12-20' }] });
});
