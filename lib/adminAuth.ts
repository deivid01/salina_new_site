import 'server-only';
import { createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { jwtVerify } from 'jose';
import { ConfigurationError } from './server/errors';

const scryptAsync = promisify(scrypt);
const DEFAULT_USERS = ['AdminExample1', 'AdminExample2', 'AdminExample3'];
export const SESSION_SECONDS = 8 * 60 * 60;
export const JWT_ISSUER = 'salina-site';
export const JWT_AUDIENCE = 'salina-admin';

type CookieRequest = { cookies: { get(name: string): { value?: string } | undefined } };

export function getAdminUsers() {
  return (
    process.env.ADM_USERS?.split(',')
      .map((user) => user.trim())
      .filter(Boolean) || DEFAULT_USERS
  );
}

export function getAppOrigin() {
  const origin =
    process.env.APP_ORIGIN ||
    (process.env.NODE_ENV !== 'production' ? 'http://localhost:3000' : '');
  const parsed = new URL(origin);
  if (
    !['http:', 'https:'].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password ||
    parsed.pathname !== '/' ||
    parsed.search ||
    parsed.hash
  )
    throw new ConfigurationError('APP_ORIGIN inválido.');
  return parsed.origin;
}

export function getJwtSecretBytes() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32)
    throw new ConfigurationError('JWT_SECRET deve ter pelo menos 32 bytes.');
  return new TextEncoder().encode(secret);
}

function getPasswordHash() {
  const hash = process.env.ADM_PASSWORD_HASH;
  if (!hash || !/^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/.test(hash)) {
    throw new ConfigurationError('Configure ADM_PASSWORD_HASH com npm run admin:hash.');
  }
  return hash;
}

export function getCredentialVersion() {
  return createHash('sha256').update(getPasswordHash()).digest('hex');
}

export async function verifyAdminPassword(password: string) {
  const [, salt, expected] = getPasswordHash().split(':');
  const actual = (await scryptAsync(password, Buffer.from(salt, 'hex'), 64)) as Buffer;
  return timingSafeEqual(actual, Buffer.from(expected, 'hex'));
}

export async function verifyAdminToken(token?: string) {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes(), {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      requiredClaims: ['exp', 'iat', 'sub'],
      maxTokenAge: SESSION_SECONDS,
    });
    return (
      typeof payload.sub === 'string' &&
      getAdminUsers().includes(payload.sub) &&
      payload.credentialVersion === getCredentialVersion()
    );
  } catch {
    return false;
  }
}

export async function isAdminRequest(request: CookieRequest) {
  return verifyAdminToken(request.cookies.get('adm_token')?.value);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: new URL(getAppOrigin()).protocol === 'https:',
    sameSite: 'strict' as const,
    maxAge: SESSION_SECONDS,
    path: '/',
  };
}
