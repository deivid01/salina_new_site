import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { limitedFormData, requireAdmin } from '../../../../lib/server/adminRequest';
import { AppError, observeRequest } from '../../../../lib/server/errors';
import { listPromotions, mutatePromotion } from '../../../../lib/server/promotions';
import { MAX_IMAGE_BYTES } from '../../../../lib/server/storage';
import { revalidateEditorial } from '../../../../lib/server/editorialCache';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  return observeRequest(request, '/api/adm/promocoes', 'promotions.read', async () => {
    await requireAdmin(request);
    const query = z
      .object({
        kind: z.enum(['banner', 'offer']),
        archived: z.enum(['true', 'false']).default('false'),
        page: z.coerce.number().int().min(1).max(100000).default(1),
      })
      .safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!query.success) throw new AppError(400, 'Filtro inválido.');
    return Response.json(
      await listPromotions(query.data.kind, query.data.archived === 'true', query.data.page),
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  });
}
export async function POST(request: NextRequest) {
  return observeRequest(request, '/api/adm/promocoes', 'promotions.update', async () => {
    await requireAdmin(request, true);
    const form = await limitedFormData(request, MAX_IMAGE_BYTES + 64 * 1024);
    const item = await mutatePromotion(form);
    await revalidateEditorial('promotions');
    return Response.json({ item }, { headers: { 'Cache-Control': 'no-store' } });
  });
}
