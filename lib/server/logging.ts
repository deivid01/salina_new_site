import { AsyncLocalStorage } from 'node:async_hooks';
import { appendFile } from 'node:fs';
import path from 'node:path';
import { MAIL_VARIABLES, type mailConfiguration } from './mailConfiguration';

export type RequestContext = { requestId: string; route: string; method: string };
export const requestLogContext = new AsyncLocalStorage<RequestContext>();
const operations = [
  'api',
  'careers',
  'careers.send',
  'sac',
  'sac.send',
  'admin.login',
  'admin.logout',
  'newspaper.upload',
  'newspaper.update',
  'newspaper.delete',
  'newspaper.list',
  'newspaper.current',
  'newspaper.serve',
  'campaign.read',
  'campaign.update',
  'campaign.status',
  'campaign.page',
  'campaign.regulation',
  'promotions.read',
  'promotions.update',
  'promotions.public',
  'promotions.home',
  'media.serve',
  'health',
  'health.database',
  'health.storage',
  'database.pool',
  'database.rollback',
  'database.check',
  'storage.cleanup',
  'storage.cleanup.afterCampaign',
  'storage.cleanup.afterDelete',
  'storage.cleanup.afterPromotion',
  'newspaper.import',
  'migrations',
];
const events = new Set([
  'application.starting',
  'logging.file.failed',
  'mail.configuration.unavailable',
  ...operations,
  ...operations.flatMap((operation) =>
    ['started', 'completed', 'failed', 'unexpected'].map((suffix) => `${operation}.${suffix}`),
  ),
]);

const errorCodes = new Set([
  'INVALID_REQUEST',
  'INVALID_FORM',
  'INVALID_STORE',
  'INVALID_ATTACHMENT',
  'INTERNAL_ERROR',
  'CONFIGURATION_ERROR',
  'MAIL_NOT_CONFIGURED',
  'SMTP_CONNECTION_FAILED',
  'SMTP_AUTH_FAILED',
  'SMTP_SEND_FAILED',
  'DATABASE_NOT_READY',
  'STORAGE_NOT_READY',
  'AUTH_FAILED',
  'RATE_LIMITED',
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'ENOTFOUND',
  'EAI_AGAIN',
  'EACCES',
  'ENOENT',
  'ENOSPC',
  'EAUTH',
  'ECONNECTION',
  'ESOCKET',
  'ETLS',
  'EDNS',
  'EENVELOPE',
  'EMESSAGE',
  'EPROTOCOL',
  'EREQUIRETLS',
  '23505',
  '23503',
  '42P01',
  '28P01',
  '3D000',
  '53300',
  '57P01',
]);

export function safeErrorCode(value: unknown) {
  return typeof value === 'string' && errorCodes.has(value) ? value : 'INTERNAL_ERROR';
}

export type LogFields = Partial<RequestContext> & {
  status?: number;
  errorCode?: string;
  durationMs?: number;
  smtpCode?: string;
  smtpStatus?: number;
  mailConfiguration?: ReturnType<typeof mailConfiguration>;
};

// Only fixed operational fields cross this boundary. Error messages and stacks may contain PII.
export function sanitizeLog(entry: unknown) {
  if (!entry || typeof entry !== 'object') return null;
  const value = entry as Record<string, unknown>;
  if (typeof value.event !== 'string' || !events.has(value.event)) return null;
  if (!['info', 'warn', 'error'].includes(String(value.level))) return null;
  const result: Record<string, unknown> = { level: String(value.level), event: value.event };
  if (
    typeof value.timestamp === 'string' &&
    /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value.timestamp)
  )
    result.timestamp = value.timestamp;
  if (
    typeof value.requestId === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.requestId)
  )
    result.requestId = value.requestId;
  if (
    typeof value.route === 'string' &&
    /^\/api\/(?:adm\/)?(?:trabalhe-conosco|sac|health|login|logout|upload-pdf|promocoes|campanha|campanha\/status|campanha\/\[id\]\/regulamento|jornal|jornal\/atual|jornal\/\[id\](?:\/pdf)?|media\/\[file\])$/.test(
      value.route,
    )
  )
    result.route = value.route;
  if (['GET', 'POST', 'PATCH', 'DELETE', 'HEAD'].includes(String(value.method)))
    result.method = String(value.method);
  for (const key of ['errorCode', 'smtpCode'] as const)
    if (value[key] !== undefined) result[key] = safeErrorCode(value[key]);
  for (const key of ['status', 'smtpStatus'] as const)
    if (Number.isInteger(value[key]) && Number(value[key]) >= 100 && Number(value[key]) <= 599)
      result[key] = Number(value[key]);
  if (
    typeof value.durationMs === 'number' &&
    Number.isFinite(value.durationMs) &&
    value.durationMs >= 0
  )
    result.durationMs = Math.round(value.durationMs);
  if (value.mailConfiguration && typeof value.mailConfiguration === 'object') {
    const configuration = value.mailConfiguration as Record<string, unknown>;
    const safe: Record<string, unknown> = {};
    for (const group of ['presence', 'valid']) {
      const input = configuration[group];
      if (input && typeof input === 'object')
        safe[group] = Object.fromEntries(
          MAIL_VARIABLES.filter(
            (name) => typeof (input as Record<string, unknown>)[name] === 'boolean',
          ).map((name) => [name, (input as Record<string, unknown>)[name]]),
        );
    }
    for (const key of ['careersConfigured', 'sacConfigured'])
      if (typeof configuration[key] === 'boolean') safe[key] = configuration[key];
    result.mailConfiguration = safe;
  }
  return result;
}

export function logEvent(level: 'info' | 'warn' | 'error', event: string, fields: LogFields = {}) {
  const entry = sanitizeLog({
    timestamp: new Date().toISOString(),
    level,
    event,
    ...requestLogContext.getStore(),
    ...fields,
  });
  if (!entry) throw new Error('Invalid application log event');
  const line = JSON.stringify(entry);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.info(line);
  writeLogFile(line);
}

let fileFailureReported = false;
function writeLogFile(line: string) {
  const file = process.env.LOG_FILE;
  if (!file) return;
  const failed = () => {
    if (fileFailureReported) return;
    fileFailureReported = true;
    // Do not recurse into the optional sink or disclose the path/error from the filesystem.
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'error',
        event: 'logging.file.failed',
      }),
    );
  };
  const relative = path.relative(process.cwd(), file);
  if (
    !path.isAbsolute(file) ||
    !relative ||
    (!relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))
  ) {
    failed();
    return;
  }
  appendFile(/*turbopackIgnore: true*/ file, `${line}\n`, { mode: 0o600 }, (error) => {
    if (error) failed();
    else fileFailureReported = false;
  });
}
