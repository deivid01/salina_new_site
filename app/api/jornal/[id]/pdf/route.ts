import { NextRequest } from 'next/server';
import { z } from 'zod';
import { isAdminRequest } from '../../../../../lib/adminAuth';
import { observeRequest, AppError, errorResponse } from '../../../../../lib/server/errors';
import { currentEdition, findEdition } from '../../../../../lib/server/newspaper';
import { serveStoredFile } from '../../../../../lib/server/serveFile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ id: string }> };
export async function GET(request: NextRequest, { params }: Context) {
  return observeRequest(request, '/api/jornal/[id]/pdf', 'newspaper.serve', async () => {
    try {
      const { id } = await params;
      if (id !== 'atual' && !z.string().uuid().safeParse(id).success)
        throw new AppError(404, 'Edição não encontrada.');
      const edition = id === 'atual' ? await currentEdition() : await findEdition(id);
      if (!edition || (!edition.published && !(await isAdminRequest(request))))
        throw new AppError(404, 'Edição não disponível.');
      return await serveStoredFile(request, edition.storage_key, 'application/pdf');
    } catch (error) {
      return errorResponse('newspaper.serve', error);
    }
  });
}
export const HEAD = GET;
