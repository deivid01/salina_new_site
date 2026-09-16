import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { mailConfiguration } from '../lib/server/mailConfiguration';
import { sanitizeLog } from '../lib/server/logging';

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

export function sanitizedJournal(output: string, mailOnly = false) {
  const entries = [];
  let omitted = 0;
  for (const line of output.split('\n').filter(Boolean)) {
    try {
      const journal = JSON.parse(line);
      const original = JSON.parse(journal.MESSAGE);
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

async function health(endpoint: string, fetcher: typeof fetch) {
  try {
    const response = await fetcher(`http://127.0.0.1:43127/api/health${endpoint}`, {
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
}: {
  mailOnly?: boolean;
  platform?: NodeJS.Platform;
  runner?: Runner;
  fetcher?: typeof fetch;
  readEnvironment?: (pid: string) => string;
  env?: Record<string, string | undefined>;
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
    platform === 'linux'
      ? runner('systemctl', [
          'show',
          'salina-site.service',
          '--property=ActiveState,SubState,MainPID,Result',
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
  let environment: Record<string, string | undefined> = env;
  let environmentSource = 'ambiente_do_comando';
  if (service.ok && /^[1-9]\d*$/.test(properties.MainPID || '')) {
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
  const journal =
    platform === 'linux'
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
  const listening =
    platform === 'linux' ? runner('ss', ['-ltnH', 'sport = :43127']) : { ok: false, stdout: '' };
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
    systemd: { available: service.ok, state: serviceState },
    port43127: {
      available: listening.ok,
      listening: listening.ok ? Boolean(listening.stdout.trim()) : null,
    },
    health: await health('', fetcher),
    readiness: await health('?ready=1', fetcher),
    mail: { source: environmentSource, ...mailConfiguration(environment) },
    journal: { available: journal.ok, ...sanitizedJournal(journal.stdout, mailOnly) },
    guidance:
      platform === 'linux'
        ? 'Para ler o processo e o journal com as permissões necessárias: sudo /usr/bin/npm run diagnostics (ou diagnostics:mail). Linhas não estruturadas são omitidas.'
        : 'systemd/journald indisponíveis nesta plataforma; execute também na VM Ubuntu.',
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  collectDiagnostics({ mailOnly: process.argv.includes('--mail') })
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch(() => {
      console.error('Não foi possível coletar os diagnósticos. Nenhuma saída bruta foi exibida.');
      process.exitCode = 1;
    });
}
