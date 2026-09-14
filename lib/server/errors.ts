import 'server-only';

export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = 'INVALID_REQUEST',
  ) {
    super(message);
  }
}

export class ConfigurationError extends Error {
  readonly code = 'CONFIGURATION_ERROR';
}

export function logError(operation: string, error: unknown) {
  // Database errors may include credentials, SQL values or personal data in their message/detail.
  const code =
    error && typeof error === 'object' && 'code' in error ? String(error.code) : 'UNEXPECTED';
  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      operation,
      code,
      message: error instanceof ConfigurationError ? error.message : undefined,
      category: error instanceof Error ? error.name : 'UnknownError',
      stack: error instanceof Error ? error.stack?.split('\n').slice(1, 6).join('\n') : undefined,
    }),
  );
}

export function errorResponse(operation: string, error: unknown) {
  if (error instanceof AppError) {
    if (error.status >= 500) logError(operation, error);
    return Response.json({ error: error.message }, { status: error.status });
  }
  logError(operation, error);
  return Response.json(
    { error: 'Serviço indisponível. Tente novamente mais tarde.' },
    { status: 503 },
  );
}
