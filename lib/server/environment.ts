import 'server-only';

export type AppEnvironment = 'production' | 'homologation' | 'development' | 'unknown';

export function getAppEnvironment(
  env: Record<string, string | undefined> = process.env,
): AppEnvironment {
  const explicit = env.APP_ENV?.trim();
  if (explicit === 'production' || explicit === 'homologation' || explicit === 'development')
    return explicit;
  if (explicit) return 'unknown';
  // NODE_ENV=production also applies to homologation builds; it cannot identify the site.
  try {
    const origin = new URL(env.APP_ORIGIN || '');
    if (
      ['http:', 'https:'].includes(origin.protocol) &&
      ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)
    )
      return 'development';
  } catch {
    // Missing or invalid configuration must never be presented as production.
  }
  return 'unknown';
}
