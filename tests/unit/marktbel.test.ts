import { expect, test } from 'vitest';
import { makeRooms } from '@/lib/marktbel-rooms.server';
import { POST } from '@/app/api/marktbel/route';

test('a duo has two scoped roles, a single-use invitation and monotone server progress', () => {
  const request = makeRooms();
  const host = request({ action: 'create' }, 100);
  if (!host || host === 'closed') throw Error();
  const read = { action: 'read', token: host.token };
  expect(request({ action: 'read', token: host.invite }, 101)).toBeNull();
  const first = { action: 'answer', token: host.token, step: 0, guess: 'kist' };
  expect(request(first, 102)).toMatchObject({ step: 0 });
  const join = { action: 'join', invite: host.invite };
  const partner = request(join, 103);
  if (!partner || partner === 'closed') throw Error();
  expect(partner.token).not.toEqual(host.token);
  expect(partner.invite).toBeUndefined();
  expect(request(join, 104)).toBeNull();
  expect(request({ ...first, token: partner.token }, 105)).toMatchObject({ step: 0 });
  expect(request(first, 106)).toMatchObject({ step: 1 });
  expect(request(first, 107)).toMatchObject({ step: 1 });
  expect(request(read, 108)).toEqual({ expires: 100 + 45 * 60_000, role: 'map', step: 1, paired: true });
  expect(request({ ...read, token: partner.token }, 109)).toEqual({ expires: 100 + 45 * 60_000, role: 'evidence', step: 1, paired: true });
  expect(request(read, 100 + 45 * 60_000)).toBeNull();
});

test('server issues no-store responses; rejects foreign origins flagged by the browser and oversized inputs', async () => {
  const post = (body: string, site: string) => POST(new Request('http://localhost/api/marktbel', {
    method: 'POST', headers: { 'content-type': 'application/json', 'sec-fetch-site': site }, body,
  }));
  const body = JSON.stringify({ action: 'create' });
  expect((await post(body, 'cross-site')).status).toBe(403);
  expect((await post('a'.repeat(1025), 'same-origin')).status).toBe(413);
  expect((await post(body, 'same-origin')).headers.get('cache-control')).toBe('no-store');
});

test('browser recovery requires the matching HTTP-only credential; reads never renew it', async () => {
  const post = (body: object, cookie = '') => POST(new Request('https://example.test/api/marktbel', {
    method: 'POST', headers: { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin', cookie },
    body: JSON.stringify({ ...body, browser: true }),
  }));
  const created = await post({ action: 'create' });
  const host = await created.json();
  expect(host.token).toBeUndefined();
  const header = created.headers.get('set-cookie')!;
  expect(header).toMatch(/HttpOnly/i);
  expect(header).toMatch(/Path=\/api\/marktbel;/i);
  expect(header).toMatch(/SameSite=strict/i);
  expect(header).toMatch(/Secure/i);
  expect(header).toContain(new Date(host.expires).toUTCString());
  const cookie = header.split(';')[0]!;
  const read = { action: 'read', handle: host.handle };
  expect((await post(read)).status).toBe(404);
  const partner = await post({ action: 'join', invite: host.invite });
  const other = await partner.json();
  expect(other.expires).toBe(host.expires);
  expect(other.handle).not.toBe(host.handle);
  expect((await post(read, partner.headers.get('set-cookie')!.split(';')[0])).status).toBe(404);
  const reread = await post(read, cookie);
  expect(await reread.json()).toEqual({ handle: host.handle, role: 'map', expires: host.expires, step: 0, paired: true });
  expect(reread.headers.has('set-cookie')).toBe(false);
  const ended = await post({ ...read, action: 'close' }, cookie);
  expect(ended.headers.get('set-cookie')).toMatch(/Max-Age=0/);
  expect((await post(read, cookie)).status).toBe(404);
});
