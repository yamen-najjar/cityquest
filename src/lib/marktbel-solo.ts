export const bellVersion = 'bell-1';
export const miniKey = (version: string) => 'cityquest:mini:' + version;

export function parseMini(raw: string | null, now = Date.now()): { step: number; lastActiveAt: number } | null {
  if (!raw) return null;
  // Older saves held a digit only: still playable, but never outrank a dated adventure.
  if (/^[0-3]$/.test(raw)) return { step: Number(raw), lastActiveAt: 0 };
  try {
    const m = JSON.parse(raw);
    if (Number.isInteger(m?.step) && m.step >= 0 && m.step <= 3 &&
        Number.isSafeInteger(m.lastActiveAt) && m.lastActiveAt > 0 && m.lastActiveAt <= now) return m;
  } catch { /* damaged save */ }
  return null;
}
