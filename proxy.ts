import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminToken } from './lib/adminAuth';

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

  return NextResponse.next();
}

export const config = {
  matcher: ['/adm/dashboard/:path*', '/api/adm/:path*'],
};
