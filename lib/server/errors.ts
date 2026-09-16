import 'server-only';
import { randomUUID } from 'node:crypto';
import { logEvent, requestLogContext, safeErrorCode, type LogFields } from './logging';

export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = 'INVALID_REQUEST',
    public diagnostics: Pick<LogFields, 'smtpCode' | 'smtpStatus'> = {},
  ) {
    super(message);
  }
}

export class ConfigurationError extends Error {
  readonly code = 'CONFIGURATION_ERROR';
}

export function logError(operation: string, error: unknown) {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
  logEvent('error', operation, {
    errorCode: safeErrorCode(code),
    ...(error instanceof AppError ? { status: error.status, ...error.diagnostics } : {}),
  });
}

export function errorResponse(operation: string, error: unknown) {
  if (error instanceof AppError) {
    if (error.status >= 500) logError(operation, error);
    else
      logEvent('warn', operation, { status: error.status, errorCode: safeErrorCode(error.code) });
    return Response.json(
      { error: error.message, code: safeErrorCode(error.code) },
      { status: error.status },
    );
  }
  logError(operation, error);
  return Response.json(
    { error: 'Serviço indisponível. Tente novamente mais tarde.', code: 'INTERNAL_ERROR' },
    { status: 503 },
  );
}

export async function observeRequest(
  request: Request,
  route: string,
  event: string,
  handler: () => Promise<Response>,
) {
  // Generate locally: arbitrary incoming IDs can themselves contain personal data.
  const context = { requestId: randomUUID(), route, method: request.method };
  return requestLogContext.run(context, async () => {
    const started = performance.now();
    logEvent('info', `${event}.started`);
    let response: Response;
    try {
      response = await handler();
    } catch (error) {
      response = errorResponse(`${event}.unexpected`, error);
    }
    response.headers.set('X-Request-Id', context.requestId);
    logEvent(
      response.status >= 500 ? 'error' : response.status >= 400 ? 'warn' : 'info',
      `${event}.${response.ok ? 'completed' : 'failed'}`,
      {
        status: response.status,
        durationMs: performance.now() - started,
      },
    );
    return response;
  });
}
