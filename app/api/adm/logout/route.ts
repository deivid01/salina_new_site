import { NextRequest, NextResponse } from 'next/server';
import { sessionCookieOptions } from '../../../../lib/adminAuth';
import { assertSameOrigin } from '../../../../lib/server/adminRequest';
import { observeRequest, errorResponse } from '../../../../lib/server/errors';

export async function POST(request: NextRequest) {
  return observeRequest(request, '/api/adm/logout', 'admin.logout', async () => {
    try {
      assertSameOrigin(request);
      const response = NextResponse.json({ ok: true });
      response.cookies.set('adm_token', '', { ...sessionCookieOptions(), maxAge: 0 });
      response.cookies.set('adm_user', '', {
        ...sessionCookieOptions(),
        httpOnly: false,
        maxAge: 0,
      });
      return response;
    } catch (error) {
      return errorResponse('admin.logout', error);
    }
  });
}
