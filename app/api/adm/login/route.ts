import { NextRequest, NextResponse } from 'next/server';
import { SignJWT } from 'jose';
import { z } from 'zod';
import {
  getAdminUsers,
  getCredentialVersion,
  getJwtSecretBytes,
  JWT_AUDIENCE,
  JWT_ISSUER,
  sessionCookieOptions,
  verifyAdminPassword,
} from '../../../../lib/adminAuth';
import { assertSameOrigin, limitedJson } from '../../../../lib/server/adminRequest';
import { getPool } from '../../../../lib/server/db';
import { logEvent } from '../../../../lib/server/logging';
import { observeRequest, AppError, errorResponse } from '../../../../lib/server/errors';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  return observeRequest(req, '/api/adm/login', 'admin.login', async () => {
    try {
      assertSameOrigin(req);
      const input = z
        .object({ username: z.string().min(1).max(80), password: z.string().min(1).max(1024) })
        .safeParse(await limitedJson(req));
      if (!input.success) throw new AppError(400, 'Informe usuário e senha.');
      const { username, password } = input.data;
      const knownUser = getAdminUsers().includes(username);
      const { rows } = await getPool().query<{ attempts: number }>(
        `INSERT INTO admin_login_attempts (username, attempts) VALUES ($1, 1)
      ON CONFLICT (username) DO UPDATE SET
      attempts = CASE WHEN admin_login_attempts.window_started_at < now() - interval '15 minutes' THEN 1 ELSE admin_login_attempts.attempts + 1 END,
      window_started_at = CASE WHEN admin_login_attempts.window_started_at < now() - interval '15 minutes' THEN now() ELSE admin_login_attempts.window_started_at END
      RETURNING attempts`,
        [knownUser ? username : '__unknown__'],
      );
      if (rows[0].attempts > 10) {
        logEvent('warn', 'admin.login', { status: 429, errorCode: 'RATE_LIMITED' });
        return NextResponse.json(
          { error: 'Muitas tentativas. Aguarde 15 minutos.' },
          { status: 429, headers: { 'Retry-After': '900' } },
        );
      }
      const passwordValid = await verifyAdminPassword(password);
      if (!knownUser || !passwordValid)
        throw new AppError(401, 'Usuário ou senha inválidos.', 'AUTH_FAILED');
      const token = await new SignJWT({ credentialVersion: getCredentialVersion() })
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(username)
        .setIssuer(JWT_ISSUER)
        .setAudience(JWT_AUDIENCE)
        .setIssuedAt()
        .setExpirationTime('8h')
        .sign(getJwtSecretBytes());
      const options = sessionCookieOptions();
      await getPool().query('DELETE FROM admin_login_attempts WHERE username = $1', [username]);
      const response = NextResponse.json({ ok: true, username });
      response.cookies.set('adm_token', token, options);
      response.cookies.set('adm_user', username, { ...options, httpOnly: false });
      return response;
    } catch (error) {
      return errorResponse('admin.login', error);
    }
  });
}
