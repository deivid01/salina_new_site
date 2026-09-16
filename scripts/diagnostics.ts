import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, openSync, fstatSync, readSync, closeSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { mailConfiguration } from '../lib/server/mailConfiguration';
import { sanitizeLog } from '../lib/server/logging';
import { verifyMailConnection } from '../lib/server/mailer';

type CommandResult = { ok: boolean; stdout: string };
type Runner = (command: string, args: string[]) => CommandResult;

function run(command: string, args: string[]): CommandResult {
  try {
    return {
      ok: true,
      stdout: execFileSync(command, args, {
        encoding: 'utf8',
        timeout: 10000,
        maxBuffer: 2 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      }),
    };
  } catch {
    // Command output (including stderr) is untrusted and may include secrets.
    return { ok: false, stdout: '' };
  }
}

export function sanitizedJournal(output: string, mailOnly = false, jsonl = false) {
  const entries = [];
  let omitted = 0;
  for (const line of output.split('\n').filter(Boolean)) {
    try {
      const journal = JSON.parse(line);
      const original = jsonl ? journal : JSON.parse(journal.MESSAGE);
      const entry = sanitizeLog(
        original.event
          ? original
          : {
              timestamp: original.timestamp,
              level: 'error',
              event: original.operation,
              errorCode:
                original.code === 'SMTP_NOT_CONFIGURED' ? 'MAIL_NOT_CONFIGURED' : original.code,
            },
      );
      if (!entry) {
        omitted++;
        continue;
      }
      if (!mailOnly || /^(careers|sac|mail|smtp)\./.test(String(entry.event))) entries.push(entry);
    } catch {
      omitted++;
    }
  }
  return { entries, omitted };
}

function logTail(file: string) {
  if (!path.isAbsolute(file)) throw new Error('LOG_FILE deve ser absoluto.');
  const fd = openSync(file, 'r');
  try {
    const size = fstatSync(fd).size;
    const start = Math.max(0, size - 256 * 1024);
    const buffer = Buffer.alloc(size - start);
    const count = readSync(fd, buffer, 0, buffer.length, start);
    const lines = buffer.subarray(0, count).toString('utf8').split('\n');
    if (start) lines.shift();
    return lines.filter(Boolean).slice(-200).join('\n');
  } finally {
    closeSync(fd);
  }
}

async function health(origin: string | undefined, endpoint: string, fetcher: typeof fetch) {
  try {
    const url = new URL(origin || '');
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.pathname !== '/' ||
      url.search ||
      url.hash
    )
      throw new Error('APP_ORIGIN inválido.');
    const response = await fetcher(`${url.origin}/api/health${endpoint}`, {
      signal: AbortSignal.timeout(5000),
      redirect: 'error',
    });
    const body = await response.json();
    return {
      reachable: true,
      httpStatus: response.status,
      status: ['ok', 'unavailable'].includes(body.status) ? body.status : 'unknown',
    };
  } catch {
    return { reachable: false };
  }
}

