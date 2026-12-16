import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const callback = '/social-api/oauth/meta/callback';
const redirects = config.redirects.filter(({ source }) => source === callback);
assert.equal(redirects.length, 1);
assert.deepEqual(redirects[0], {
  source: callback,
  destination: 'http://localhost:60321/functions/v1/social-api/oauth/meta/callback',
  permanent: false,
});

assert(!config.rewrites.some(({ source }) => source === callback || source === '/(.*)'));
assert(config.rewrites.some(({ source, destination }) => source === '/auth/callback' && destination === '/index.html'));
console.log('Meta callback configuration OK');
