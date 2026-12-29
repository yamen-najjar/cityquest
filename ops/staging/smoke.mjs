// Local: verify the exact active build. Edge: no credentials, no followed redirects.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const [test, expected] = process.argv.slice(2);
const release = JSON.parse(readFileSync('.next/cityquest-stage.json', 'utf8'));
assert.match(expected ?? '', /^[a-f0-9]{40}$/, 'Supply expected 40-character revision');
assert.equal(release.revision, expected, 'Unexpected release directory');
assert.equal(new URL(release.url).protocol, 'https:');
assert.equal(new URL(release.url).origin, release.url);
assert.ok(['local', 'edge'].includes(test), 'Use local or edge');
const origin = test === 'local' ? 'http://127.0.0.1:3180' : release.url;
const request = (path, init = {}) => fetch(origin + path, { ...init, redirect: 'manual', signal: AbortSignal.timeout(10000) });

if (test === 'edge') {
  for (const path of ['/', '/nl', '/nl/play/marktbel', '/nl/play/het-duivelshuis', '/admin',
    '/api/game/het-duivelshuis/pack', '/api/marktbel', '/sw.js', '/manifest.webmanifest',
    '/_next/static/test.js', '/photos/arnhem-korenmarkt.jpg', '/robots.txt', '/sitemap.xml']) {
    const res = await request(path, path === '/api/marktbel' ? { method: 'POST' } : {});
    assert.equal(res.status, 401, 'Expected authentication challenge for ' + path);
    assert.match(res.headers.get('www-authenticate') ?? '', /^Basic\b/i);
    await res.body?.cancel();
  }
} else {
  for (const path of ['/nl', '/nl/play/marktbel', '/nl/play/het-duivelshuis', '/sw.js']) {
    const res = await request(path);
    assert.equal(res.status, 200, path);
    assert.equal(res.headers.get('x-cityquest-release'), expected);
    assert.equal(res.headers.get('x-cityquest-mode'), release.mode);
    assert.match(res.headers.get('x-robots-tag') ?? '', /noindex/);
    const text = await res.text();
    if (path === '/nl') {
      assert.ok(text.includes('rel="canonical" href="' + release.url + '/nl"'), 'Wrong canonical origin');
      assert.ok(text.includes('/nl/play/marktbel'), 'Missing entry point');
    }
  }
  const api = (body) => request('/api/marktbel', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  const created = await api({ action: 'create' });
  assert.equal(created.status, 200);
  const { token } = await created.json();
  assert.ok(token);
  assert.equal(await (await api({ action: 'close', token })).json(), 'closed');
}
console.log(test, release.mode, expected, 'OK');
