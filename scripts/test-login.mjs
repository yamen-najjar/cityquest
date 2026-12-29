// Disposable local Auth + Mailpit instance. Never start, read or reset the developer's project.
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

if (readdirSync('.').some(name => name.startsWith('.env') && name !== '.env.example')) {
  throw Error('Run in a separate clean checkout without .env files. Leave your existing settings alone.');
}
const { HOME, PATH, TMPDIR } = process.env;
const env = { HOME, PATH, TMPDIR, NEXT_TELEMETRY_DISABLED: '1' };
function run(command, args) {
  const result = spawnSync(command, args, { env, encoding: 'utf8' });
  // Never print CLI startup/status output: it includes local service keys.
  if (result.status !== 0) throw Error(command + ' ' + args[0] + ' failed. Check local Docker, installed CLI versions and free ports.');
  return result.stdout.trim();
}
if (!run('docker', ['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}']).startsWith('unix://')) {
  throw Error('This test requires a local Docker socket.');
}

const id = 'cq-login-' + randomUUID().slice(0, 12);
const work = mkdtempSync(join(process.cwd(), '.next-login-'));
const config = join(work, 'supabase', 'config.toml');
const expires = 20;
let network = false;
let started = false;
try {
  cpSync('supabase/migrations', join(work, 'supabase', 'migrations'), { recursive: true });
  cpSync('supabase/templates', join(work, 'supabase', 'templates'), { recursive: true });
  const source = readFileSync('supabase/config.toml', 'utf8');
  if (!source.includes('project_id = "cityquest"') || !source.includes('otp_expiry = 3600') || /^\[auth\.email\.smtp\]/m.test(source)) {
    throw Error('Check the local test config. Use Mailpit only.');
  }
  writeFileSync(config, source
    .replace('project_id = "cityquest"', 'project_id = "' + id + '"')
    .replace(/5432(\d)/g, '5562$1')
    .replace('email_sent = 2\n', 'email_sent = 30\n')
    .replace('otp_expiry = 3600', 'otp_expiry = ' + expires));
  console.log('Starting isolated Supabase + Mailpit:', id);
  run('docker', ['network', 'create', '--opt', 'com.docker.network.bridge.host_binding_ipv4=127.0.0.1', id]);
  network = true;
  started = true;
  run('supabase', ['start', '--workdir', work, '--network-id', id, '-x',
    'studio,realtime,storage-api,imgproxy,edge-runtime,logflare,vector,supavisor,postgres-meta']);
  const { API_URL, ANON_KEY, MAILPIT_URL } = JSON.parse(run('supabase', ['status', '--workdir', work, '-o', 'json']));
  if (API_URL !== 'http://127.0.0.1:55621' || MAILPIT_URL !== 'http://127.0.0.1:55624' || !ANON_KEY) {
    throw Error('Unexpected local endpoints. No email requested.');
  }
  const tests = spawnSync(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', '-c', 'playwright.login.config.ts'], {
    env: {
      ...env, NEXT_DIST_DIR: '.next-e2e', NEXT_PUBLIC_SITE_URL: 'http://127.0.0.1:3100',
      NEXT_PUBLIC_SUPABASE_URL: API_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON_KEY,
      CQ_LOGIN_EXPIRY: String(expires),
    },
    encoding: 'utf8',
  });
  // Never copy a one-time URL into reports or the terminal, even on failure.
  for (const line of (tests.stdout + '\n' + tests.stderr).split('\n')) {
    if (!/https?:|token=|code=|verification_url|apikey/i.test(line) && line.trim()) console.log(line);
  }
  process.exitCode = tests.status ?? 1;
} finally {
  if (started) run('supabase', ['stop', '--workdir', work, '--project-id', id, '--no-backup']);
  if (network) run('docker', ['network', 'rm', id]);
  rmSync(work, { recursive: true });
}
