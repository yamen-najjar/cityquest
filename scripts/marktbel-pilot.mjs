// Local demo, no account configuration. Use the existing isolated browser-test output.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

if (readdirSync('.').some(name => name.startsWith('.env') && name !== '.env.example')) {
  throw Error('Gebruik een aparte, schone kopie zonder .env-bestanden. Laat bestaande instellingen staan.');
}
const origin = 'http://127.0.0.1:3191';
function next(...args) {
  const result = spawnSync(process.execPath, ['node_modules/next/dist/bin/next', ...args], {
    stdio: 'inherit',
    env: {
      PATH: process.env.PATH, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1',
      NEXT_DIST_DIR: '.next-e2e', NEXT_PUBLIC_SITE_URL: origin,
    },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
next('build');
console.log('\nNa “Ready”: open ' + origin + '/nl in een leeg testprofiel. Stop met Ctrl+C.\n');
next('start', '--hostname', '127.0.0.1', '--port', '3191');
