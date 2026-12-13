// Run only in a fresh release directory. Never load the operator's production environment.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const [command, url, revision, mode = 'private'] = process.argv.slice(2);
const stamp = '.next/cityquest-stage.json';
const next = 'node_modules/next/dist/bin/next';
if (!existsSync('next.config.mjs') || !existsSync(next)) throw Error('Run from the installed release root.');
if (readdirSync('.').some((name) => name.startsWith('.env') && name !== '.env.example')) {
  throw Error('No environment files allowed in staging.');
}
if (!['build', 'start'].includes(command)) throw Error('Use build <https-origin> <full-git-sha> [offline-demo] or start.');
const build = command === 'build';
if (build && existsSync('.next')) throw Error('Use a new empty release, not an existing build.');
const release = build ? { url, revision, mode } : JSON.parse(readFileSync(stamp, 'utf8'));
if (!/^https:\/\/[a-z0-9.-]+$/.test(release.url) || new URL(release.url).origin !== release.url ||
    !/^[a-f0-9]{40}$/.test(release.revision) || !['private', 'offline-demo'].includes(release.mode)) {
  throw Error('Expected an HTTPS origin without path, a full commit and a valid staging mode.');
}
const args = build ? ['build'] : ['start', '--hostname', '127.0.0.1', '--port', '3180'];
const child = spawnSync(process.execPath, [next, ...args], {
  stdio: 'inherit',
  env: {
    PATH: '/usr/local/bin:/usr/bin:/bin', NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1',
    NEXT_PUBLIC_SITE_URL: release.url, NEXT_PUBLIC_CQ_STAGE: release.mode, CQ_STAGE_REVISION: release.revision,
  },
});
if (child.error) throw child.error;
if (child.status !== 0) process.exit(child.status ?? 1);
if (build) {
  mkdirSync('.next/cache', { recursive: true });
  writeFileSync(stamp, JSON.stringify(release) + '\n', { flag: 'wx' });
}
