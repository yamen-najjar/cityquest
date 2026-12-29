import { expect, test } from 'vitest';
import { newProgress } from '@/lib/engine/progress';
import { unfinished } from '@/lib/engine/resume';
import { progressKey } from '@/lib/engine/storage';
import { bellVersion, miniKey } from '@/lib/marktbel-solo';

const catalogue = [
  { slug: 'marktbel', title: 'Bell', chapters: [] },
  { slug: 'case', title: 'Case', chapters: ['one', 'two'] },
];
const start = newProgress('case', { name: 'Private', players: 2 }, 100);
const candidates = (save: unknown, mini: string | null) => unfinished(catalogue, key => {
  if (key === miniKey(bellVersion)) return mini;
  if (key === progressKey('case')) return JSON.stringify(save);
  throw new Error('Unexpected storage key');
}, 200);

test('newest unfinished case first; no names, notes, mode or step in home summaries', () => {
  const recent = JSON.stringify({ step: 0, lastActiveAt: 150 });
  expect(candidates({ ...start, notes: 'My personal notes' }, recent)).toEqual([
    { slug: 'marktbel', title: 'Bell', time: 150 },
    { slug: 'case', title: 'Case', time: 100 },
  ]);
  expect(candidates({ ...start, lastActiveAt: 180 }, recent)[0]?.slug).toBe('case');
  expect(candidates(start, '1').map(c => c.slug)).toEqual(['case', 'marktbel']);
  expect(candidates({ ...start, chapter: 2, solved: ['one', 'two'] }, '3')[0]?.slug).toBe('case');
  expect(candidates({ ...start, stage: 'solved', solved: ['one'] }, null)[0]?.slug).toBe('case');
});

test('reject finished, lost, future, malformed, mismatched and unreachable saves', () => {
  for (const invalid of [{ decision: 'lost' }, { finishedAt: 150 }, { decision: 'won' }, { lastActiveAt: 201 },
    { lastActiveAt: '100' }, { startedAt: 150 }, { stage: 'solved' }, { adventure: 'other' },
    { chapter: 1, solved: ['two'] }, { chapter: 99 }, { version: 1 }, { team: null }]) {
    expect(candidates({ ...start, ...invalid }, '3')).toEqual([]);
  }
  for (const invalid of ['{', '4', '01', '-1', '{"step":2}', '{"step":0,"lastActiveAt":201}', '{"step":3,"lastActiveAt":150}']) {
    expect(candidates(null, invalid)).toEqual([]);
  }
  expect(unfinished(catalogue, () => { throw Error('Storage refused'); })).toEqual([]);
  expect(unfinished(catalogue, key => key === miniKey(bellVersion) ? '0' : '{')[0]?.slug).toBe('marktbel');
});
