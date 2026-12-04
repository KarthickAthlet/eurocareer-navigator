import assert from 'node:assert/strict';

const origin = new URL(process.argv[2] ?? 'http://localhost:3001').origin;
const mode = process.argv[3] ?? 'configured';
assert.ok(['configured', 'unconfigured'].includes(mode), 'Use configured or unconfigured mode');

const request = (path) => fetch(new URL(path, origin), { redirect: 'manual', signal: AbortSignal.timeout(10000) });

function redirectsTo(response, expected) {
  assert.ok([302, 303, 307, 308].includes(response.status), `Expected redirect, got ${response.status}`);
  const location = response.headers.get('location');
  assert.ok(location, 'Redirect has no Location header');
  assert.equal(new URL(location, origin).href, new URL(expected, origin).href);
}

assert.equal((await request('/')).status, 200, 'Public homepage should load');
redirectsTo(await request('/account'), '/sign-in');
const signIn = await request('/sign-in');
assert.equal(signIn.status, 200);
const content = await signIn.text();

const callback = await request('/auth/callback');
if (mode === 'configured') {
  assert.match(content, /Continue with GitHub/);
  redirectsTo(callback, '/sign-in?error=1');
} else {
  assert.match(content, /Sign-in is unavailable in this environment/);
  assert.equal(callback.status, 503);
}
console.log(`Auth smoke check passed in ${mode} mode.`);
