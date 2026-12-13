import { clientKey, createLimiter } from '@/lib/rate-limit';
import { makeRooms } from '@/lib/marktbel-rooms.server';

const rooms = makeRooms();
const limit = createLimiter(240, 60_000);
const pairing = createLimiter(24, 60_000);
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: Request) {
  const key = clientKey(request.headers);
  if (!limit.hit(key).ok) return reply(null, 429);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply(null, 415);
  if (request.headers.get('sec-fetch-site') === 'cross-site') return reply(null, 403);
  if (Number(request.headers.get('content-length')) > 1024) return reply(null, 413);
  try {
    const body = await request.text();
    if (body.length > 1024) return reply(null, 413);
    const data = JSON.parse(body);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return reply(null, 400);
    if ((data.action === 'create' || data.action === 'join') && !pairing.hit(key).ok) return reply(null, 429);
    const result = rooms(data);
    return result ? reply(result) : reply(null, 404);
  } catch { return reply(null, 400); }
}
