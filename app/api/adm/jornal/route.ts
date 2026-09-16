import { NextRequest } from 'next/server';
import { requireAdmin } from '../../../../lib/server/adminRequest';
import { observeRequest, AppError, errorResponse } from '../../../../lib/server/errors';
import { currentEdition, listEditions, mapEdition } from '../../../../lib/server/newspaper';

export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  return observeRequest(request, '/api/adm/jornal', 'newspaper.list', async () => {
    try {
      await requireAdmin(request);
      const page = Number(request.nextUrl.searchParams.get('page') || 1);
      if (!Number.isSafeInteger(page) || page < 1 || page > 10000)
        throw new AppError(400, 'Página inválida.');
      const [list, current] = await Promise.all([listEditions(page), currentEdition()]);
      return Response.json(
        { ...list, current: current ? mapEdition(current) : null },
        { headers: { 'Cache-Control': 'no-store' } },
      );
    } catch (error) {
      return errorResponse('newspaper.list', error);
    }
  });
}
