import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { validHandle } from '@/lib/marktbel-duo';
import { clientKey, createLimiter } from '@/lib/rate-limit';
import { makeRooms } from '@/lib/marktbel-rooms.server';

const rooms = makeRooms();
const limit = createLimiter(240, 60_000);
const pairing = createLimiter(24, 60_000);
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

// Old cached pages still use scoped tokens in POST bodies. New pages never receive
// those tokens in JS. Distinct cookie names keep old tabs pinned to their own role.
function browserReply(request: Request, data: Record<string, unknown>) {
  const pairing = data.action === 'create' || data.action === 'join';
  const handle = pairing ? randomBytes(12).toString('hex') : data.handle;
  if (!validHandle(handle)) return reply(null, 400);
  const name = 'cq-duo-' + handle;
  const cookie = (request.headers.get('cookie') ?? '').split(';').map(c => c.trim()).find(c => c.startsWith(name + '='));
  const token = cookie?.slice(name.length + 1);
  const result = data.action === 'forget' ? 'closed' : rooms({ ...data, token });
  const url = new URL(request.url);
  const options = {
    httpOnly: true, sameSite: 'strict' as const, path: '/api/marktbel',
    secure: url.protocol === 'https:' || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
      request.headers.get('x-forwarded-proto') === 'https',
  };
  if (!result || result === 'closed') {
    const res = reply(result, result ? 200 : 404);
    if (!pairing) res.cookies.set(name, '', { ...options, maxAge: 0 });
    return res;
  }
  const { token: secret, ...view } = result;
  const res = reply({ ...view, handle });
  if (secret) res.cookies.set(name, secret, { ...options, expires: new Date(view.expires) });
  return res;
}

export async function POST(request: Request) {
  const key = clientKey(request.headers);
  if (!limit.hit(key).ok) return reply(null, 429);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply(null, 415);
  if (['cross-site', 'same-site'].includes(request.headers.get('sec-fetch-site') ?? '')) return reply(null, 403);
  if (Number(request.headers.get('content-length')) > 1024) return reply(null, 413);
  try {
    const body = await request.text();
    if (body.length > 1024) return reply(null, 413);
    const data = JSON.parse(body);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return reply(null, 400);
    if ((data.action === 'create' || data.action === 'join') && !pairing.hit(key).ok) return reply(null, 429);
    if (data.browser === true) return browserReply(request, data);
    const result = rooms(data);
    return result ? reply(result) : reply(null, 404);
  } catch { return reply(null, 400); }
}
