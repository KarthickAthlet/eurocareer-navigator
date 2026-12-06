import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';

const origin = process.argv[2];
assert.ok(origin, 'Pass the hosted EuroCareer URL.');
const expected = process.argv[3] ?? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
assert.match(expected, /^[a-f0-9]{40}$/i, 'Pass the full expected Git SHA.');

const marker = await fetch(new URL('/version.txt', origin), { cache: 'no-store', signal: AbortSignal.timeout(15000) });
assert.equal(marker.status, 200, 'The host must serve /version.txt.');
assert.equal((await marker.text()).trim(), expected, 'The hosted build does not match the expected commit.');

const auth = spawnSync(process.execPath, [fileURLToPath(new URL('./smoke-auth.mjs', import.meta.url)), origin, 'configured'], { stdio: 'inherit' });
if (auth.error) throw auth.error;
assert.equal(auth.status, 0, 'The hosted authentication smoke check failed.');
console.log('Hosted commit and signed-out routes verified. A signed-in tracker check is still required.');
