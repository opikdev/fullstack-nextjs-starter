import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { isPortFree, type LocalPostgres, startPostgres } from './postgres.ts';

const defaultPort = 3000;
const readyTimeoutMs = 120_000;

const shellPort = process.env.PORT;
if (existsSync('.env')) process.loadEnvFile('.env');

let postgres: LocalPostgres | undefined;
let stopping = false;
const children = new Set<ReturnType<typeof spawn>>();

function start(args: string[], env: NodeJS.ProcessEnv) {
  const child = spawn(process.execPath, args, { stdio: 'inherit', env });
  children.add(child);
  return new Promise<number>((done) => {
    child.once('exit', (code) => {
      children.delete(child);
      done(code ?? 1);
    });
  });
}

async function runOnce(script: string, env: NodeJS.ProcessEnv) {
  const code = await start([script], env);
  if (code !== 0 && !stopping) throw new Error(`${script} failed`);
}

// Kept between runs, so restarting doesn't sign everyone out.
async function localSecret(): Promise<string> {
  const file = '.data/auth-secret';
  const saved = await readFile(file, 'utf8').catch(() => undefined);
  if (saved) return saved;
  const secret = randomBytes(32).toString('hex');
  await mkdir('.data', { recursive: true });
  await writeFile(file, secret, { mode: 0o600 });
  return secret;
}

async function announce(url: string, demo: boolean) {
  const deadline = Date.now() + readyTimeoutMs;
  while (!stopping && Date.now() < deadline) {
    const response = await fetch(`${url}/readyz`).catch(() => undefined);
    if (response?.ok) {
      const account = demo ? '\nSign in as demo@example.com with demo-password-123' : '';
      console.log(`\nApp ready on ${url}${account}\nRead sent emails on ${url}/dev/emails\n`);
      return;
    }
    await new Promise((done) => setTimeout(done, 300));
  }
}

// A port set in the shell is a request, so a taken one is an error. Otherwise try the next one.
async function choosePort(): Promise<number> {
  let port = Number(shellPort || process.env.PORT || defaultPort);
  while (!(await isPortFree(port))) {
    if (shellPort) throw new Error(`Port ${port} is taken. Set PORT to a free one.`);
    port += 1;
  }
  return port;
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
  process.on(signal, () => {
    stopping = true;
    for (const child of children) child.kill('SIGTERM');
  });
}

async function main(): Promise<number> {
  const env: NodeJS.ProcessEnv = { ...process.env };
  env.AUTH_SECRET ||= await localSecret();
  if (!env.DATABASE_URL) {
    console.log('Starting local Postgres in .data/postgres');
    postgres = await startPostgres('.data/postgres');
    env.DATABASE_URL = postgres.appUrl;
    env.MIGRATION_DATABASE_URL = postgres.ownerUrl;
    if (!stopping) await runOnce('src/db/migrate.ts', env);
    if (!stopping) await runOnce('src/db/seed.ts', env);
  }
  if (stopping) return 0;

  const port = await choosePort();
  const url = `http://localhost:${port}`;
  env.APP_URL ||= url;
  void announce(url, postgres !== undefined);
  const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
  const code = await start([next, 'dev', '--port', String(port)], env);
  return stopping ? 0 : code;
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  if (error instanceof Error && error.cause) console.error(error.cause);
  process.exitCode = 1;
} finally {
  stopping = true;
  await postgres?.stop();
}
