import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import nodemailer from 'nodemailer';
import { collectDiagnostics } from '../../scripts/diagnostics';
import { logEvent } from '../../lib/server/logging';
import { getPool } from '../../lib/server/db';
import { getUploadDir, storagePath, storeFile, validatePdf } from '../../lib/server/storage';
import { createMailTransport, verifyMailConnection } from '../../lib/server/mailer';

const require = createRequire(import.meta.url);

function environment(t: TestContext, values: Record<string, string>) {
  const previous = { ...process.env };
  Object.assign(process.env, values);
  t.after(() => {
    process.env = previous;
  });
}

test('cPanel usa HTTPS, JSONL sanitizado e SMTP sem executar comandos systemd', async () => {
  const requests: string[] = [];
  const commands: string[] = [];
  const privateValue = 'private-password-person@example.invalid';
  const result = await collectDiagnostics({
    platform: 'linux',
    systemdPresent: false,
    mailOnly: true,
    env: {
      APP_ORIGIN: 'https://homolog.example.invalid',
      LOG_FILE: '/private/log.jsonl',
      SMTP_PASS: privateValue,
    },
    runner: (command) => {
      commands.push(command);
      return { ok: false, stdout: '' };
    },
    fetcher: async (url) => {
      requests.push(String(url));
      return Response.json({ status: 'ok' });
    },
    readLog: () =>
      JSON.stringify({
        level: 'error',
        event: 'sac.send',
        errorCode: 'SMTP_AUTH_FAILED',
        password: privateValue,
      }),
    verifyMail: async (env) => {
      assert.equal(env?.SMTP_PASS, privateValue);
      return { ok: true };
    },
  });
  assert.equal(result.mode, 'cpanel/non-systemd');
  assert.deepEqual(requests, [
    'https://homolog.example.invalid/api/health',
    'https://homolog.example.invalid/api/health?ready=1',
  ]);
  assert.deepEqual(commands, ['git', 'npm']);
  assert.equal(result.fileLog.entries.length, 1);
  assert.equal(result.mail.connectivity?.ok, true);
  assert.equal(result.port43127.available, false);
  assert.doesNotMatch(JSON.stringify(result), /private-password|\/private\/|sudo/);
});

test('Linux com systemd mas sem serviço Salina não consulta journald nem porta local', async () => {
  const commands: string[] = [];
  const result = await collectDiagnostics({
    platform: 'linux',
    systemdPresent: true,
    env: {},
    runner: (command) => {
      commands.push(command);
      return { ok: true, stdout: 'LoadState=not-found' };
    },
    fetcher: async () => {
      throw new Error('Não deveria consultar uma origem ausente');
    },
  });
  assert.equal(result.mode, 'cpanel/non-systemd');
  assert.deepEqual(commands, ['git', 'npm', 'systemctl']);
  assert.equal(result.health.reachable, false);
});

test('comandos operacionais carregam .env.production e preservam precedência do ambiente', async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'salina-env-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await writeFile(
    path.join(directory, '.env.production'),
    'APP_ORIGIN=https://homolog.example.invalid\nSMTP_PASS="local\\$value"\n',
  );
  const env = { ...process.env };
  for (const key of ['NODE_ENV', 'APP_ORIGIN', 'SMTP_PASS', '__NEXT_PROCESSED_ENV'])
    delete env[key];
  const script = `await import(${JSON.stringify(new URL('../../scripts/env.ts', import.meta.url).href)}); if (process.env.NODE_ENV !== 'production' || process.env.APP_ORIGIN !== 'https://homolog.example.invalid' || process.env.SMTP_PASS !== 'local$value') process.exit(1)`;
  const result = spawnSync(
    process.execPath,
    ['--import', pathToFileURL(require.resolve('tsx')).href, '--input-type=module', '-e', script],
    { cwd: directory, env, encoding: 'utf8' },
  );
  assert.equal(result.status, 0, 'O ambiente de produção deve carregar sem exportar NODE_ENV.');
  const override = spawnSync(
    process.execPath,
    [
      '--import',
      pathToFileURL(require.resolve('tsx')).href,
      '--input-type=module',
      '-e',
      script.replace('https://homolog.example.invalid', 'https://override.example.invalid'),
    ],
    {
      cwd: directory,
      env: { ...env, APP_ORIGIN: 'https://override.example.invalid' },
      encoding: 'utf8',
    },
  );
  assert.equal(override.status, 0);
});

