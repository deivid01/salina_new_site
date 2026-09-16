import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectDiagnostics, sanitizedJournal } from '../../scripts/diagnostics';
import { observeRequest, logError } from '../../lib/server/errors';
import { GET as health } from '../../app/api/health/route';
import pg from 'pg';

const privateData = 'private-password candidate@example.invalid 16988887777';

test('diagnóstico filtra mensagens, stacks, campos extras e logs antigos sem copiar dados privados', () => {
  const input =
    [
      {
        level: 'error',
        event: 'careers.send',
        errorCode: 'SMTP_AUTH_FAILED',
        message: privateData,
        stack: privateData,
        password: privateData,
      },
      {
        timestamp: '2026-09-15T10:00:00.000Z',
        operation: 'careers.send',
        code: 'SMTP_NOT_CONFIGURED',
        message: privateData,
        stack: privateData,
      },
      {
        level: 'error',
        event: 'database.pool',
        errorCode: privateData,
        requestId: privateData,
        route: `/api/${privateData}`,
      },
      { level: 'error', event: privateData, message: privateData },
    ]
      .map((entry) => JSON.stringify({ MESSAGE: JSON.stringify(entry) }))
      .join('\n') +
    '\n' +
    JSON.stringify({ MESSAGE: privateData });
  const all = sanitizedJournal(input);
  const mail = sanitizedJournal(input, true);
  assert.equal(all.entries.length, 3);
  assert.equal(all.omitted, 2);
  assert.equal(mail.entries.length, 2);
  assert.equal(mail.entries[1].errorCode, 'MAIL_NOT_CONFIGURED');
  assert.ok(!JSON.stringify(all).includes(privateData));
  assert.ok(!JSON.stringify(all).includes('candidate@'));
});

test('coleta Linux usa estado systemd, ambiente do processo e saúde; exibe somente booleanos SMTP', async () => {
  const result = await collectDiagnostics({
    platform: 'linux',
    systemdPresent: true,
    env: {},
    runner: (command) => ({
      ok: true,
      stdout:
        command === 'git'
          ? 'a'.repeat(40)
          : command === 'npm'
            ? '11.19.1'
            : command === 'systemctl'
              ? 'LoadState=loaded\nActiveState=active\nSubState=running\nMainPID=42\nResult=success'
              : command === 'ss'
                ? 'LISTEN 0 511 0.0.0.0:43127'
                : JSON.stringify({
                    MESSAGE: JSON.stringify({
                      event: 'careers.send',
                      level: 'error',
                      errorCode: 'SMTP_AUTH_FAILED',
                      message: privateData,
                    }),
                  }),
    }),
    readEnvironment: () =>
      `SMTP_HOST=smtp.private.invalid\0SMTP_PORT=587\0SMTP_USER=site@example.invalid\0SMTP_PASS=${privateData}\0RH_EMAIL=rh@example.invalid\0SAC_EMAIL=sac@example.invalid\0DATABASE_URL=${privateData}`,
    fetcher: async () => Response.json({ status: 'ok', password: privateData }),
  });
  assert.equal(result.systemd.state, 'active');
  assert.equal(result.port43127.listening, true);
  assert.equal(result.mail.source, 'processo_systemd');
  assert.equal(result.mail.careersConfigured, true);
  assert.equal(result.health.status, 'ok');
  assert.equal(result.commit, 'a'.repeat(40));
  const output = JSON.stringify(result);
  for (const value of [privateData, 'smtp.private.invalid', 'site@example.invalid', 'DATABASE_URL'])
    assert.ok(!output.includes(value));
});

test('diagnósticos degradam sem Linux, permissões, comandos ou conexão HTTP', async () => {
  const result = await collectDiagnostics({
    platform: 'win32',
    env: {},
    runner: () => ({ ok: false, stdout: '' }),
    fetcher: async () => {
      throw new Error(privateData);
    },
  });
  assert.equal(result.systemd.available, false);
  assert.equal(result.journal.available, false);
  assert.equal(result.health.reachable, false);
  assert.equal(result.mail.careersConfigured, false);
  assert.ok(!JSON.stringify(result).includes(privateData));
});

test('requisições concorrentes mantêm IDs distintos e logs sanitizados', async (t) => {
  const logs: Record<string, unknown>[] = [];
  for (const method of ['info', 'warn', 'error'] as const)
    t.mock.method(console, method, (line: string) => logs.push(JSON.parse(line)));
  const responses = await Promise.all(
    [0, 1].map((index) =>
      observeRequest(
        new Request(`http://localhost/api/sac?secret=${privateData}`, {
          headers: { 'X-Request-Id': privateData },
        }),
        '/api/sac',
        'sac',
        async () => {
          await new Promise((resolve) => setTimeout(resolve, index ? 1 : 10));
          logError('sac.send', Object.assign(new Error(privateData), { code: privateData }));
          return Response.json({ ok: true });
        },
      ),
    ),
  );
  const ids = responses.map((response) => response.headers.get('X-Request-Id'));
  assert.notEqual(ids[0], ids[1]);
  for (const id of ids)
    assert.deepEqual(
      logs.filter((entry) => entry.requestId === id).map((entry) => entry.event),
      ['sac.started', 'sac.send', 'sac.completed'],
    );
  assert.ok(!JSON.stringify(logs).includes(privateData));
});

test('readiness diferencia falha de banco e armazenamento sem detalhes públicos', async (t) => {
  const logs: Record<string, unknown>[] = [];
  for (const method of ['info', 'warn', 'error'] as const)
    t.mock.method(console, method, (line: string) => logs.push(JSON.parse(line)));
  const previousDb = process.env.POSTGRES_DB;
  const previousDir = process.env.UPLOAD_DIR;
  process.env.POSTGRES_DB = 'salina_unit_test';
  process.env.UPLOAD_DIR = `${process.cwd()}/tmp/nonexistent-readiness-unit-test`;
  t.after(() => {
    if (previousDb === undefined) delete process.env.POSTGRES_DB;
    else process.env.POSTGRES_DB = previousDb;
    if (previousDir === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = previousDir;
  });
  let databaseFails = true;
  t.mock.method(pg.Pool.prototype, 'query', async () => {
    if (databaseFails) throw Object.assign(new Error(privateData), { code: 'ECONNREFUSED' });
    return { rows: [] };
  });
  for (const event of ['health.database', 'health.storage']) {
    const response = await health(new Request('http://localhost/api/health?ready=1'));
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { status: 'unavailable' });
    assert.ok(
      logs.some(
        (entry) =>
          entry.event === event && entry.requestId === response.headers.get('X-Request-Id'),
      ),
    );
    databaseFails = false;
  }
  assert.ok(!JSON.stringify(logs).includes(privateData));
});
