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
  expect(request(read, 108)).toEqual({ role: 'map', step: 1, paired: true });
  expect(request({ ...read, token: partner.token }, 109)).toEqual({ role: 'evidence', step: 1, paired: true });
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