test('pg preserva prefixos cPanel e decodifica senha percent-encoded', async (t) => {
  environment(t, {
    DATABASE_URL: 'postgresql://account_user:qa%40%3A%2F%25%24@127.0.0.1:5432/account_site',
    POSTGRES_POOL_MAX: '10',
  });
  const pool = getPool();
  t.after(() => pool.end());
  const client = new pg.Client(pool.options);
  assert.equal(client.user, 'account_user');
  assert.equal(client.database, 'account_site');
  assert.equal(client.password, 'qa@:/%$');
  assert.equal(client.host, '127.0.0.1');
});

test('produção grava PDF fora do checkout e rejeita diretório descartável', async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'salina-upload-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  environment(t, { NODE_ENV: 'production', UPLOAD_DIR: directory });
  const pdf = Buffer.from('%PDF-1.7\n%%EOF');
  validatePdf(pdf);
  const key = await storeFile(pdf, 'pdf');
  assert.deepEqual(await readFile(storagePath(key)), pdf);
  assert.throws(() => storagePath('../private.pdf'));
  process.env.UPLOAD_DIR = path.join(process.cwd(), 'public');
  assert.throws(() => getUploadDir(), /fora do checkout/);
});

test('LOG_FILE persiste somente campos sanitizados e falha sem derrubar aplicação', async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'salina-log-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = path.join(directory, 'site.jsonl');
  environment(t, { LOG_FILE: file });
  t.mock.method(console, 'info', () => {});
  const errors: string[] = [];
  t.mock.method(console, 'error', (line: string) => errors.push(line));
  logEvent('info', 'health', { errorCode: 'private-secret', route: '/private/path' });
  let content = '';
  for (let i = 0; i < 100; i++) {
    content = await readFile(file, 'utf8').catch(() => '');
    if (content.endsWith('\n')) break;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  assert.equal(JSON.parse(content).event, 'health');
  assert.doesNotMatch(content, /private-secret|\/private\/path/);
  process.env.LOG_FILE = directory;
  logEvent('info', 'health');
  for (let i = 0; i < 100 && !errors.length; i++)
    await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(JSON.parse(errors[0]).event, 'logging.file.failed');
  assert.ok(!errors[0].includes(directory));
});

test('SMTP diagnóstico usa verify, TLS/STARTTLS, fecha transporte e sanitiza erros', async (t) => {
  const env = {
    SMTP_HOST: 'smtp.example.invalid',
    SMTP_PORT: '465',
    SMTP_USER: 'site@example.invalid',
    SMTP_PASS: 'private-secret',
  };
  environment(t, env);
  let mode = 'ok';
  let closed = 0;
  const options: Array<Record<string, unknown>> = [];
  t.mock.method(nodemailer, 'createTransport', (input: Record<string, unknown>) => {
    options.push(input);
    return {
      verify: async () => {
        if (mode !== 'ok') throw Object.assign(new Error('private-secret'), { code: mode });
        return true;
      },
      close: () => closed++,
    };
  });
  assert.deepEqual(await verifyMailConnection(env), { ok: true });
  mode = 'EAUTH';
  const failure = await verifyMailConnection({ ...env, SMTP_PORT: '587' });
  assert.ok(!failure.ok);
  assert.equal(failure.errorCode, 'SMTP_AUTH_FAILED');
  assert.doesNotMatch(JSON.stringify(failure), /private-secret/);
  assert.equal(options[0].secure, true);
  assert.equal(options[1].secure, false);
  assert.equal(options[1].requireTLS, true);
  assert.equal(options[1].tls, undefined);
  assert.equal(closed, 2);
  t.mock.method(console, 'error', () => {});
  assert.throws(() => createMailTransport({}));
});