export async function collectDiagnostics({
  mailOnly = false,
  platform = process.platform,
  runner = run,
  fetcher = fetch,
  readEnvironment = (pid: string) => readFileSync(`/proc/${pid}/environ`, 'utf8'),
  env = process.env,
  systemdPresent = existsSync('/run/systemd/system'),
  readLog = logTail,
  verifyMail = verifyMailConnection,
}: {
  mailOnly?: boolean;
  platform?: NodeJS.Platform;
  runner?: Runner;
  fetcher?: typeof fetch;
  readEnvironment?: (pid: string) => string;
  env?: Record<string, string | undefined>;
  systemdPresent?: boolean;
  readLog?: (file: string) => string;
  verifyMail?: typeof verifyMailConnection;
} = {}) {
  const projectRoot = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
  // Permit this checkout for a sudo diagnostic without changing global Git configuration.
  const commit = runner('git', [
    '-c',
    `safe.directory=${projectRoot}`,
    '-C',
    projectRoot,
    'rev-parse',
    'HEAD',
  ]);
  const npm =
    platform === 'win32'
      ? runner('cmd.exe', ['/d', '/s', '/c', 'npm --version'])
      : runner('npm', ['--version']);
  const service =
    platform === 'linux' && systemdPresent && !env.PASSENGER_APP_ENV
      ? runner('systemctl', [
          'show',
          'salina-site.service',
          '--property=LoadState,ActiveState,SubState,MainPID,Result',
        ])
      : { ok: false, stdout: '' };
  const properties = Object.fromEntries(
    service.stdout
      .split('\n')
      .filter((line) => line.includes('='))
      .map((line) => {
        const index = line.indexOf('=');
        return [line.slice(0, index), line.slice(index + 1)];
      }),
  );
  const systemd = service.ok && properties.LoadState === 'loaded';
  let environment: Record<string, string | undefined> = env;
  let environmentSource = 'ambiente_do_comando';
  if (systemd && /^[1-9]\d*$/.test(properties.MainPID || '')) {
    try {
      environment = Object.fromEntries(
        readEnvironment(properties.MainPID)
          .split('\0')
          .filter((part) => part.includes('='))
          .map((part) => {
            const index = part.indexOf('=');
            return [part.slice(0, index), part.slice(index + 1)];
          }),
      );
      environmentSource = 'processo_systemd';
    } catch {
      environmentSource = 'ambiente_do_comando_sem_acesso_ao_processo';
    }
  }
  const journal = systemd
    ? runner('journalctl', [
        '-u',
        'salina-site.service',
        '-n',
        '200',
        '--no-pager',
        '-o',
        'json',
        '--output-fields=MESSAGE',
      ])
    : { ok: false, stdout: '' };
  const listening = systemd ? runner('ss', ['-ltnH', 'sport = :43127']) : { ok: false, stdout: '' };
  let fileLog = {
    configured: Boolean(environment.LOG_FILE),
    available: false,
    ...sanitizedJournal('', mailOnly, true),
  };
  if (environment.LOG_FILE) {
    try {
      fileLog = {
        configured: true,
        available: true,
        ...sanitizedJournal(readLog(environment.LOG_FILE), mailOnly, true),
      };
    } catch {
      /* Optional file may not exist yet or may be inaccessible to this account. */
    }
  }
  const origin = environment.APP_ORIGIN || (systemd ? 'http://127.0.0.1:43127' : undefined);
  const serviceState = [
    'active',
    'inactive',
    'failed',
    'activating',
    'deactivating',
    'reloading',
  ].includes(properties.ActiveState)
    ? properties.ActiveState
    : 'unknown';
  return {
    timestamp: new Date().toISOString(),
    commit: /^[0-9a-f]{40}$/.test(commit.stdout.trim()) ? commit.stdout.trim() : 'unavailable',
    node: process.version,
    npm: /^\d+\.\d+\.\d+$/.test(npm.stdout.trim()) ? npm.stdout.trim() : 'unavailable',
    mode: systemd ? 'systemd' : 'cpanel/non-systemd',
    systemd: { available: systemd, state: serviceState },
    port43127: {
      available: listening.ok,
      listening: listening.ok ? Boolean(listening.stdout.trim()) : null,
    },
    health: await health(origin, '', fetcher),
    readiness: await health(origin, '?ready=1', fetcher),
    mail: {
      source: environmentSource,
      ...mailConfiguration(environment),
      ...(mailOnly ? { connectivity: await verifyMail(environment) } : {}),
    },
    journal: { available: journal.ok, ...sanitizedJournal(journal.stdout, mailOnly) },
    fileLog,
    guidance: systemd
      ? 'Para ler o processo e o journal com as permissões necessárias: sudo /usr/bin/npm run diagnostics (ou diagnostics:mail). Linhas não estruturadas são omitidas.'
      : 'Health usa APP_ORIGIN. Consulte LOG_FILE e os logs do Passenger no painel. Linhas não estruturadas são omitidas; SMTP verify não comprova entrega de e-mail.',
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  import('./env')
    .then(() => collectDiagnostics({ mailOnly: process.argv.includes('--mail') }))
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch(() => {
      console.error('Não foi possível coletar os diagnósticos. Nenhuma saída bruta foi exibida.');
      process.exitCode = 1;
    });
}
