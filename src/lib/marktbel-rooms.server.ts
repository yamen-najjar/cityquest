import 'server-only';
import { randomBytes } from 'node:crypto';
import { correctBell } from '@/content/marktbel.server';
import { turn, type Role, type View } from './marktbel-duo';

type Room = { map: string; evidence?: string; invite: string; expires: number; step: number };
const ttl = 45 * 60_000;
const token = () => randomBytes(24).toString('base64url');

// One process only. No account IDs, locations, names, chat or answer history.
export function makeRooms() {
  const members = new Map<string, Room>();
  const invites = new Map<string, Room>();
  function remove(room: Room) {
    members.delete(room.map);
    if (room.evidence) members.delete(room.evidence);
    else invites.delete(room.invite);
  }
  function view(room: Room, role: Role): View {
    return { role, expires: room.expires, step: room.step, paired: !!room.evidence,
      ...(!room.evidence && role === 'map' ? { invite: room.invite } : {}) };
  }
  return (data: Record<string, unknown>, now = Date.now()): View | 'closed' | null => {
    for (const room of members.values()) if (room.expires <= now) remove(room);
    if (data.action === 'create') {
      if (members.size >= 512) return null;
      const room: Room = { map: token(), invite: randomBytes(8).toString('hex'), expires: now + ttl, step: 0 };
      members.set(room.map, room);
      invites.set(room.invite, room);
      return { ...view(room, 'map'), token: room.map };
    }
    if (data.action === 'join' && typeof data.invite === 'string') {
      const room = invites.get(data.invite.replace(/\s/g, '').toLowerCase());
      if (!room || room.evidence) return null;
      invites.delete(room.invite);
      room.evidence = token();
      members.set(room.evidence, room);
      return { ...view(room, 'evidence'), token: room.evidence };
    }
    if (typeof data.token !== 'string') return null;
    const room = members.get(data.token);
    if (!room) return null;
    const role = room.map === data.token ? 'map' : 'evidence';
    if (data.action === 'close') {
      remove(room);
      return 'closed';
    }
    if (data.action === 'read') return view(room, role);
    if (data.action !== 'answer' || typeof data.guess !== 'string' || data.guess.length > 200) return null;
    // Synchronous compare-and-advance: a retry or stale tab cannot solve a later puzzle.
    if (!room.evidence || data.step !== room.step || room.step >= 3 || role !== turn(room.step)) return view(room, role);
    if (!correctBell(room.step, data.guess)) return { ...view(room, role), wrong: true };
    room.step++;
    return view(room, role);
  };
}
