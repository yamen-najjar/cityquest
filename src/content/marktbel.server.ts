import 'server-only';
import { bellVersion } from '@/lib/marktbel-solo';
import { hashValue, type AnswerPack } from '@/lib/engine/answer-pack';
import { normalizeAnswer } from '@/lib/engine/normalize';

const keys = ['kist', '5235', 'bread'];
export const correctBell = (step: number, guess: string) => keys[step] === normalizeAnswer(guess);

export async function bellPack(): Promise<AnswerPack> {
  const salt = crypto.randomUUID();
  const keysHashed = await Promise.all(keys.map(async (value, i) => [String(i), [await hashValue(salt, String(i), value)]]));
  return { version: bellVersion, salt, paid: false, keys: Object.fromEntries(keysHashed) };
}
