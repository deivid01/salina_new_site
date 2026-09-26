import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminToken } from './lib/adminAuth';
import { getAppEnvironment } from './lib/server/environment';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isDashboard = pathname.startsWith('/adm/dashboard');
  const isProtectedApi =
    pathname.startsWith('/api/adm/') && !['/api/adm/login', '/api/adm/logout'].includes(pathname);

  if (isDashboard || isProtectedApi) {
    const token = request.cookies.get('adm_token')?.value;

    if (!token) {
      if (isProtectedApi) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
      }
      return NextResponse.redirect(new URL('/adm', request.url));
    }

    try {
      const isValidToken = await verifyAdminToken(token);

      if (!isValidToken) {
        throw new Error('Token invalido');
      }
    } catch {
      if (isProtectedApi) {
        return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
      }
      return NextResponse.redirect(new URL('/adm', request.url));
    }
  }

  const response = NextResponse.next();
  if (getAppEnvironment() === 'homologation')
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
